# Pranavayu / Atmospheric Observatory

The website now has a bespoke editorial identity built around the idea of
making invisible air legible. It retains professional restraint and the
forest-green environmental theme while changing the actual composition.

Open <http://localhost:8000/>. Existing services remain running.

## Decisions

- Build an integrated atmospheric plate with an original line-mesh form,
  asymmetrical typography, registration lines and real project coverage counts.
  The mesh is explicitly labelled conceptual, not measured data. Its geometry
  is authored presentation artwork and does not use a dispersion result.
- Replace the overview's forecast-card grid with a dated city register. Keep
  the underlying values, replay labels, dates, units and subindex categories.
  Rows link to their actual city on the forecast page.
- Replace the feature-card grid with numbered horizontal lines of inquiry:
  compare, trace and simulate. Use open layouts and fine rules rather than
  rounded panels, novelty stickers, colour blocks or game-like controls.
- Extend the visual language to the working pages: margin notation, indexed
  navigation, serif headings, monospaced numeric readouts, instrument rules,
  forecast spines and an open source-library layout. Keep existing forms,
  scientific charts and warnings in place.
- Use an original air-continuum mark in the header and favicon. Retain the
  bilingual name and “The air of life.” Use local assets and system fonts;
  add no runtime dependency or external font/image request.
- Treat “Observatory” as a design metaphor for a research workspace. It does
  not claim a physical observatory, live monitoring or validated urban physics.
- Keep the art static, preserve reduced-motion support, visible keyboard focus,
  accessible labels and the dashboard/simulator light and dark modes.
- Commit locally without pushing. Preserve earlier design evidence, original
  scientific outputs, models, frozen evaluations and existing tests.

See [DESIGN.md](../DESIGN.md) for current implementation files and palette.

## Actual verification

| Check | Result |
| --- | --- |
| Layouts | 49 passed: seven main routes at 320, 390, 768, 1024, 1100, 1440 and 1920 px; no document horizontal overflow |
| Browser interactions | 12 passed, including city-register navigation, keyboard skip link, menus, 3D navigation, height/comparison/camera controls, 2D tab, phone scenario submission, selectors, library/source reader, Ask example filling, theme/serving check and reduced motion |
| Accessibility | 17 axe-core audits; zero violations under the selected WCAG A/AA tags |
| Browser exceptions | Zero uncaught JavaScript page errors in the completed run |
| Full web-container suite | 331 passed, 147 warnings in 83.63 s; validation entry 137 |
| Ruff and formatting | All checks passed; 292 files already formatted |
| Production deployment check | `System check identified no issues (0 silenced).` |
| Service health | `ok: true`; database, PostGIS, TimescaleDB, vector, Redis and Celery all true |

The existing SHAP/NumPy warnings and statsmodels convergence warning were not
silenced. The checks retain incomplete accessibility items for manual review; the result
is not a complete accessibility certification. Existing assertions were kept.
The browser coverage was extended with an intermediate desktop width and a
city-register link check. The Run scenario request returned HTTP 200, reopened
cached run 210 and loaded its stored 3D field. Its old playback was cleared.

### Initial browser timeout

The first long browser run timed out waiting for `fieldReady` at 320 px after
20 completed layouts. No uncaught JavaScript error was recorded. A fresh
320 px diagnostic loaded run 62, reported `rendererReady: true` and
`fieldReady: true`, and displayed its native and height-resolved fields.
The complete rerun then passed all 49 layouts and 12 interactions with the
existing readiness assertion and timeout intact. The initial timeout's root
cause was not established; no renderer/model change was made to mask it.
The failed run and real outputs remain in entries 126, 128, 129 and 133 of
[VALIDATION.md](../VALIDATION.md). The final browser run is entry 134.

## Preservation

Before (entry 125) and after (entry 136) identities match. Original research
figures, Phase 4 artifacts, physics/presets, test files and the three original
example summaries, input hashes and ground-grid bytes remain unchanged.
Existing manifests for the 3D work (73 artifacts), scenario checks (28),
maximalist theme (22) and previous minimalist theme (22) all match.

| Frozen set | Before and after SHA-256 |
| --- | --- |
| Phase 3A.2 | `c64f5280ed274fe25dd6556028d7e924da6b5c2196c4214f1fc11d7da944c350` |
| Phase 4 | `35ea23dbb976c1ddf5cb176c6f095d9226063e891bca23ba355087369945b8b4` |
| Phase 5 questions/relevance | `f9e6d1eb712a772d4fac98479a98676b54ab9e7fb05219df8a1ecf667ee960b4` |

## Saved evidence

[Machine-readable checks and identities](PRANAVAYU_OBSERVATORY_CHECKS.json) ·
[artifact manifest](../../data/results/pranavayu-observatory/manifest.json).
The manifest records 18 final screenshots and the browser reports.

- [Overview, desktop](pranavayu-observatory-2026-10-16T12-18-00-909Z-home-1440.png)
- [Overview, phone](pranavayu-observatory-2026-10-16T12-18-00-909Z-home-390.png)
- [Forecasts](pranavayu-observatory-2026-10-16T12-18-00-909Z-forecasts-1440.png)
- [Research](pranavayu-observatory-2026-10-16T12-18-00-909Z-research-1440.png)
- [Library](pranavayu-observatory-2026-10-16T12-18-00-909Z-library-1440.png)
- [Ask](pranavayu-observatory-2026-10-16T12-18-00-909Z-ask-1440.png)
- [Simulator, dark](pranavayu-observatory-2026-10-16T12-18-00-909Z-simulator-1440.png)
- [Simulator, light](pranavayu-observatory-2026-10-16T12-18-00-909Z-simulator-light.png)
- [Phone Run scenario](pranavayu-observatory-2026-10-16T12-18-00-909Z-phone-run-scenario.png)
