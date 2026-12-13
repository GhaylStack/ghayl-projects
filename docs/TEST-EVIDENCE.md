# Ghayl Projects verification record

[Actions](https://github.com/GhaylStack/ghayl-projects/actions) · [English procedure](en/testing.md) · [إجراءات التحقق](ar/testing.md)

This file lists the evidence required for a candidate commit. No CI outcome is asserted here. Check the run for that exact commit and record failed or skipped jobs separately.

لا يثبت وجود أوامر الاختبار نجاحها. طابق معرّف النسخة مع تشغيل GitHub Actions وأرفق النتائج الفعلية وسجّل أي إخفاق أو تخطٍّ.

| Check | Evidence to retain |
| --- | --- |
| Foundation | Pinned commit `8de49efb83121816f5842628946ce6a6096fc94b`, prepared solution and reviewed `InitialProjects` migration |
| Domain | Release build, architecture report and `Projects.Tests` results |
| Persistence | Docker-backed integration report with `FullyQualifiedName~ProjectsWorkspaceHttpTests` and tenant isolation results |
| Browser | Chromium report and screenshots for `tests/projects/workspace.spec.ts`. HTTP is mocked. |
| Deployment | PostgreSQL upgrade, restart, second migration and backup restoration with synthetic records |

## Live acceptance

Make plan approval depend on a survey. Reject the reverse link, complete the survey and check that approval becomes available.

اربط اعتماد الخطة بإنهاء المسح وتحقّق من رفض الربط العكسي، ثم أتمّ المسح وتأكد من إتاحة الاعتماد.

```sh
dotnet build src/GhaylProjects.slnx -c Release -warnaserror
dotnet test src/Tests/Projects.Tests/Projects.Tests.csproj -c Release
dotnet test src/Tests/Architecture.Tests/Architecture.Tests.csproj -c Release
dotnet test src/Tests/Integration.Tests/Integration.Tests.csproj -c Release --filter "FullyQualifiedName~ProjectsWorkspaceHttpTests"
npm ci --prefix clients/dashboard
npm run build --prefix clients/dashboard
npm run lint --prefix clients/dashboard
cd clients/dashboard
npx --no-install playwright install chromium
npm run test:e2e -- --project=chromium tests/projects/workspace.spec.ts
```

## Local results · 2026-12-13 UTC

Linux x64, .NET SDK 11.0.101, Node 26.14.0, Docker, PostgreSQL 18.7 Alpine (ICU) and RustFS 1.0.7. Base `7474f3c`, generated source `104cc10`, Projects `31ac8bc`, backend retest `bd9183c`, browser and documentation snapshot `1c97b52`. No backend changes between the last two. Results are local. Raw test outputs, tokens, database dumps and runtime logs stay out of Git.

نجح محليًا 577 اختبارًا للخادم دون إخفاق أو تخطٍّ، وثلاث حالات Chromium بمحاكاة الشبكة، ومسار حي مستقل. اجتازت الاستعادة مطابقة بصمات بيانات ثلاث محافظ وتسع عمليات تدقيق. لم يكتمل تشغيل Aspire بسبب TLS في حاويات Alpine. لا تشمل النتائج ويندوز أو تشغيل GitHub Actions أو النشر.

| Command or selection | Observed result |
| --- | --- |
| `python3 scripts/bootstrap-foundation.py ../starter`, `python3 scripts/integrate-product.py`, `python3 scripts/validate-repository.py`, `python3 scripts/prepare-migrations.py`, `python3 .github/scripts/check-product.py` | Generated 2,995 files at the specified pin. Original license, notices and licenses directory match. InitialProjects already present, no generation plan. Repeating integration left registrations unchanged after excluding assemblies with no Mediator messages. |
| `dotnet restore src/GhaylProjects.slnx`, `dotnet build src/GhaylProjects.slnx -c Release --no-restore -warnaserror` | Passed, 0 warnings and 0 errors in final build. |
| `dotnet test src/Tests/PROJECT/PROJECT.csproj -c Release --no-build` for each project | Projects.Tests 4/4 including SQLite and 1,500-node cycle, Architecture.Tests 64/64, Identity.Tests 406/406. |
| Integration.Tests with `--filter FullyQualifiedName~ProjectsWorkspaceHttpTests` | 2/2. Anonymous denial, viewer and contributor restrictions, tenant separation, live organization checks and revocation, invalid membership, operation replay, parallel writes, invalid cycle and blocked completion. |
| Integration.Tests with `--filter 'FullyQualifiedName~Tests.Sessions.\|FullyQualifiedName~Tests.Files.\|FullyQualifiedName~Tests.Health.'` | 101/101 in the second run. TRX breakdown 18 sessions, 72 files, 11 health. |
| `python3 .github/scripts/check-product.py --results` | Found 64, 4, 2 passing results in the three required TRX reports. Generate using `--results-directory "$PWD/TestResults" --logger "trx;LogFileName=$project.trx"` and the exact project names above. Use a separate file for operations. |
| `npm ci --prefix clients/APP --no-audit --no-fund`, `npm run build --prefix clients/APP`, `npm run lint --prefix clients/APP` | admin and dashboard built. 0 lint errors. 8 admin and 12 dashboard warnings in existing modules. |
| Dashboard Chromium command above | 3/3 intercepted tests. Verified Muscat date boundary, two directions, two themes, 390 × 844 layout, weighted 1/10, empty state, keyboard focus across projects and denied export on scope loss. Reviewed both phone screenshots. Realtime negotiation warnings in intercepted shell. |
| `node scripts/live-projects.mjs` using [live setup](en/testing.md) | 1/1 expanded scenario on a fresh database, no API mocks. Login, milestone +3 days, observation, blocked completion control, saved status after reload, authorized JSON download, focus, two notes, 2/2 and at-risk on Arabic reload. Local live and ready probes returned 200. |
| `npm audit --json` at root and with `--prefix clients/admin` and `--prefix clients/dashboard` | Each returned 0 vulnerabilities. |
| `dotnet list src/GhaylProjects.slnx package --vulnerable --include-transitive --no-restore` | 65 projects reported no known vulnerable packages from nuget.org. This does not assess OS images. |
| `npm ci --ignore-scripts --no-audit --no-fund`, `node scripts/build-docs.mjs`, `git diff --exit-code -- site` | 18 articles, 2 search catalogs, 22 HTML pages. A local href/src traversal resolved all 488 local references. Rebuild clean. |

### Database rehearsal and performance

Generated `20261213112430_ScopedPortfolios` separately with `dotnet tool restore` then `dotnet ef migrations add ScopedPortfolios --project src/Host/GhaylProjects.Migrations.PostgreSQL --startup-project src/Host/GhaylProjects.Api --context ProjectsDbContext --configuration Release --no-build --output-dir Projects`. Do not regenerate it. Reviewed the SQL, normalized the generated class name and guarded downgrade against audit or scope loss. With the same projects and context, `dotnet ef migrations has-pending-model-changes` found none and `dotnet ef migrations script --idempotent` emitted both tables. The pinned EF tool 11.0.0 reports runtime 11.0.1.

Executed `dotnet src/Host/GhaylProjects.DbMigrator/bin/Release/net11.0/GhaylProjects.DbMigrator.dll apply --seed` on the initial schema. Inserted a synthetic shared row at revision 7, captured a dump, upgraded with `apply` twice and checked revision 7 and zero unit UUID. Repeated `apply --seed` and `seed-demo` on an empty database for the expanded live scenario.

On the first database, used `pg_dump -U postgres -Fc projects`, `docker restart projects-review`, `createdb -U postgres recovered` and `pg_restore -U postgres --exit-on-error -d recovered` inside the disposable container. Compared ordered tenant, unit, revision, item counts and JSONB payload checksums plus ordered audit checksums before restart, after restart and after restore. All matched (3 portfolios with 0, 2 and 1,500 items, 9 audit entries). The pre-upgrade dump restored separately at revision 7. File-store recovery remains open.

At `31ac8bc`, loaded a synthetic 1,500-task JSONB fixture into the empty Globex portfolio. After warm-up, timed 30 sequential authenticated GET requests to `/api/v1/projects/workspace` using Python urllib, monotonic time and JSON decode. Median 143.4 ms, nearest-rank p95 384.1 ms, max 460.9 ms. POST `/update` for task 1,501 returned 422. This sample used local Development settings under concurrent build activity. It does not establish a production SLO.

### Failures, corrections and open gates

Corrected the non-generic tenant accessor fixture, CA1307, CA1068, snapshot and migration analyzer errors, MSG0007 and the direct HttpContext dependency flagged by architecture tests. Serialized overlapping builds after MSB3026. Fixed shell mocks that intercepted Vite modules and omitted profile data. Canceled dashboard requests had disposed the tenant lookup scope early. The session fix and regression test passed, with no recurrence of disposed-context or connection protocol errors on the second live run.

A fresh single-branch clone at `bd9183c` ran `LocalResources__Lifetime=Session LocalResources__Prefix=projects-check bash run-local.sh`. Both npm installers finished. Aspire reported partial developer certificate trust and FailedToStart for PostgreSQL, Valkey and RustFS during Docker builds. Alpine 3.24 index downloads returned TLS errors. Reproduced independently with `docker build --target valkey-alpine deploy/docker/maintenance` (exit 99), including a temporary host CA mount. No TLS or package checks disabled. Windows was unavailable. No successful hosted run is claimed. The coordinator reported runner billing limits for [Prepare](https://github.com/GhaylStack/ghayl-projects/actions/runs/49101490383) and [CI](https://github.com/GhaylStack/ghayl-projects/actions/runs/49101490363) on the base. Current CI only targets PRs to main and pushes to main or build/initial-foundation. See [resume](../PROGRESS.md).

## Release follow-up · 2026-12-13

Application revision [152da0e](https://github.com/GhaylStack/ghayl-projects/commit/152da0ebeb98c75fcdd7a9a6dff2f2b630b79685) on Windows. Both Python checks now read metadata and documentation explicitly as UTF-8. Ran python scripts/validate-repository.py and python .github/scripts/check-product.py without an encoding override. Both passed. git diff --check passed.

The SQLite and HTTP regression cases were added but were not run as part of these source checks.

Run Projects.Tests and ProjectsWorkspaceHttpTests. Confirm two identical operations return the same committed initiative, changed input returns 409 and a later replay returns the current revision.

تقرأ إعادة المحاولة المتزامنة النسخة المحفوظة من المحفظة. يلزم تأكيد التزامن ومنع تكرار السجلات على قاعدة حية.


## Windows laptop verification · a59fc3b

Existing Windows 11 Pro, SDK 11.0.101, Docker Linux 29.10.1, PostgreSQL 18.7, RustFS 1.0.7, Node 26.13.1, Playwright 1.65.2. Tested source **a59fc3b**. Launcher preflight passed.

- Source and test selection passed with Python 3.13.16 using the default Windows encoding environment. Release solution build passed with -warnaserror. Projects.Tests 4/4, Architecture.Tests 64/64, HTTP filter FullyQualifiedName~ProjectsWorkspaceHttpTests 3/3. Separate session, file, health and organization HTTP filter 106/106. Counts are passed/total.
- Both web clients built. npm audit reported zero known vulnerabilities per client. The transitive NuGet scan returned no vulnerable packages across 65 projects.
- Chromium, one worker, tests/projects/workspace.spec.ts with mocked routes, 3 passed. The original long Windows PATH prevented command resolution. Retried with a process-local PATH and an isolated Vite port. Mocked SignalR warnings do not establish a live connection.
- Separate disposable services used random loopback ports. DbMigrator apply passed twice. pg_dump and pg_restore into another database on the same instance produced identical sorted schema/table inventories (61 tables). This checks the inventory only.
- A separate seeded run reached /health/ready HTTP 200. Chromium signed in with two independent Acme tenant administrator sessions at 360 px Arabic RTL and 1440 px English LTR, read the authenticated profile and opened /projects without horizontal overflow. On a separate empty PostgreSQL fixture, EF generated the reverse SQL and psql executed it with ON_ERROR_STOP. DbMigrator then restored the original schema, table, column name, type and nullability inventory. Result: reversed 20261213112430_ScopedPortfolios to 20261213000100_InitialProjects reapplied 653 columns. No operational data was downgraded. The product live script passed with endpoints mapped to the isolated stack.

Reproduce from the solution root using the project and filters in product.json. Use dotnet build src/GhaylProjects.slnx -c Release -warnaserror -m:2, dotnet test for each project with -c Release --no-build and the indicated filters, npm run build per client and the Chromium product spec with --workers=1. The live probe ran the Release API and Vite directly with test-only PostgreSQL, Valkey, RustFS and Mailpit. No stock Aspire startup, clean OS install, production data rollback, off-host object recovery or final CI pass is inferred.
