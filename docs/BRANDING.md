# Pranavayu branding

The project's public name is **Pranavayu (प्राणवायु)**. Its tagline is
**“The air of life.”** The name and tagline were chosen by the project owner.

Use Pranavayu in website navigation, browser titles, footers, the source
dispersion lab, admin presentation, API documentation and current project prose.
The bilingual header marks the Devanagari spelling with `lang="sa"` and uses
system fonts; no external font request is added. VayuSim remains the simulator's
feature name within Pranavayu.

## Decisions

- Treat this as a public branding change. Retain the existing Python import
  package `enviroinsights`, database/Compose identifiers, directory
  `D:\EnviroInsights-India`, migrations and historical experiment identifiers.
  A branding change requires no database migration, data move or service reset.
- Keep the repository at `Andryandurai/Pranavayu`; no remote or repository rename
  is needed. Commit locally without pushing.
- Preserve frozen evaluations, research figures, prior screenshots, citations,
  historical reports and command transcripts. Their older name records their
  original context. Do not rewrite evidence or regenerate model outputs.
- Keep the existing scientific limits, educational scope and warnings visible.
  The public-health register of the brand does not establish a health outcome
  or validate a dispersion model.

See the `Pranavayu branding` entries in [VALIDATION.md](VALIDATION.md) for actual
checks and browser output.

## Verification

The live header/footer and browser-title HTML passed checks on the overview,
dashboard, forecasts, research, library, Ask and VayuSim pages. Admin and OpenAPI
titles also show Pranavayu. The full suite passed: 331 tests, 147 existing
warnings, 73.16 seconds. Ruff and production deployment checks passed. Frozen
evaluations and original physics remain unchanged.

Visual browser verification could not complete: headless browser attempts failed
while the host had as little as 236 MB free physical memory. A graphics-disabled
retry also failed. HTTP content checks succeeded, but phone layout and glyph
rendering were not visually reverified for this branding pass. No running user
services or memory configuration were changed. Actual outcomes are retained in
[PRANAVAYU_BRANDING_CHECKS.json](results/PRANAVAYU_BRANDING_CHECKS.json).
