import copy
import hashlib
from pathlib import Path
from unittest.mock import patch

import numpy as np
import pytest

from apps.vayusim.models import ScenarioRun
from apps.vayusim.physics import simulate
from apps.vayusim.volume import volume_geometry, volume_paths
from tests.test_vayusim_api import inputs as inputs
from tests.test_vayusim_frontend import submit


def binary(client, header):
    response = client.get(header["binary_url"])
    assert response.status_code == 200
    return b"".join(response.streaming_content)


@pytest.mark.django_db
def test_volume_is_stored_idempotent_and_get_never_computes(client, inputs, settings, tmp_path):
    value = submit(client, inputs, settings, tmp_path)
    run = ScenarioRun.objects.get(pk=value["run_id"])
    summary, original_inputs = copy.deepcopy(run.summary), copy.deepcopy(run.inputs)
    original_grid = (Path(settings.BASE_DIR) / run.grid_file_path).read_bytes()
    url = f"/api/vayusim/runs/{run.pk}/volume/"
    assert client.get(url).status_code == 404
    assert client.get(f"/api/vayusim/runs/{run.pk}/volume.bin").status_code == 404
    first = client.post(url, {}, content_type="application/json")
    assert first.status_code == 200, first.content
    header = first.json()
    raw = binary(client, header)
    assert hashlib.sha256(raw).hexdigest() == header["binary_sha256"]
    assert len(raw) == int(np.prod(header["shape"])) * 4 == header["bytes"]
    with patch("apps.vayusim.volume.simulate", side_effect=AssertionError("must read cache")):
        assert client.get(url).json() == header
        assert client.post(url, {}, content_type="application/json").json() == header
        assert binary(client, header) == raw
    run.refresh_from_db()
    assert run.summary == summary and run.inputs == original_inputs
    assert (Path(settings.BASE_DIR) / run.grid_file_path).read_bytes() == original_grid
    assert ScenarioRun.objects.count() == 1


@pytest.mark.django_db
def test_volume_values_match_unchanged_engine_at_declared_coordinates(
    client, inputs, settings, tmp_path
):
    run_id = submit(client, inputs, settings, tmp_path)["run_id"]
    run = ScenarioRun.objects.get(pk=run_id)
    header = client.post(f"/api/vayusim/runs/{run_id}/volume/", {}).json()
    data = np.frombuffer(binary(client, header), dtype="<f4").reshape(header["shape"])
    grid, sources, heights, resolution = volume_geometry(run.inputs)
    assert np.isfinite(data).all() and (data >= 0).all()
    assert header["axis_order"] == ["height", "row", "column"]
    assert heights[header["ground_slice_index"]] == run.inputs["receptor_height"]
    assert header["resolution_m"] == resolution
    for index in [0, header["ground_slice_index"], len(heights) // 2, len(heights) - 1]:
        expected, _ = simulate(
            grid["east"],
            grid["north"],
            sources,
            run.inputs["weather_values"],
            float(heights[index]),
            run.inputs["environment"],
        )
        np.testing.assert_array_equal(data[index], expected)
    assert float(data.max()) == header["peak_ugm3"]


@pytest.mark.django_db
def test_source_removed_volume_is_matching_stored_zero_field(client, inputs, settings, tmp_path):
    first = submit(client, inputs, settings, tmp_path)["run_id"]
    inputs["sources"][0]["emission_gs"] = 0
    second = submit(client, inputs, settings, tmp_path)["run_id"]
    headers = [client.post(f"/api/vayusim/runs/{pk}/volume/", {}).json() for pk in [first, second]]
    for key in ["shape", "affine", "height_m", "centre", "engine_version", "resolution_m"]:
        assert headers[0][key] == headers[1][key]
    source = np.frombuffer(binary(client, headers[0]), dtype="<f4")
    removed = np.frombuffer(binary(client, headers[1]), dtype="<f4")
    assert source.max() > 0 and not removed.any()
    np.testing.assert_array_equal(source - removed, source)


@pytest.mark.django_db
def test_historical_engine_without_volume_is_not_silently_recomputed(
    client, inputs, settings, tmp_path
):
    pk = submit(client, inputs, settings, tmp_path)["run_id"]
    run = ScenarioRun.objects.get(pk=pk)
    run.engine_version = "historical-unavailable"
    run.save(update_fields=["engine_version"])
    assert client.post(f"/api/vayusim/runs/{pk}/volume/", {}).status_code == 400
    assert not volume_paths(run)[0].exists()


@pytest.mark.parametrize(
    "grid", [{"width_m": 10000, "resolution_m": 25}, {"width_m": 1000, "resolution_m": 500}]
)
def test_volume_grid_is_bounded_and_keeps_requested_extent(grid):
    spec = {
        "centre": [77.2, 28.6],
        "grid": grid,
        "weather_values": {"wind_direction_deg": 270},
        "receptor_height": 1.5,
        "sources": [{"type": "point", "location": [77.2, 28.6], "height_m": 50}],
    }
    actual, _, heights, resolution = volume_geometry(spec)
    assert max(actual["east"].shape) <= 100
    assert len(heights) <= 58
    assert actual["east"].shape[0] * resolution == grid["width_m"]
    assert 1.5 in heights and 50 in heights


@pytest.mark.django_db
def test_volume_routes_return_404_for_unknown_run(client):
    assert client.get("/api/vayusim/runs/999999/volume/").status_code == 404
    assert client.post("/api/vayusim/runs/999999/volume/", {}).status_code == 404
    assert client.get("/api/vayusim/runs/999999/volume.bin").status_code == 404


@pytest.mark.django_db
def test_three_views_keep_labels_limits_and_local_runtime_assets(
    client, inputs, settings, tmp_path
):
    run = submit(client, inputs, settings, tmp_path)
    page = client.get(f"/vayusim/?run={run['run_id']}&view=3d").content.decode()
    for tab, panel in [
        ("tab-map", "map-panel"),
        ("tab-3d", "volume-panel"),
        ("tab-section", "section-panel"),
    ]:
        assert f'id="{tab}" role="tab"' in page
        assert f'aria-controls="{panel}"' in page
        assert f'id="{panel}"' in page
    assert "vayusim/vendor/volume3d.js" in page
    assert 'src="https://' not in page
    for disclosure in [
        "not extruded",
        "not moving particles or transport trajectories",
        "Measured totals, kept separate",
        "unvalidated branch",
        "Flat terrain",
        "Educational estimate, not a regulatory assessment",
    ]:
        assert disclosure in page


@pytest.mark.django_db
def test_volume_uses_retained_station_snapshot_not_mutable_scenario(
    client, inputs, settings, tmp_path
):
    run_id = submit(client, inputs, settings, tmp_path)["run_id"]
    run = ScenarioRun.objects.get(pk=run_id)
    run.summary["background"] = {
        "stations": [
            {
                "name": "Synthetic retained station",
                "location": inputs["centre"],
                "value_ugm3": 27.5,
            }
        ]
    }
    run.save(update_fields=["summary"])
    run.scenario.inputs["centre"] = [72, 19]
    run.scenario.save(update_fields=["inputs"])
    header = client.post(f"/api/vayusim/runs/{run_id}/volume/", {}).json()
    station = header["stations"][0]
    assert station["name"] == "Synthetic retained station"
    assert station["value_ugm3"] == 27.5
    assert abs(station["east_m"]) < 1e-6 and abs(station["north_m"]) < 1e-6
    assert header["centre"] == inputs["centre"]
