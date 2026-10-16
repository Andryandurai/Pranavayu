"""Bounded supplementary XYZ fields from retained inputs and the unchanged engine."""

import hashlib
import json
from pathlib import Path

import numpy as np
from django.conf import settings
from django.db import connection, transaction
from rest_framework.exceptions import ValidationError

from .grid import build_grid, project_sources
from .physics import ENGINE_VERSION, simulate
from .service import validation_status

VOLUME_VERSION = "xyz-1"
MAX_SIDE = 100


def volume_paths(run):
    directory = Path(settings.BASE_DIR) / "data/results/vayusim" / str(run.pk)
    return directory / "volume-v1.json", directory / "volume-v1.bin"


def volume_geometry(inputs):
    native = inputs["grid"]
    side = min(MAX_SIDE, round(native["width_m"] / native["resolution_m"]))
    resolution = native["width_m"] / side
    grid = build_grid(
        inputs["centre"],
        inputs["weather_values"]["wind_direction_deg"],
        width_m=native["width_m"],
        resolution_m=resolution,
    )
    sources = project_sources(inputs["sources"], grid)
    source_heights = [source["height_m"] for source in sources]
    ceiling = max(1000.0, max(source_heights) * 2)
    heights = np.unique(
        np.concatenate(
            [
                np.linspace(0, 300, 25),
                np.linspace(300, ceiling, 13),
                [inputs["receptor_height"], *source_heights],
            ]
        )
    )
    return grid, sources, heights, resolution


def store_volume(run):
    header_path, binary_path = volume_paths(run)
    with transaction.atomic():
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_advisory_xact_lock(%s)", [int(run.inputs_hash[:15], 16)])
        if header_path.is_file() and binary_path.is_file():
            return
        if run.engine_version != ENGINE_VERSION:
            raise ValidationError("No retained 3D volume for this historical engine version")
        inputs = run.inputs
        grid, sources, heights, resolution = volume_geometry(inputs)
        layers, flags = [], set()
        for height in heights:
            values, warnings = simulate(
                grid["east"],
                grid["north"],
                sources,
                inputs["weather_values"],
                float(height),
                inputs["environment"],
            )
            layers.append(values)
            flags.update(warnings)
        values = np.asarray(layers, dtype="<f4")
        if not np.isfinite(values).all() or (values < 0).any():
            raise ValidationError("The engine returned an invalid supplementary volume")
        binary = values.tobytes(order="C")
        stations = []
        for station in run.summary.get("background", {}).get("stations", []):
            east, north = grid["forward"].transform(*station["location"])
            stations.append({**station, "east_m": east, "north_m": north})
        peak = np.unravel_index(int(values.argmax()), values.shape)
        header = {
            "version": VOLUME_VERSION,
            "run_id": run.pk,
            "inputs_hash": run.inputs_hash,
            "engine_version": run.engine_version,
            "validation_status": validation_status(run),
            "label": "Supplementary 3D modelled increment from these sources only",
            "method": "Retained inputs, unchanged engine evaluated at each declared height; "
            "not an extrusion or inference from the ground-level image",
            "units": "µg/m³",
            "dtype": "float32",
            "byte_order": "little",
            "axis_order": ["height", "row", "column"],
            "shape": list(values.shape),
            "height_m": heights.tolist(),
            "resolution_m": resolution,
            "width_m": inputs["grid"]["width_m"],
            "affine": list(grid["affine"])[:6],
            "corners": grid["corners"],
            "centre": inputs["centre"],
            "crs": grid["crs"].to_wkt(),
            "projected_sources": sources,
            "stations": stations,
            "weather": inputs["weather_values"],
            "peak_ugm3": float(values[peak]),
            "peak_height_m": float(heights[peak[0]]),
            "native_ground_peak_ugm3": run.summary["peak_ugm3"],
            "native_receptor_height_m": inputs["receptor_height"],
            "ground_slice_index": int(np.flatnonzero(heights == inputs["receptor_height"])[0]),
            "sampling_note": "3D XY sampling is capped at 100 cells per side; "
            "volume peaks can differ from the unchanged native ground grid.",
            "flags": sorted(flags),
            "limitations": run.summary["limitations"],
            "binary_url": f"/api/vayusim/runs/{run.pk}/volume.bin",
            "binary_sha256": hashlib.sha256(binary).hexdigest(),
            "bytes": len(binary),
        }
        header_path.parent.mkdir(parents=True, exist_ok=True)
        binary_temp = binary_path.with_suffix(".tmp")
        binary_temp.write_bytes(binary)
        binary_temp.replace(binary_path)
        header_temp = header_path.with_suffix(".tmp")
        header_temp.write_text(json.dumps(header, allow_nan=False), encoding="utf-8")
        header_temp.replace(header_path)
