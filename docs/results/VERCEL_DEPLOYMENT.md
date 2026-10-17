# Pranavayu Vercel deployment preflight

Date: 2026-10-17. Current status: **full PC-hosted public preview published at
<https://pranavayu-gamma.vercel.app/>**. The user approved PC-dependent hosting
after requiring free-only services. See [PUBLIC_HOSTING.md](PUBLIC_HOSTING.md)
for the deployment and real verification results. The independent cloud route
described below was investigated but not provisioned.

## Account and project

The authenticated Vercel CLI account matches the requested account:

- Username: `comeonletse-9603`.
- Email: `comeonletse@gmail.com`.
- Workspace: `andy-bf71` (`andy`, Hobby).
- Project: `pranavayu` (`prj_jWxJTA1IYmkevV9RgJD611RZRtvT`).
- [Project dashboard](https://vercel.com/andy-bf71/pranavayu).
- CLI: `64.5.0`, run through `npx` with the npm cache under ignored `.tools` on D:.

The project dashboard is an administration link, not a deployed application URL.
The local source was linked without pushing GitHub or changing the other projects
in this account. The source commit is
`57b557fb4f2b6c3d8156a05ce32ee631d6a1f44b`.

## Initial independent-cloud deployment blockers

At the initial preflight, the account had no connected integration resources,
the project's production environment had no variables, and its deployment list
was empty. The later PC-backed gateway needs no managed database resources.

The running application uses PostgreSQL at Compose hostname `db`, port `5432`.
Its database reports **11 GB** and requires PostGIS, TimescaleDB and pgvector.
Redis, Celery, the local encoder service and MLflow also use Compose networking.
These addresses are not production service endpoints.

Saved forecasts, simulator grids, document/model artifacts and MLflow files live
under local `data/` paths. Simulator requests create new artifacts there; merely
uploading the source does not preserve those files across cloud instances. The
application currently has no implemented cloud artifact-storage adapter.

Vercel supports a [container runtime](https://vercel.com/docs/functions/runtimes/container)
and [daemon processes](https://vercel.com/docs/daemons), so native libraries and
workers are not categorically unsupported. Daemon storage is ephemeral; it is
not a replacement for a durable database or artifact store. The existing
`docker/Dockerfile` and Compose setup are for local development, not a completed
Vercel production configuration.

The measured local application image is **4,288,690,960 bytes**. Collected static
assets were prepared in ignored `.tools/vercel-deploy/static`: **186 files,
5,091,387 bytes**, including the observatory stylesheet and the 3D volume viewer.
Those files were preparation only. The later public preview collects its own
assets under `.tools/public-hosting/static`.

## Decisions

1. Create a separate `pranavayu` project under the verified account's existing
   `andy-bf71` workspace. Do not reuse resources belonging to unrelated projects.
2. Keep the local application and scientific results unchanged. The later,
   explicitly approved PC-hosting decision exposes only a separate production
   web entry point through a preview tunnel. The database remains private.
   Do not describe the tunnel as independent production cloud hosting.
3. Keep `.vercel/`, local environment files, CLI caches and backup files out of
   version control or deployment uploads as appropriate. The CLI-generated
   `.env.local` contains an authentication token and is ignored; its contents
   were not printed or copied into this report.
4. The user selected the **full application**, then explicitly required **free
   hosting only**. Do not create paid resources or publish a reduced static demo
   as a substitute. Railway was investigated and suggested, but is unconnected
   and is not being provisioned under the zero-budget constraint.
5. Do not deploy the current source with missing production services and call
   failing dynamic routes a completed deployment. No production environment
   values or fabricated service endpoints were supplied.

## What independent cloud hosting would still need

- A reachable PostgreSQL instance with capacity for the existing database and
  compatible PostGIS, TimescaleDB and pgvector extensions, plus a tested restore.
- A reachable Redis broker/cache and production endpoints for the worker,
  encoder and model/artifact services that the application uses.
- Durable artifact storage and the application changes/configuration needed to
  use it. No such storage adapter is claimed to exist yet.
- Production secrets set securely in Vercel, including `DJANGO_SECRET_KEY` and
  `DATABASE_URL`, plus allowed hosts, trusted origins and the applicable service
  URLs from `enviroinsights/settings/base.py`. Do not paste secrets into chat or
  copy the local `.env` wholesale: its Compose hostnames are local-only.
- A production build/runtime configuration, migrations, asset serving, and
  verification of public routes, health, forecasts and scenario execution.

The read-only demo option was not selected. All follow-up work must preserve the
full application and the free-only requirement.

## Earlier free-only cloud investigation

The user confirmed that no Oracle Cloud account exists and requested signup
instructions. Oracle CLI authentication/configuration is absent on this machine.
The account-creation and identity-verification steps must be completed by the
user; passwords, card details and MFA codes must not be pasted into chat.

The unimplemented cloud proposal used Vercel as the public entry point, using its supported
[external-origin routing](https://vercel.com/docs/routing/rewrites), with the
full Docker application, PostgreSQL, Redis and artifacts on an Oracle Cloud
Always Free VM. Persistent VM storage preserves the existing filesystem paths;
it avoids claiming that the application already has an object-storage adapter.
This route is **proposed, not deployed or runtime-verified**.

Current [Oracle Always Free documentation](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)
lists an aggregate **2 OCPUs / 12 GB RAM** for Ampere A1 in an Always Free tenancy,
and **200 GB** combined boot/block storage in the home region. Older 4-OCPU /
24-GB guidance is not used. Capacity can be unavailable; idle instances can be
reclaimed. A resource must fit the tenancy's remaining free allowance; this is
not an unconditional uptime or availability guarantee. Do not upgrade the account
or substitute a paid/trial-only resource when free capacity is unavailable.

The current `timescale/timescaledb-ha:pg16` manifest includes `linux/amd64` and
`linux/arm64`. The complete application has not yet been built or smoke-tested
on ARM. Public TLS routing, production runtime configuration and secure cloud
authentication still need to be completed before publishing a Vercel URL.

Oracle's [signup FAQ](https://www.oracle.com/cloud/free/faq/) requires credit/debit
card identity verification and describes temporary authorization holds. This is
a required user action, not permission to incur hosting charges.

### Local migration preparation

An ignored local custom-format database dump was prepared without stopping the
local application:

- File: `.tools/vercel-deploy/export-20261017-182205/pranavayu.dump`.
- Size: **451,901,649 bytes**.
- SHA-256: `52e99171af60579b580543be6bf0adea01e128f7ae6eaf734e814991ee037698`.
- `pg_restore --list` succeeded: **11,299** table-of-contents entries.
- This is a local export, **not a tested restoration or an off-device backup**.

`pg_dump` exited successfully but warned about Timescale's `continuous_agg`
circular foreign keys. A future restore must follow the documented
[Timescale pre/post-restore procedure](https://www.tigerdata.com/docs/reference/timescaledb/administration)
and be checked on an isolated target. No restore success is claimed here.

The first artifact inventory failed in Windows Python with `WinError 1920` on a
Hugging Face cache symlink. The Linux retry handled relative symlinks but then
failed on permissions for `data/models/ollama/cache/model-recommendations.json`.
No complete artifact inventory or cloud migration is claimed. Source permissions,
models and scientific artifacts were not edited to bypass this. A future cloud
migration still needs a complete inventory and consistent restoration checks.

## Evidence and preservation

The actual CLI, service, database, HTTP and identity-check output is recorded in
[VALIDATION.md](../VALIDATION.md) under **Vercel deployment preflight**. The first
capture stopped because Windows PowerShell treated the Vercel CLI's ordinary
stderr progress message as a terminating error; the capture was rerun with
explicit native exit-code checks. This was a logging issue, not a deployment.

The frozen identities still match the required values:

| Set | SHA-256 |
| --- | --- |
| Phase 3A.2, 316 files | `c64f5280ed274fe25dd6556028d7e924da6b5c2196c4214f1fc11d7da944c350` |
| Phase 4, 776 evaluation files | `35ea23dbb976c1ddf5cb176c6f095d9226063e891bca23ba355087369945b8b4` |
| Phase 5 questions/relevance | `f9e6d1eb712a772d4fac98479a98676b54ab9e7fb05219df8a1ecf667ee960b4` |

The initial preflight changed only exclusions/documentation and ignored export
tools. The later [PC-backed public preview](PUBLIC_HOSTING.md) adds deployment
configuration, a launcher and a browser smoke check. Its full suite passed all
331 tests. Models, evaluations, scientific code and existing tests remain
unchanged. No cloud database, VM or paid service was created, and no GitHub push
was performed.
