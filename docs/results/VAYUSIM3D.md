# VayuSim 3D simulator tab

Implemented locally on top of commit `768d79645dac55108c0ce4c558764a95e8b2b178` at
`D:\EnviroInsights-India`. Open [/vayusim/?run=62&view=3d](http://localhost:8000/vayusim/?run=62&view=3d).
The existing server remains running. No models were trained, coefficients changed,
evaluation labels edited, or new phase of research started.

## Decisions

- Keep the existing Django application and one page with **2D Map | 3D Simulator |
  Vertical Section** tabs. Keep scenario inputs, hour selection and comparisons
  shared across views. Preserve the active view in example and share links.
- Use a bundled Three.js scene in local east/north metres. Real terrain and
  building inputs are absent, so show a flat coordinate grid and source/station
  markers. The existing 2D map continues to provide street context.
- Evaluate the unchanged engine at supplementary heights, including the native
  receptor and source heights. Do not extrude an image. Bound XY sampling at 100
  cells per side and explicitly separate supplementary and native ground peaks.
- Retain all original run summaries/grids. Store new versioned XYZ sidecars;
  GET reads, POST creates, historical uncached engines cannot be substituted.
- Use logarithmic concentration colours and optional vertical exaggeration for
  visibility. Point thinning and the threshold are display settings only. Points
  are samples, not advecting particles or trajectories. No automatic camera motion.
- Sources removed is an actual stored zero-emission run. Difference subtracts
  matching retained volumes and sections after checking geometry and zero values.
  Keep the camera unchanged across comparisons and hourly frames.
- Reuse the existing along-wind transect as an upright plane. Keep measured
  station totals separate; only plot retained stations inside the rotated domain.
- Cache a complete day before playback with two concurrent workers, bounded at
  56 volume entries. Missing hours clear the scene and disable comparisons.
- Keep local assets, explicit urban C/F warnings, both themes, keyboard controls,
  collapsible scenario inputs and a static 2D fallback. Commit locally; do not
  push the new feature without a further request.

## Implemented and checked

| Capability | Actual check |
| --- | --- |
| Orbit / pan / zoom | Pointer drag, wheel, right drag, region/canvas arrow keys, Top/Side/Reset all pass. |
| Height slider | Actual stored height 237.5 m selected; no extra requests; camera unchanged. |
| Upright section | Existing stored 61-height, 101-distance Delhi transect displayed in 3D and the Vertical Section tab. |
| Comparison | Retained zero-rate run #162 gives zero volume and zero displayed points; source-minus-removed peak matches source; camera coordinates identical. |
| Hourly playback | 24 actual available Delhi hours cached for 2025-01-15; noon-to-15:00 IST playback adds zero volume requests and shows the retained changing weather/field. |
| Missing hour | Browser-only day-response fixture marks one hour unavailable; actual hour-selection path clears field, summary and comparison controls. No stored data edited. |
| Responsive layout | No horizontal overflow at 320, 390, 768, 1440 and 1920 px; phone themes checked. |
| WebGL absence | Browser-only disabled-context fixture shows an explicit error and working static 2D alternative. |
| Network | Initial 3D tab makes zero OSM tile requests. Libraries/fonts are local; hidden map does not prefetch raster tiles. |

The browser run passed **18 checks** with no JavaScript page errors.
The missing-hour and disabled-WebGL checks are deliberate browser fixtures,
not observations or scientific results. Reproduce with the retained database and
example artifacts, Edge installed, the server at port 8000, and:

```powershell
npm.cmd --prefix frontend/vayusim3d ci --ignore-scripts
npm.cmd --prefix frontend/vayusim3d run build
npm.cmd --prefix frontend/vayusim3d run verify
```

## Sampling and original examples

The three example volumes have shape 38 × 100 × 100 at 100 m XY spacing.
Their sampled height axis includes 1.5 m and 50 m. Different spatial sampling
can change a sampled maximum. The native 50 m XY grid, its original peak,
summary, inputs and binary SHA256 remain intact. The interface labels both peaks.

| Original example | Native ground peak, unchanged (µg/m³) | New supplementary volume peak (µg/m³) | Its sampled height (m) |
| --- | ---: | ---: | ---: |
| Delhi / #62 | 15.641839027 | 10.941841125 | 50 |
| Mumbai / #63 | 11.536741257 | 8.070226669 | 50 |
| Hyderabad / #64 | 18.990890503 | 35.704223633 | 62.5 |

Values come from actual retained headers and the preservation check, stored in
[VAYUSIM3D_CHECKS.json](VAYUSIM3D_CHECKS.json). No new validation claim follows
from the renderer. All three examples still display **unvalidated branch**.

Delhi midnight and 03:00 frames returned zero source concentration using the
existing engine: the retained 1 g/s, 50 m source sits above the retained 25 m and
10 m mixing lids respectively. The frame inspector recorded the inputs and
weather in the command journal. Noon is nonzero and reproduces run #62. These
are model outputs, not missing-data substitutions. The new UI explicitly says
when the engine returned a zero field and exposes its flags.

## Checks and preservation

Actual complete suite: **331 passed**, 147 warnings, 133.41 seconds.
The nine added tests cover engine values at exact XYZ coordinates, cache-only GET,
idempotent POST, retained input/station identity, unchanged native bytes, zero-rate
comparison, bounded geometry, historical engine rejection and local tab/disclosure
contracts. No existing test was edited. Ruff check/format pass (284
Python files). Migration check: `No changes detected`. Production deployment
check: `System check identified no issues (0 silenced).` Health: database,
PostGIS, TimescaleDB, vector, Redis and Celery all true. Dependency audit: zero
reported vulnerabilities. Full commands and real outputs are in
[VALIDATION.md](../VALIDATION.md), entries prefixed `VayuSim 3D`.

The full-suite warnings were retained: SHAP colour deprecations, NumPy timedelta
deprecations, a NumPy binary-size runtime warning and a statsmodels convergence
warning. The production deployment check emitted no warnings.

| Protected group | Files | Before SHA256 | After |
| --- | ---: | --- | --- |
| phase3a2 | 316 | `c64f5280ed274fe25dd6556028d7e924da6b5c2196c4214f1fc11d7da944c350` | same |
| phase4 | 776 | `35ea23dbb976c1ddf5cb176c6f095d9226063e891bca23ba355087369945b8b4` | same |
| phase4_all_artifacts | 967 | `302ad61bf22f1d9e617d052a113f027c4c5ce80064d6e99c99766c8b8bc97335` | same |
| existing_tests | 58 | `d6a82fb3b766b6661c9092d4b753a7ad13e5d7bb28f5a4b673b74fa17a63fefa` | same |
| historical_results | 94 | `f801003cc8a8602871e043b2733cb444e2fcbcf1352bc7856fc3fc48ba5c374c` | same |
| physics_and_presets | 6 | `60f44bf7573b84522f49d5dc3fba3a2e97483b1995ccd6d2765e429deb815a0e` | same |
| Phase 5 questions/relevance | 1 | `f9e6d1eb712a772d4fac98479a98676b54ab9e7fb05219df8a1ecf667ee960b4` | same |

All four Phase 5 evaluation files also match, aggregate
`51c3354d68206b082d1f2c240c76c8c230da06ffc23754c2a147e624b6ec0d23`.
The existing Phase 6B artifact manifest verifies 131 unchanged artifacts. New
artifacts have a separate local `data/results/vayusim3d/manifest.json`; large
binaries remain local data, not bundled source. Before/after per-file identities
and original example proof are retained there and summarised in the checks JSON.

## Fixes during verification

- The first camera framing clipped the upper field. Fit the source plus the
  actual sampled plume bounds, while preserving the view during comparisons.
- Align the domain boundary and station inclusion test to the wind-rotated XY
  affine; use an east/north context grid only as labelled spatial context.
- Handle a zero field with an explicit message and zero-value legend.
- Support keyboard orbit after the canvas receives pointer focus, as well as
  direct focus on the scene region.
- Carry the retained city context into 3D playback labels: hourly API entries
  omit a display city name. The renderer now resolves it from the retained city
  slug, avoiding an undefined label without changing the API or stored results.
- Add byte-count, axis/shape, finite-value and SHA256 checks before rendering;
  clear old field metadata on failures rather than displaying stale content.

## Changed files

Backend: `apps/vayusim/volume.py`, API/URLs, and nine tests in the new
`tests/test_vayusim_volume.py`. Presentation: page template, new volume partial,
the existing 2D bridge, new volume CSS, local bundle/licence and rebuild source
under `frontend/vayusim3d/`. Node modules are excluded from Git and Docker builds.
README, architecture/data-model docs, the API contract, this report, check JSON,
screenshots and validation journal document actual behaviour.

## Screenshots

- [vayusim3d-desktop-dark](vayusim3d-desktop-dark.png)
- [vayusim3d-height-slice](vayusim3d-height-slice.png)
- [vayusim3d-upright-section](vayusim3d-upright-section.png)
- [vayusim3d-sources-removed](vayusim3d-sources-removed.png)
- [vayusim3d-difference](vayusim3d-difference.png)
- [vayusim3d-desktop-light](vayusim3d-desktop-light.png)
- [vayusim3d-vertical-tab](vayusim3d-vertical-tab.png)
- [vayusim3d-playback](vayusim3d-playback.png)
- [vayusim3d-phone-dark](vayusim3d-phone-dark.png)
- [vayusim3d-phone-light](vayusim3d-phone-light.png)
- [vayusim3d-missing-hour](vayusim3d-missing-hour.png)
- [vayusim3d-webgl-fallback](vayusim3d-webgl-fallback.png)

## Limitations

Primary PM2.5, flat terrain, steady state within each hour, hypothetical source
assumptions and educational scope remain. This is not CFD, a city building model,
AQI, a regulatory assessment or validation of urban C/F physics. Supplementary
XY sampling is coarser than some native grids. Vertical exaggeration and point
thinning are labelled, with an exact-height slice available. First preparation
computes and stores extra fields; fresh checkouts need the retained database and
artifacts for these examples. Browser QA used Edge with software WebGL; physical
phone GPU performance and touch gestures were not device-tested.
