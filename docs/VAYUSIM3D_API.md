# VayuSim supplementary 3D API

These endpoints use an existing ScenarioRun ID. Unknown IDs return 404.

| Method and path | Behaviour |
| --- | --- |
| `GET /api/vayusim/runs/<id>/volume/` | Read stored XYZ metadata; 404 until both artifacts exist. No computation. |
| `POST /api/vayusim/runs/<id>/volume/` with `{}` | Create the bounded supplementary grid from retained inputs, or reuse the stored artifacts. Returns metadata with HTTP 200. |
| `GET /api/vayusim/runs/<id>/volume.bin` | Stream little-endian float32 bytes; 404 until ready. `X-Volume-Header` points to metadata. |

POST uses the existing request/session conventions. The page sends its CSRF
token. An old engine without retained volume artifacts returns 400 rather than
running the current engine against historical inputs.

The version is `xyz-1`; axes are `[height, row, column]`. `shape`, `height_m`,
`affine`, `crs`, `corners`, `centre`, `resolution_m`, `width_m` describe exact
sampling. Cell centres use `affine × (column + 0.5, row + 0.5)`. Projected
coordinates are east/north metres relative to the retained centre. `height_m`
can be nonuniform and includes the native receptor and declared source heights.
Concentrations are µg/m³; `bytes` and `binary_sha256` protect the body identity.

`peak_ugm3` / `peak_height_m` describe this supplementary grid;
`native_ground_peak_ugm3` / `native_receptor_height_m` describe the unchanged
original. The two peaks need not agree because they sample different grids.
XY sampling is capped at 100 cells per side. `ground_slice_index` locates the
native receptor *height* on the supplementary XY grid, not the native XY grid.

`projected_sources` contains retained release assumptions. `stations` contains
retained same-hour measured totals and projected coordinates; these are not
background added to the simulated values. `weather` is the retained snapshot.
`validation_status`, `flags`, `limitations`, `method`, and `sampling_note`
must accompany presentation. Urban C/F remains `unvalidated_branch`.

The existing `/section/` endpoint supplies the upright along-wind plane. This is
a separate stored transect through the first source, with all sources contributing.
Source removal uses another stored zero-rate ScenarioRun. The browser checks
matching geometry and the zero field before displaying the source-minus-removed
difference. It uses no newly trained model, terrain dataset or building model.
