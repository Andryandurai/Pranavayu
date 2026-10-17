# Pranavayu free public hosting

Verified on 2026-10-17. Full application, hosted by the existing PC with a Vercel
public gateway. **The PC, Docker and tunnel must stay running.**

## Links

- Application: <https://pranavayu-gamma.vercel.app/>.
- 3D simulator: <https://pranavayu-gamma.vercel.app/vayusim/?view=3d>.
- Dashboard: <https://pranavayu-gamma.vercel.app/dashboard/>.
- Cited assistant: <https://pranavayu-gamma.vercel.app/ask/>.
- Health: <https://pranavayu-gamma.vercel.app/api/health/>.
- Existing GitHub repository: <https://github.com/Andryandurai/Pranavayu>.

Vercel project `pranavayu` belongs to `comeonletse-9603`, workspace `andy-bf71`.
The verified deployment is `dpl_4M8twjkiJs3FeKbStCiU2MnnrHGE`, with immutable URL
<https://pranavayu-qx0vnhf5n-andy-bf71.vercel.app>. The public gateway uploads only
its routing artifact; the full application data and compute remain on D:.
No GitHub push is part of this deployment.

## Decisions

1. The user required free hosting and explicitly accepted hosting from this PC
   while it, Docker and the tunnel remain running. Replace the earlier cloud
   proposal with this PC-hosted public preview. Do not claim independent cloud
   compute, managed cloud storage or permanent availability.
2. Preserve the existing development server on port 8000. Add a separate
   Gunicorn web container using production settings and an Nginx proxy bound
   only to `127.0.0.1:8011`. Reuse the existing database, workers and artifact
   paths. Do not add a second scheduler or retrain a model.
3. Use a Cloudflare Quick Tunnel with no new account and Vercel's existing Hobby
   project as the public address. The tunnel process runs hidden on Windows.
   No router port forwarding, Windows service installation or paid resources
   were needed. `cloudflared` 2026.10.1 was downloaded from the official release;
   its verified SHA-256 is
   `4d2490e74082c5d48dbfedaf92576fa5bd1702379ab88eb7faa0cfbe8dc891b6`.
4. Keep a separate random public-web secret in ignored local state. Permit only
   exact hosts/origins, overwrite forwarded protocol headers, disable Django
   debugging, block public administration and hidden-file routes, and bound
   anonymous writes at the proxy. Keep database/model/admin service ports private.
5. Make Vercel production deployments public as requested, retaining Vercel
   Authentication for preview deployments. This changes only this new project.
6. Use explicit Build Output API external routing. Standard static deployment
   successfully uploaded its marker but did not emit a working application
   rewrite in the observed deployment. Do not count Vercel's `READY` status alone
   as a working application: require a real JSON health response.

## Actual verification

| Check | Result |
| --- | --- |
| Full suite inside the web container | **331 passed**, 147 warnings, 125.43 s |
| Ruff and formatting | All checks passed; 294 files already formatted |
| Production deployment check | `System check identified no issues (0 silenced).` |
| Nginx configuration | Syntax OK; test successful |
| Public health | HTTP 200; database, PostGIS 3.6.4, TimescaleDB 2.30.2, vector 0.8.7, Redis and Celery all true |
| Public pages/layout | 14 passed: seven pages at 1440 and 390 px; no horizontal overflow |
| Browser smoke checks | 11 passed, including health, all seven forecast cities, desktop/phone 3D fields and scenario submission; no uncaught page errors |
| Forecast methods | 21 combinations: nine persistence, 12 model; policy source and fallback labels present |
| Run scenario | HTTP 200; cached run 210 reopened after changing the emission field to 1.37; the corresponding 3D field became ready |
| Assistant form over Vercel | HTTP 200, Extractive provider, 111,674 ms; four source-page links in the returned cited answer |
| Static assets | Observatory CSS and 3D viewer JavaScript HTTP 200 through Vercel |
| Public administration / hidden file | `/admin/` and `/.env` both HTTP 404 |
| Public 3D binary transport | Retained runs 62, 63 and 64 each downloaded as 1,520,000 bytes; all SHA-256 values equal their local retained source |

The warnings from SHAP, NumPy and statsmodels remain reported by the full suite.
The assistant request is an operational smoke check, not a new answer-quality
evaluation. No prompt, provider or evaluation label was tuned against it.

### Public 3D binary identities

| Run | SHA-256, equal locally and through Vercel |
| --- | --- |
| 62, Delhi | `68329339c83685c890e769f2b4d79cba1ee217b401a25b8ebca8eb0c5ceabdd1` |
| 63, Mumbai | `4978a01fc15cf5bcc27dc8f0ae8ffd12120e3b7a6322eae0fb75e2715d958585` |
| 64, Hyderabad | `a321b1a2b00d99c98dde6f51dace6211545d97ee88e8330e4dc7bc76a750a6c9` |

### Failures and fixes

- Initial CSS/JavaScript requests returned 403. Collected files used restrictive
  permissions that Nginx could not read. The launcher now sets generated static
  files to 0644 and directories to 0755. Both assets returned 200 on rerun.
- The first local browser smoke check tried submitting the scenario while the
  mobile controls were collapsed. The new harness now opens those controls and
  changes the emission input before submitting. No existing test or application
  assertion was weakened; the final public submission returned 200 and loaded
  the returned run's 3D field.
- The CLI deploy succeeded but the launcher initially read `url` at the top of
  its JSON response. CLI 64.5.0 nests it under `deployment`; the parser was fixed.
- The first standard static gateway returned Vercel `NOT_FOUND` for application
  routes while `/robots.txt` worked. Explicit Build Output API routing fixed the
  observed failure. The final public site and JSON health returned 200.
- The initial project protection setting redirected the immutable deployment
  URL to Vercel login. Production is now public; preview protection remains.
- A tunnel browser run timed out waiting for the first desktop 3D field while
  gateway deployment/configuration was also in progress. Its root cause was not
  established. A fresh diagnostic and the completed Vercel run passed with the
  same 90-second readiness assertion and unchanged renderer/model code.

## Evidence

- [Completed public browser report](pranavayu-public-2026-10-17T13-38-11-782Z.json).
- [Desktop homepage](pranavayu-public-2026-10-17T13-38-11-782Z-home-1440.png).
- [Phone homepage](pranavayu-public-2026-10-17T13-38-11-782Z-home-390.png).
- [Desktop 3D view](pranavayu-public-2026-10-17T13-38-11-782Z-simulator-1440.png).
- [Phone 3D view](pranavayu-public-2026-10-17T13-38-11-782Z-simulator-390.png).
- [Assistant smoke report](pranavayu-public-ask-2026-10-17T13-41-26-742Z.json) and
  [screenshot](pranavayu-public-ask-2026-10-17T13-41-26-742Z.png).
- Actual command/output logs: [VALIDATION.md](../VALIDATION.md), entries
  `007-public-local-prepare` through `019-public-binary-and-route-checks`,
  including failed attempts.

## Preservation

The frozen sets retain their expected SHA-256 values after deployment:

| Set | SHA-256 |
| --- | --- |
| Phase 3A.2 | `c64f5280ed274fe25dd6556028d7e924da6b5c2196c4214f1fc11d7da944c350` |
| Phase 4 evaluation | `35ea23dbb976c1ddf5cb176c6f095d9226063e891bca23ba355087369945b8b4` |
| Phase 5 questions/relevance | `f9e6d1eb712a772d4fac98479a98676b54ab9e7fb05219df8a1ecf667ee960b4` |

The identity check also passed for all 967 Phase 4 artifacts, 58 original test
files, 94 historical result files and the physics/preset files. Scientific code,
models, evaluation sets and existing tests were not edited. Public requests can
create ordinary runtime query/scenario records and caches, as in local use.

## Operation and limitations

Run `.\scripts\public.ps1 publish` from the project directory to start/reconnect
the preview and repoint Vercel after a new tunnel hostname. `status` shows links;
`stop` stops only the tunnel and public containers. Start Docker Desktop first.
The standard local site remains at <http://localhost:8000/>.

The PC must stay awake and online. A changing tunnel hostname, Cloudflare's
preview limits, slow CPU inference and upstream timeouts remain material
limitations. Quick Tunnels have no SLA and are intended for testing/previews,
not a permanent independent production backend. No automatic Windows startup
task or power-setting change was made. [Cloudflare reference](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).
This deployment adds no paid hosting plan; Vercel and tunnel service limits
still apply. Independent cloud hosting remains unprovisioned.
