# Pranavayu professional minimalist design

The current website uses a restrained research interface suitable for sharing
with companies. The environmental identity remains: forest green, warm ivory,
muted sage, the bilingual Pranavayu name and “The air of life.”

Open <http://localhost:8000/>. The existing server remains running.

## Decisions

- Replace the poster treatment with editorial typography, generous spacing,
  consistent alignment, fine dividers, white surfaces and subtle elevation.
  Remove novelty stamps, saturated blocks, paper dots, thick outlines, Impact
  headings and the oversized footer wordmark.
- Keep identity through a quiet botanical airflow study. Use local SVG and
  system fonts; add no runtime dependency or external asset request. Label the
  illustration as decorative rather than data.
- Present real catalogue counts, dated forecasts and concise capability
  summaries on the overview. Keep replay dates, source support and scientific
  limits visible. Do not imply a live forecast or validated urban model.
- Apply the shared design to the overview, dashboard, forecasts, research,
  library, Ask, source reader and simulator. Retain phone navigation and the
  dashboard/simulator light and dark modes.
- Preserve all scientific results, figures, model coefficients, stored
  scenarios, evaluations and existing tests. Save new timestamped evidence;
  keep the prior maximalist screenshots and reports as historical records.
- Commit locally without pushing. No deployment or service reset is needed.

See [DESIGN.md](../DESIGN.md) for the active palette and component files.

## Verification

| Check | Actual result |
| --- | --- |
| Responsive layouts | 42 passed: seven main routes at 320, 390, 768, 1024, 1440 and 1920 px; no document horizontal overflow |
| Functional browser checks | 11 passed, including skip link, mobile menus, 3D navigation, height/comparison/camera controls, 2D tab, phone Run scenario, selectors, search, source reader, Ask example filling, dashboard theme/serving check and reduced motion |
| Accessibility | 17 axe-core audits, zero violations under the selected WCAG A/AA tags |
| Browser exceptions | Zero uncaught JavaScript page errors |
| Full web-container suite | 331 passed, 147 warnings in 120.06 s; validation entry 117 |
| Ruff and formatting | All checks passed; 291 files already formatted |
| Production deployment check | `System check identified no issues (0 silenced).` |
| Service health | `ok: true`; database, PostGIS, TimescaleDB, vector, Redis and Celery all true |

The final browser run completed at `2026-10-16T11:40:04.549Z` and saved 18
screenshots. Automated accessibility output retains incomplete items for manual
review; the automated result does not establish complete WCAG conformance.
The existing SHAP/NumPy deprecation and binary-size warnings, plus the
statsmodels convergence warning, remain visible in the full suite output.
The scenario check returned HTTP 200, reopened cached run 210, loaded its 3D
field and cleared the old playback. Scientific calculations were not changed.

### Issues resolved during review

- During a dashboard theme switch, button backgrounds interpolated through a
  colour that reduced text contrast to 3.74. Theme-button transitions now affect
  border/shadow only, keeping text and surface colours in sync. The dark-mode
  audit passes, including immediately after toggling.
- The active simulator navigation rule inherited green text on its green button
  because of CSS specificity. An explicit active style restores white text. A
  new browser assertion checks that foreground/background differ, supplementing
  manual screenshot review. Existing assertions remain intact.
- The complete browser run was repeated after the final source change. Earlier
  attempts and actual output remain in [VALIDATION.md](../VALIDATION.md), entries
  109, 111, 112 and 114. No test was weakened to obtain a pass.

## Preservation

Before (entry 108) and after (entry 115) hashes match. Original research figures,
Phase 4 artifacts, physics/presets and test files retain their baseline identity.
The original example summaries, input hashes and grid bytes are unchanged.
Prior 3D evidence (73 artifacts), scenario evidence (28) and maximalist design
evidence (22) also match their existing manifests.

| Frozen set | Before and after SHA-256 |
| --- | --- |
| Phase 3A.2 | `c64f5280ed274fe25dd6556028d7e924da6b5c2196c4214f1fc11d7da944c350` |
| Phase 4 | `35ea23dbb976c1ddf5cb176c6f095d9226063e891bca23ba355087369945b8b4` |
| Phase 5 questions/relevance | `f9e6d1eb712a772d4fac98479a98676b54ab9e7fb05219df8a1ecf667ee960b4` |

## Saved evidence

[Machine-readable checks and identities](PRANAVAYU_PROFESSIONAL_CHECKS.json) ·
[artifact manifest](../../data/results/pranavayu-professional/manifest.json).

- [Overview, desktop](pranavayu-professional-2026-10-16T11-39-02-033Z-home-1440.png)
- [Overview, phone](pranavayu-professional-2026-10-16T11-39-02-033Z-home-390.png)
- [Forecasts](pranavayu-professional-2026-10-16T11-39-02-033Z-forecasts-1440.png)
- [Research](pranavayu-professional-2026-10-16T11-39-02-033Z-research-1440.png)
- [Library](pranavayu-professional-2026-10-16T11-39-02-033Z-library-1440.png)
- [Ask](pranavayu-professional-2026-10-16T11-39-02-033Z-ask-1440.png)
- [Simulator, dark](pranavayu-professional-2026-10-16T11-39-02-033Z-simulator-1440.png)
- [Simulator, light](pranavayu-professional-2026-10-16T11-39-02-033Z-simulator-light.png)
- [Phone Run scenario](pranavayu-professional-2026-10-16T11-39-02-033Z-phone-run-scenario.png)
