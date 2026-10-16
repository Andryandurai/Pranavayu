# Pranavayu visual design

The maximalist direction treats Pranavayu as an environmental field journal and
a public-facing poster: large condensed headings, contrasting italic serif type,
layered botanical and airflow artwork, paper grain, stamps, solid colour blocks,
heavy borders and offset shadows. The brand remains **Pranavayu (प्राणवायु)**,
**“The air of life.”**

## Decisions

- Apply the design in the existing Django application and shared templates.
  Keep the current routes and form controls so saved links and workflows work.
- Use forest `#153d2c`, paper `#f4eddb`, lime `#d7ef80`, cobalt `#3154d4`,
  marigold `#ffd05c`, coral `#f0a489` and sky `#b9dedb` for the interface.
  These decorative colours do not redefine AQI, concentration or uncertainty.
- Use system fonts and a locally authored SVG illustration. No third-party
  image service, remote font, runtime UI dependency or hosting service is needed.
  The illustration is decorative and explicitly labelled as not a measured field.
- Keep the large typography and dense composition on desktop. Stack panels on
  phones, collapse navigation at 1050 px and keep the simulator controls within
  its existing responsive layout. Tables can scroll within their own panels.
- Preserve data, research figures, coefficients, forecasts, source citations,
  validation labels, warnings and the simulator's measured/modelled distinction.
  The homepage coverage counts continue to come from the retained catalogue.
- Keep functional light/dark modes on the evidence dashboard and simulator,
  visible focus rings, a keyboard skip link, semantic form labels and reduced
  motion support. Give scrollable station and forecast regions keyboard focus.
- Use timestamped browser evidence. Preserve all historical screenshots, frozen
  evaluations, existing tests and scenario artifacts. Commit locally; do not push.

## Implementation

- `apps/dashboard/static/dashboard/maximal.css`: shared theme and responsive rules.
- `apps/dashboard/static/dashboard/air-atlas.svg`: original decorative collage.
- `apps/dashboard/templates/dashboard/home_poster.html`: homepage composition;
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

Command output and failed attempts are retained under the `Pranavayu maximalism`
entries in [VALIDATION.md](VALIDATION.md). Final results and screenshots are
recorded in [the design verification report](results/PRANAVAYU_MAXIMALISM.md).
