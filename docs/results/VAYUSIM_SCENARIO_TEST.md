# Live simulator and Run scenario test

Tested the running Django application at `http://localhost:8000/vayusim/?view=3d`
using Edge/Playwright, starting from commit `c1ef27b0d844554ab5b14a4bb47dcd229f132a11`.
All numerical values below are from actual API responses or binary artifacts.
Release rates are explicitly hypothetical test inputs, not measured emissions.

## Result and fix

**Run scenario works** for changed point, area and line sources, archived weather,
manual wind and all three example cities. Native and supplementary 3D fields
agree with the submitted run ID and their retained artifacts. Identical inputs
reopen the same cached result; the message in the user's screenshot is expected.

One defect was reproduced: Load day retained its old hourly series after a new
scenario submission. The browser submitted run #210, then Play incorrectly
selected old hourly run #199. The new emission rate was 1.37 g/s while the old
day used the unchanged 1 g/s scenario. No model coefficient was involved.

The fix resets the hourly series, playback timer, public day state and timeline
controls after every successful submission. A request generation guard prevents
late old Load day responses from restoring that series. The Run scenario button
also disables Load day while submission is pending. Invalid submissions retain
the last successful scenario and show the error. Load day explicitly prepares
hourly fields for the successfully submitted settings.

The first test harness needed a request-context base URL for binary downloads;
that harness configuration was corrected. The original product defect and first
failed command remain recorded in [VALIDATION.md](../VALIDATION.md), entry 042.
Entries 043 and 045 contain the successful reruns. Existing tests were not edited.

## Actual checks

| Check | Result |
| --- | --- |
| Default URL and unchanged Run scenario | Pass; retained run #186, HTTP 200, cache reuse with an explicit message. |
| Changed source rate | Pass; separate retained runs #210 and #211 update both native and 3D fields. |
| Native grid linearity | Pass; doubled release differs from twice the first binary by at most 1.4012984643248171e-45 µg/m³, tolerance 8.6717277526855463e-05. |
| XYZ grid linearity | Pass; maximum difference 1.4012984643248171e-45 µg/m³, tolerance 6.0961292266845695e-05. |
| Zero release | Pass; native and XYZ peaks zero; all stored volume cells zero; no plume points. |
| Changed wind | Pass; 270° and 180° manual inputs change the XY affine and wind label. A wind-aligned square grid can keep the same sampled peak while rotating geographically. |
| Point / area / line | Pass; all render nonzero computed fields; the new line scenario has an upright section. |
| Delhi / Mumbai / Hyderabad | Pass; changed hypothetical releases submit and render. |
| Desktop / phone | Pass; 390 px phone form submission updates 3D without horizontal overflow. |
| Invalid negative rate | Pass; native form validation blocks the POST. |
| Invalid contour text | Pass; `Scenario unavailable: Thresholds must be finite numbers`. |
| Missing archived weather | Pass; HTTP 400 and the specific missing UTC-midpoint weather message, with no invented weather. |
| Old playback reset | Pass; Play and timeline disabled after new submission. |
| Late day response | Pass; browser-only delayed response fixture cannot restore old playback or replace the new run. |
| 3D controls | Pass; orbit/pan/zoom, height slice, quality, camera preservation, source removal/difference, upright section, hour playback, themes and fallback. |
| Street map after tab switch | Pass; visible basemap, correctly resized canvas and 8 tile responses with HTTP 200, verified after tile loading completed. |

The scenario runner passed **33 checks** and the unchanged
control assertions passed **18 checks**: **51 browser checks**
total, with no JavaScript page errors. The control runner was copied to a local
audit harness with only output/dependency paths redirected, preserving every
previous screenshot and artifact. Missing-hour, no-WebGL and delayed-response
conditions are labelled browser fixtures; all listed concentrations are from
actual computed fields.

The initial 2D screenshot was captured before external street tiles completed.
A follow-up live probe waited for loading, confirmed the visible map and saved
the focused street-map screenshot below. That probe only exposed the browser map
object for reading; it did not change map data or application behaviour.

## Stored test runs

Native values describe the original 50 m XY ground grid at 1.5 m receptor height.
Supplementary XYZ values describe its separate sampled 100 m XY volume. They
need not have the same maximum. Both are source increments in µg/m³. Full inputs,
HTTP statuses, cache flags and results are in [VAYUSIM_SCENARIO_CHECKS.json](VAYUSIM_SCENARIO_CHECKS.json).

| City | Retained run | Source | Test rate (g/s) | Native peak (µg/m³) | Supplementary volume peak (µg/m³) |
| --- | --- | --- | ---: | ---: | ---: |
| delhi | #186 | point | 1 | 15.641839027 | 10.941841125 |
| delhi | #210 | point | 1.37 | 21.429319382 | 14.990323067 |
| delhi | #211 | point | 2.74 | 42.858638763 | 29.980646133 |
| delhi | #212 | point | 0 | 0.000000000 | 0.000000000 |
| delhi | #213 | point | 1.37 | 19.959880829 | 13.962414742 |
| delhi | #214 | point | 1.37 | 19.959880829 | 13.962414742 |
| delhi | #215 | area | 1.37 | 17.310852051 | 20.034753799 |
| delhi | #216 | line | 1.37 | 13.166817665 | 57.614040375 |
| mumbai | #217 | point | 1.37 | 15.805335045 | 11.056210518 |
| hyderabad | #218 | point | 1.37 | 26.017518997 | 48.914787292 |
| hyderabad | #219 | point | 1.51 | 28.676242828 | 53.913379669 |

## Regression and preservation

Full web-container suite: **331 passed**, 147 warnings, 111.10 s.
Ruff check and format pass. Production deployment check:
`System check identified no issues (0 silenced).` Migration check:
`No changes detected`. All health checks pass; the nine existing Compose services
remain running. The existing SHAP/NumPy deprecations, NumPy binary-size runtime
warning and statsmodels convergence warning remain recorded in the full output.

Tests, physics, the scenario service and supplementary volume backend are
unchanged against the starting commit. Original example input hashes, summaries
and binary grids all match. The previous 3D manifest still verifies all 73 files;
the older Phase 6B manifest verifies 131 artifacts. No retraining or frozen
evaluation change occurred.

| Protected group | Before SHA256 | After |
| --- | --- | --- |
| phase3a2 | `c64f5280ed274fe25dd6556028d7e924da6b5c2196c4214f1fc11d7da944c350` | same |
| phase4 | `35ea23dbb976c1ddf5cb176c6f095d9226063e891bca23ba355087369945b8b4` | same |
| phase4_all_artifacts | `302ad61bf22f1d9e617d052a113f027c4c5ce80064d6e99c99766c8b8bc97335` | same |
| physics_and_presets | `60f44bf7573b84522f49d5dc3fba3a2e97483b1995ccd6d2765e429deb815a0e` | same |
| Phase 5 questions/relevance | `f9e6d1eb712a772d4fac98479a98676b54ab9e7fb05219df8a1ecf667ee960b4` | same |

The complete Phase 5 evaluation aggregate also remains
`51c3354d68206b082d1f2c240c76c8c230da06ffc23754c2a147e624b6ec0d23`.

## Decisions

- Keep all physics, evaluation labels and original examples unchanged. Fix the
  browser's stale playback state and retain cached immutable run artifacts.
- Reset the old day after every successful form submission, including a cache
  hit. The user can Load day again; existing grids remain cached.
- Ignore obsolete day responses; test the race with a labelled browser-only
  response delay rather than changing stored weather or database records.
- Retain hypothetical test runs as evidence. Do not delete retained user data,
  push the change, or stop the user's running server.
- Preserve prior evidence paths and add a separate report and screenshots.

## Reproduce and inspect

```powershell
npm.cmd --prefix frontend/vayusim3d run verify:scenarios
.\scripts\dev.ps1 lint
.\scripts\dev.ps1 test
docker compose exec -T web python manage.py check --deploy --settings=enviroinsights.settings.prod
```

The scenario runner writes timestamped outputs and screenshots, so repeated runs
preserve prior evidence. It requires the running server, retained examples and
Edge. Its deliberate invalid inputs are test cases, not failed checks.

The corrected button flow is in `apps/vayusim/static/vayusim/cinematic.js`;
the new regression runner is `frontend/vayusim3d/verify-scenarios.cjs`.
README documents the playback reset and test command. No schema migration is needed.

## Screenshots

- [vayusim-scenario-2026-10-16T09-32-02-929Z-fresh-point.png](vayusim-scenario-2026-10-16T09-32-02-929Z-fresh-point.png)
- [vayusim-scenario-2026-10-16T09-32-02-929Z-updated-2d.png](vayusim-scenario-2026-10-16T09-32-02-929Z-updated-2d.png)
- [vayusim-scenario-2026-10-16T09-32-02-929Z-zero-release.png](vayusim-scenario-2026-10-16T09-32-02-929Z-zero-release.png)
- [vayusim-scenario-2026-10-16T09-32-02-929Z-manual-wind.png](vayusim-scenario-2026-10-16T09-32-02-929Z-manual-wind.png)
- [vayusim-scenario-2026-10-16T09-32-02-929Z-phone-submission.png](vayusim-scenario-2026-10-16T09-32-02-929Z-phone-submission.png)
- [vayusim-scenario-controls-20261016-150255-desktop-dark.png](vayusim-scenario-controls-20261016-150255-desktop-dark.png)
- [vayusim-scenario-controls-20261016-150255-height-slice.png](vayusim-scenario-controls-20261016-150255-height-slice.png)
- [vayusim-scenario-controls-20261016-150255-upright-section.png](vayusim-scenario-controls-20261016-150255-upright-section.png)
- [vayusim-scenario-controls-20261016-150255-sources-removed.png](vayusim-scenario-controls-20261016-150255-sources-removed.png)
- [vayusim-scenario-controls-20261016-150255-difference.png](vayusim-scenario-controls-20261016-150255-difference.png)
- [vayusim-scenario-controls-20261016-150255-desktop-light.png](vayusim-scenario-controls-20261016-150255-desktop-light.png)
- [vayusim-scenario-controls-20261016-150255-vertical-tab.png](vayusim-scenario-controls-20261016-150255-vertical-tab.png)
- [vayusim-scenario-controls-20261016-150255-playback.png](vayusim-scenario-controls-20261016-150255-playback.png)
- [vayusim-scenario-controls-20261016-150255-phone-dark.png](vayusim-scenario-controls-20261016-150255-phone-dark.png)
- [vayusim-scenario-controls-20261016-150255-phone-light.png](vayusim-scenario-controls-20261016-150255-phone-light.png)
- [vayusim-scenario-controls-20261016-150255-missing-hour.png](vayusim-scenario-controls-20261016-150255-missing-hour.png)
- [vayusim-scenario-controls-20261016-150255-webgl-fallback.png](vayusim-scenario-controls-20261016-150255-webgl-fallback.png)
- [vayusim-scenario-street-map.png](vayusim-scenario-street-map.png)

## Limits

This verifies the software and consistency of the existing numerical engine,
not its physical accuracy. Urban C/F remains **unvalidated branch**. The models
remain flat-terrain, steady-state, hypothetical primary-PM2.5 source estimates.
Browser verification used Edge software WebGL; real phone hardware was not
device-tested. The source and retained test artifacts are local; Git alone does
not restore the database or large result files.
