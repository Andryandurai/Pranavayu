# Pranavayu maximalist website theme

The theme is implemented across the overview, evidence dashboard, forecasts,
research, library, Ask and VayuSim. The source reader inherits the shared shell.
It uses a poster composition, large condensed and italic headings, layered
leaf/airflow artwork, patterned paper, colour blocks, stamps, heavy borders,
offset shadows and a large footer wordmark.

Open <http://localhost:8000/> or the [3D simulator](http://localhost:8000/vayusim/?view=3d).
The existing Compose services remain running.

## Decisions

- Interpret maximalism as a rich editorial layout around the existing research
  application. Use Pranavayu's “The air of life” identity and bilingual branding.
- Keep the native Django pages and existing scientific controls. Use a shared
  stylesheet and an original local SVG rather than external fonts, imagery or
  a replacement frontend framework. No hosting or publishing action is needed.
- Use decorative colour and illustration without changing the meaning of
  scientific palettes, original figures, model output, stored results or warnings.
  The artwork is labelled “not a measured field”; coverage counts remain dynamic.
- Retain light/dark modes, keyboard controls, labelled inputs, the skip link,
  reduced motion and phone navigation. Make overflow regions keyboard reachable.
- Keep historical evidence and frozen files intact. Save timestamped screenshots
  and commit the presentation work locally without pushing.

The [design guide](../DESIGN.md) records the palette and implementation files.

## Real verification results

| Check | Actual result |
| --- | --- |
| Responsive browser layouts | 42 passed: seven main routes at 320, 390, 768, 1024, 1440 and 1920 px; no document horizontal overflow |
| Interaction checks | 11 passed; menus, skip link, homepage 3D navigation, 3D height/comparison/camera, 2D tab, phone scenario submission, forecast and research selectors, library/source reader, Ask example filling, dashboard theme/serving check and reduced motion |
| Accessibility | 17 axe-core audits; zero violations under the selected WCAG A/AA tags; default pages at desktop/phone, simulator light mode, source reader and dashboard dark mode |
| Browser exceptions | Zero uncaught JavaScript page errors |
| Full web-container suite | 331 passed, 147 warnings in 72.55 s |
| Ruff and formatting | All checks passed; 289 files already formatted |
| Production deployment check | `System check identified no issues (0 silenced).` |
| Development health | `ok: true`; database, PostGIS, TimescaleDB, vector, Redis and Celery all true |
| Browser tooling dependencies | npm audit: zero vulnerabilities |
| Services | All nine existing Compose services running; database, Redis, MLflow, rag-models and rag-reranker report healthy |

The browser run used Playwright 1.64.1, axe-core 4.14.0 and installed Microsoft
Edge with software WebGL. Automated accessibility checks retain incomplete items
for manual review; zero reported violations is not a full accessibility certification.
The existing test warnings include SHAP/NumPy deprecations, a binary-size runtime
warning and a statsmodels convergence warning; they were not silenced or changed.

The phone scenario request returned HTTP 200, reopened cached run **210** and
displayed its stored height field. The returned native peak was
**21.429319381713867 µg/m³**. The old playback was cleared and disabled. Height
and comparison controls preserved the camera, and the source-removed field was
zero. These are observed browser/API results, not newly fitted estimates.

### Issues found and corrected

| Initial issue | Root cause | Fix and rerun |
| --- | --- | --- |
| Small simulator tab labels below text contrast threshold | Inherited 0.7 opacity reduced contrast to 4.34 | Restore full opacity; final audits pass |
| Station list and phone forecast table could not receive keyboard focus | Scroll containers had no focusable content or tab stop | Add labelled regions with `tabindex="0"`; final audits pass |
| Illustration intrinsic-width assertion failed | SVG had a viewBox without explicit intrinsic width/height | Declare 800 × 760 intrinsic size and await the loaded image; final check passes |
| Light-mode station legend below text contrast threshold | Pale blue label on cream, contrast 1.92 | Use darker blue label text; retain the scene's station colours; final light-mode audit passes |

No existing tests, evaluation thresholds or labels were edited. Failed attempts
and actual output remain in [VALIDATION.md](../VALIDATION.md), entries 087,
091 and 096. The final browser report started at
`2026-10-16T11:12:44.469Z`.

## Preservation

The before check (entry 084) and after check (entry 098) match the expected hashes.
Phase 4's complete artifact set, historical results, existing tests and physics
also match their retained baseline. Every prior 3D artifact (73) and scenario
verification artifact (28) passed its existing manifest. The original Phase 6B
manifest's 131 artifacts also match.

| Frozen set | Before and after SHA-256 |
| --- | --- |
| Phase 3A.2, 316 files | `c64f5280ed274fe25dd6556028d7e924da6b5c2196c4214f1fc11d7da944c350` |
| Phase 4, 776 evaluation files | `35ea23dbb976c1ddf5cb176c6f095d9226063e891bca23ba355087369945b8b4` |
| Phase 5 questions/relevance | `f9e6d1eb712a772d4fac98479a98676b54ab9e7fb05219df8a1ecf667ee960b4` |

Original examples #62, #63 and #64 retain their full summaries, input hashes and
ground-grid bytes. Their peaks remain **15.641839027404785**, **11.536741256713867**
and **18.990890502929688 µg/m³** respectively. No model retraining or evaluation
rerun occurred.

## Evidence and screenshots

[Machine-readable checks, original attempts and identities](PRANAVAYU_MAXIMALISM_CHECKS.json).
The new [artifact manifest](../../data/results/pranavayu-maximalism/manifest.json)
records 18 final screenshots and the browser reports. Raw result bodies remain
in the retained workspace; the final check JSON and screenshots are committed.

- [Overview, desktop](pranavayu-maximal-2026-10-16T11-12-44-469Z-home-1440.png)
- [Overview, phone](pranavayu-maximal-2026-10-16T11-12-44-469Z-home-390.png)
- [Evidence dashboard, desktop](pranavayu-maximal-2026-10-16T11-12-44-469Z-dashboard-1440.png)
- [Forecasts, phone](pranavayu-maximal-2026-10-16T11-12-44-469Z-forecasts-390.png)
- [Research, desktop](pranavayu-maximal-2026-10-16T11-12-44-469Z-research-1440.png)
- [Library, desktop](pranavayu-maximal-2026-10-16T11-12-44-469Z-library-1440.png)
- [Ask, desktop](pranavayu-maximal-2026-10-16T11-12-44-469Z-ask-1440.png)
- [Simulator, dark](pranavayu-maximal-2026-10-16T11-12-44-469Z-simulator-1440.png)
- [Simulator, light](pranavayu-maximal-2026-10-16T11-12-44-469Z-simulator-light.png)
- [Phone Run scenario](pranavayu-maximal-2026-10-16T11-12-44-469Z-phone-run-scenario.png)

The historical branding report's memory-related browser failure remains an
accurate record of that earlier run. This design run completed browser checks
without changing `.wslconfig`, stopping user services or changing retained data.
