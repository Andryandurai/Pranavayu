# Pranavayu visual design

The current direction is a professional minimalist research interface, suitable
for sharing the project with companies. It retains Pranavayu's environmental
identity while giving priority to legibility, evidence and clear navigation.
The brand remains **Pranavayu (प्राणवायु)**, **“The air of life.”**

Depth comes from careful typography, spacing, subtle tonal layers and soft
elevation. A restrained botanical airflow illustration adds identity to the
homepage without competing with its content. The earlier poster-style design
was superseded at the project owner's request.

## Decisions

- Apply the design in the existing Django application and shared templates.
  Keep the current routes and form controls so saved links and workflows work.
- Use forest `#194c3b`, ivory `#f7f8f4`, white surfaces and sage `#eaf0e6`.
  Keep muted green-grey supporting text, fine borders and soft shadows. Reserve
  amber for warnings and blue for focus/observation distinctions. These interface
  colours do not redefine AQI, concentration or uncertainty.
- Use system fonts and a locally authored SVG illustration. No third-party
  image service, remote font, runtime UI dependency or hosting service is needed.
  The illustration is decorative and explicitly labelled as not a measured field.
- Use a restrained serif headline on the overview and clear sans-serif headings
  throughout the working pages. Avoid all-caps display type, novelty stamps,
  patterned backgrounds, offset shadows and oversized footer lettering.
- Give desktop sections space and consistent alignment. Use a compact catalogue
  strip, clear dated forecast cards and focused capability summaries. Stack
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

- `apps/dashboard/static/dashboard/professional.css`: active theme and responsive rules.
- `apps/dashboard/static/dashboard/atmosphere-study.svg`: original quiet botanical study.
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

Command output is retained under the `Pranavayu professional` entries in
[VALIDATION.md](VALIDATION.md). Current results and screenshots are recorded in
[the verification report](results/PRANAVAYU_PROFESSIONAL.md). The prior
[maximalist report](results/PRANAVAYU_MAXIMALISM.md) and screenshots remain as
historical records; they do not describe the active design.
