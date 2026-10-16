# Pranavayu visual design

The current direction is **Atmospheric Observatory**: a bespoke editorial
research interface with the restraint of minimalism and a visual language drawn
from field records and scientific instruments. The brand remains
**Pranavayu (प्राणवायु)**, **“The air of life.”**

The owner requested a more distinctive design after the earlier minimalist
version. The composition now has its own structure: a dark atmospheric plate,
an original line-mesh form, an actual city register, numbered lines of inquiry,
margin annotations, open page layouts and fine instrument rules. It is a design
metaphor, not a claim that the project operates a physical observatory.

## Decisions

- Apply the design in the existing Django application and shared templates.
  Keep the current routes and form controls so saved links and workflows work.
- Use forest `#194c3b`, ivory `#f3f2ec`, white surfaces and sage `#eaf0e6`.
  Keep muted green-grey supporting text, fine borders and quiet tonal changes. Reserve
  amber for warnings and blue for focus/observation distinctions. These interface
  colours do not redefine AQI, concentration or uncertainty.
- Use system fonts and a locally authored SVG mesh and air-continuum mark. No third-party
  image service, remote font, runtime UI dependency or hosting service is needed.
  The illustration is decorative and explicitly labelled as not a measured field.
- Pair editorial serif headlines with monospaced registration and numeric
  readouts. Keep paragraphs and working controls in a readable sans-serif font.
  Use margin notation, restrained numbering and thin rules as the shared motif.
- Change the composition as well as the palette: integrate the hero into a dark
  atmospheric plate, arrange dated city outlooks as a register, and present
  research/source/simulation pathways as numbered horizontal spreads. Stack
  panels on phones, collapse navigation at 1050 px and retain the simulator's
  responsive layout. Tables can scroll within their own panels.
- Preserve data, research figures, coefficients, forecasts, source citations,
  validation labels, warnings and the simulator's measured/modelled distinction.
  The homepage coverage counts continue to come from the retained catalogue.
- Keep functional light/dark modes on the evidence dashboard and simulator,
  visible focus rings, a keyboard skip link, semantic form labels and reduced
  motion support. Give scrollable station and forecast regions keyboard focus.
- Use timestamped browser evidence. Preserve all historical screenshots, frozen
  evaluations, existing tests and scenario artifacts. Commit locally; do not push.

## Implementation

- `apps/dashboard/static/dashboard/observatory.css`: active theme and responsive rules.
- `apps/dashboard/static/dashboard/air-continuum.svg`: original decorative line mesh.
- `apps/dashboard/static/dashboard/air-mark.svg`: matching favicon; the header uses
  the same continuum motif as inline SVG.
- `apps/dashboard/templates/dashboard/home_overview.html`: homepage composition;
  the wrapper remains `home.html`.
- Shared base and page body classes connect the theme to all seven main routes;
  the source reader shares the same typography, navigation and footer.
- `frontend/design/verify.cjs`: live layout, accessibility and interaction checks,
  using Playwright, the installed Microsoft Edge and axe-core.

Run the website with `scripts/dev.ps1 up`, then open <http://localhost:8000/>.
The browser runner uses the retained local database. Its Run scenario check
submits a hypothetical source; it can create a saved development scenario when
an identical run is not already cached. It does not edit evaluation fixtures.

## Verification

Command output is retained under the `Pranavayu observatory` entries in
[VALIDATION.md](VALIDATION.md). Current results and screenshots are recorded in
[the verification report](results/PRANAVAYU_OBSERVATORY.md). The prior
[minimalist report](results/PRANAVAYU_PROFESSIONAL.md),
[maximalist report](results/PRANAVAYU_MAXIMALISM.md) and screenshots remain as
historical records; they do not describe the active design.
