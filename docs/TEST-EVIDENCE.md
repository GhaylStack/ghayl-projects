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
## Release acceptance · Windows · 13 December 2026

The tested application at [58e04aa](https://github.com/GhaylStack/ghayl-projects/commit/58e04aa21306d316b51a915b4c101569eb413737) includes the tenant permission cache changes, mandatory operation IDs, active task link protection and stale export cancellation. No migration changes. Clients that omit an operation UUID now receive 422. The [criterion register](ACCEPTANCE.md) separates this evidence from deployment gates.

### Automated checks

Windows 11 on the existing host, .NET SDK 11.0.101, Node 26.13.1 and Python 3.13.16. The two Python checks above passed. With DOTNET_PROCESSOR_COUNT=2, ran the Release solution build with -warnaserror -m:2 and observed zero warnings and zero errors. Used dotnet test per project with -c Release --no-build -m:2 and separate TRX files. Projects.Tests passed 4/4, Architecture.Tests 64/64. The HTTP filter was FullyQualifiedName~ProjectsWorkspaceHttpTests|FullyQualifiedName~TenantHeaderOverrideTests|FullyQualifiedName~PermissionCacheInvalidationTests.

The long Windows PATH prevented npm from locating tsc. With a process-local PATH, ran node node_modules/typescript/bin/tsc -b and node node_modules/vite/bin/vite.js build from clients/dashboard. Both passed. The existing Playwright config with local Vite on port 16723 and one Chromium worker passed 3/3 intercepted cases in tests/projects/workspace.spec.ts. The new checks hold the access response until a search changes, replace contents at the same revision, and deny a final request. Each produces zero downloads. Mocked shell SignalR warnings remain outside the scope of these assertions.

Integration.Tests passed 16/16 with no skips. The TRX recorded three Projects, eight tenant-header and five permission-cache cases. A viewer could not complete work, an out-of-unit lead could neither read nor replay it, and unit inheritance stopped at the ended membership. A foreign project, inactive member, and missing or empty operation IDs were rejected. Identical concurrent creates returned one initiative. Distinct edits at the same revision produced one success and one conflict. A later matching retry returned the latest snapshot.

### Live browser and scoped reporting

Used the Release API with fresh PostgreSQL 18.7, Valkey, RustFS and Mailpit containers, an isolated Vite dashboard and one Chromium worker. Ran DbMigrator apply --seed and seed-demo. Readiness returned 200. Both Arabic and English authenticated smoke checks passed. Ran [the original clinic journey](../scripts/live-projects.mjs) with endpoints mapped to the disposable loopback stack and [the unit journey](../scripts/live-projects-access.mjs) with PROJECTS_DISPOSABLE=yes, PROJECTS_ORIGIN and PROJECTS_API set to those endpoints. Supply Seed__DemoPassword only in the local process. Use a fresh Acme demo database because these scripts create records and grant a role to a demo account.

- The clinic journey verified a milestone variance of three days by keyboard in both views. The saved filter and JSON download contained only Approval. The predecessor received focus and two risk notes survived completion.
- In separate administrator and contributor contexts, a bilingual initiative, an active member reference, three projects and ten tasks survived reload. The server rejected a reversed date range, a self-link, a three-task cross-project cycle, early completion and assigning a new unfinished blocker to an active task. A fresh GET matched the last accepted state. Two different writers raced and exactly one received 409. Concurrent identical health submissions appended one note. A subsequent retry returned current state.
- At 21:00 UTC on December 12, 2026 in the contributor browser, the December 12 survey was overdue in Muscat while the December 13 permit was blocked without being overdue. Keyboard activation focused the other project's survey and showed the responsible surveyor.
- Revoking Update denied a completion in the existing session. After reopening the saved blocked filter, the two authorized tasks, snapshot time and revision matched the export. Ending membership cleared restricted details at the next export check, blocked direct reads and writes and emitted no download. Rejoining restored access. Revoking View then produced the same denial. The authorized lead still could not complete blocked work.
- Weighted progress showed 1/10 with an empty project, and unreported health was visible. At 10/10, both attributed reports and At risk remained, delayed and blocked flags were absent in the selected project, and the observation stayed at 24 minutes. A later incompatible unit was rejected. English LTR and Arabic RTL each passed in light at 1440 px and dark at 390 px with no horizontal document overflow. These are automated layout checks, not a manual screen-reader assessment.

### Capacity and database recovery

Populated the shared workspace with 1,498 synthetic WorkItem entries via PostgreSQL generate_series and jsonb_set on the disposable database. This brought the two live tasks to 1,500. The fixture was inserted in bulk and did not create 1,498 API writes or audit rows. A separate restricted portfolio held ten tasks. In each phase an authenticated browser read the snapshot, opened the dashboard and counted all 1,500 articles, verified the final title, and attempted to create task 1,501. Both attempts returned 422. A valid operation at the unchanged revision then succeeded and the next GET matched the returned state.

| Phase | GET through browser API client | Navigation to 1,500 articles | Existing task write | Shared revision |
| --- | --- | --- | --- | --- |
| Before dump | 1,691 ms | 4,753 ms | Start last task in 1,045 ms | 12 |
| Restored database | 1,537 ms | 3,302 ms | Complete last task in 985 ms | 13 |

These are single elapsed samples including browser automation and serialization. They do not establish a production percentile. The contributor still received 403 on the restricted portfolio in each phase. The administrator read ten completed tasks, two reports and the unchanged measurement there.

Stopped the API, dumped the seeded database with pg_dump -Fc, created a separate database on the same PostgreSQL instance and ran pg_restore --exit-on-error. Before restarting the API, the source and destination each had two workspaces, 1,510 tasks, summed revision 42 and 42 changes including 18 previous records and 42 results. Ordered full-row text digests matched using PostgreSQL md5 over string_agg ordered by tenant, unit and additionally revision for audit rows. Workspace digest 35f89897ba69f5c60a16bf7b5d5398a3 and audit digest 29ba084a30683cdce89e21eae2d0af20. Restarted with Database=restored and checked readiness again. The last task remained active. Its subsequent completion raised summed revisions and audit count to 43 with 19 previous records and 43 results. Source counts and digests remained unchanged.

Logs contained permission denials and duplicate-key exceptions during the rejected and concurrent requests. A tenant claim lookup also recorded a canceled operation. The asserted journeys passed. No claim is made about every background theme request or clean logs. This database-only rehearsal does not cover off-host object storage, production credentials or full Aspire installation.

نجحت اختبارات المشاريع والمعمارية وواجهات الصلاحيات، وتجربة حسابين مع تغيير المنح وإنهاء العضوية. طابقت الاستعادة على الخادم نفسه بيانات ١٥١٠ مهام في محفظتين وسجل التغييرات. أُضيفت ١٤٩٨ مهمة مباشرة لأغراض القياس. رفض التطبيق تجاوز الحد ونجح إتمام المهمة الأخيرة بعد الاستعادة. لا يشمل ذلك اعتماد النشر أو استعادة تخزين الملفات خارج الجهاز.

## Queued authorization and theme regressions

The integrated revision [6ed4803](https://github.com/GhaylStack/ghayl-projects/commit/6ed4803e4d3ee674d3cc9d429fd1a73a6fcc1547) includes the shared tenant theme change ae8687d. Unit edits acquire the shared side of the Organizations tenant advisory lock (4104) before reading unit scope, and hold it through commit. A losing writer rolls back and reacquires the lock before rechecking authorization and replaying the winning response. Assigning a member requires active unit membership and an active tenant user profile. This check applies at assignment. It does not retroactively remove historical assignments or serialize independent Identity changes with Organizations edits. Shared tenant portfolios do not use organization membership or the advisory lock. No migration or change to permission grants.

The [HTTP regression](../src/Tests/Integration.Tests/Tests/Projects/ProjectsWorkspaceHttpTests.cs) first accepts a lead's edit. A test transaction holds the exclusive tenant lock until pg_locks shows an HTTP grant revocation waiting, followed by the next edit waiting on that same lock. Releasing the lock must let the revocation win. The edit, direct read and replay must return 403. One initiative, one audit row and revision 1 must remain. A second test deactivates an assigned account through the Identity API while retaining its membership. A new assignment must return 422 without adding a project or changing the revision.

The first build caught CA2025 in the new queued test. The helper now awaits the HTTP operations within the caller's client lifetime. The subsequent Release build passed with zero warnings and errors using DOTNET_PROCESSOR_COUNT=2 and dotnet build src/GhaylProjects.slnx -c Release --no-restore -warnaserror -m:2. The unchanged unit and architecture commands passed 4/4 and 64/64. Integration.Tests passed **31/31** with zero skips. The selection appended |FullyQualifiedName~TenantThemeCacheTests|FullyQualifiedName~TenantThemeTests to the preceding HTTP filter. The TRX contained five Projects cases including the two cases above, eight tenant-header, five permission-cache, twelve theme and one deferred theme-cache case. The concurrent duplicate and competing editor tests still passed with the scoped transaction.

Repeated the authenticated Arabic and English smoke checks and both live browser journeys on a new disposable stack. Each product page had a Playwright response listener attached before navigation. The clinic run saw 488 responses including 15 paths containing theme. The two-account review saw 1,440 responses including 43 theme paths. **Zero HTTP 5xx responses** in either journey. Navigation cancellation traces remained, including four tenant resolution exceptions with OperationCanceledException as the cause. These counts describe received responses and do not treat canceled requests as successes. The two-account review again passed scoped membership, live grant changes, rejected edits, duplicate health replay, cross-project dependencies, export and bilingual layouts. Earlier capacity, restore, web build and intercepted browser results remain attributed to 58e04aa.

اجتازت النسخة 6ed4803 اختبارات سحب المنحة قبل الحفظ ورفض إسناد عمل جديد إلى مستخدم معطّل، ونجحت اختبارات HTTP الإحدى والثلاثون. لم تظهر استجابات 5xx في مساري المتصفح، وسُجّلت عمليات ملغاة عند التنقل.

## Populated recovery rehearsal Â· da717dc

Used isolated Windows Release binaries, PostgreSQL 18.7, Valkey and RustFS with synthetic data. Signed in, finalized a private file, checked its downloaded SHA-256 and denied metadata and download to another tenant. Stopped the writer, captured the database with pg_dump -Fc and read the object inventory. Restored the dump to a populated rehearsal copy before executing reverse SQL only on that copy. The reverse migration was refused by PostgreSQL.

Used pg_restore --exit-on-error with a fresh empty target and a separate object store. Compared deterministic row SHA-256 values for all 73 application and infrastructure tables, 968 rows including 209 audit entries. Manifest SHA-256 was 3437b7fc0ea259c19af29f4126cf6f370b477cdf2eb5ab2dca7139ba0ca5b575. All 1 object digests matched. Reapplied migrations and restarted with fresh Valkey. Owner read and digest passed again, both cross-tenant access attempts were denied. Stopping the restored database yielded 503 on readiness and 200 on liveness. The source snapshot was unchanged.

For rollback, suspend writes and jobs. Preserve the failed state and reconcile subsequent writes before reopening. Restore the matching binaries, databases and object versions to a fresh environment and compare row digests, audit history and permission checks. Do not run destructive reverse SQL on operational data. An independent recovery host is still required.

## Button contrast and focus at 1e96d29

The default button inherited bright preset fills and a translucent focus ring. The shared component now limits background lightness and chroma while retaining the hue, uses white text and offsets the solid foreground outline by 3 px. This includes the admin signal alias.

Both clients built with npm run build. Both lint processes exited 0. The existing Fast Refresh warnings remain (dashboard 12, admin 8). With production CSS and classes read from the actual Button component, a Chromium keyboard fixture used Tab and checked focus-visible with a solid 3 px outline and 3 px gap on a card. Covered 6 dashboard accents in both themes and 7 admin accents in both themes for the default and signal variants. All 40 states passed. Minimum computed text contrast 5.78 to 1, modeled at 1.05 hover brightness 5.35 to 1 and focus outline against card 15.67 to 1. This focused fixture complements connected browser evidence. It does not certify every screen, custom palette or assistive technology.

The earlier populated reverse SQL returned a nonzero result. ScopedPortfolios.Down explicitly raises when scoped data would be lost. The recovery process reported that refusal separately from the successful fresh-target restoration. Use the paired recovery path.

## Expanded review · 2026-12-13

[Closure protocol and results](CLOSURE.md) cover the [fourteen selected criteria](ACCEPTANCE.md) on 17b14d382b802d12521312a865ac3bb72d578f83. The application revision supersedes earlier local counts. The packaging commit adds documentation only. See the private coordinator manifest for archive hashes and CI on that head.

- [Focused .NET counts](projects-verified.json) and [paired recovery](projects-recovery.json). On the same Windows laptop, PostgreSQL and RustFS restore matched 73 tables, 982 rows, 230 audit entries and one private object. Read and hash passed with the owner and access was denied across tenants before and after. Reapplying migrations and restarting passed. Stopping the disposable restored database returned 503 for readiness and 200 for liveness. A reverse migration on populated data was rejected. The matched previous-version restore and new write were tested separately.
- One Chromium worker, no retries, five passing route-intercepted cases. Separately the connected scripts ran against actual services. Built CSS keyboard focus and contrast fixtures passed 12 dashboard and 28 admin states. Human review remains open.
- Both npm audits reported zero vulnerabilities and the NuGet transitive query reported no advisories across 65 projects. Trivy scanned a Git archive offline for secrets and vulnerabilities with zero findings in the reported results. A slow mounted working-tree scan was stopped and excluded. Reviewed license metadata for 113 dashboard, 117 admin and 188 server package identifiers. Retain original notices and licenses, including Tajawal and Finbuckle. These checks do not approve distribution or replace image review.
- The previous Windows ZIP used for upgrade had SHA-256 24e7c68e521ef0d8f698dd985383b5d72570610f4e551a296a2f32ecaa6e3242. Its initial browser login timed out until the disposable API allowed the exact loopback origin. The later connected harness used a separate Vite port after an initial startup failure. All reported results are from completed runs.

## Runtime review · 9a46d32

Application sources and both client source trees are unchanged from 17b14d3. Only the container definitions and operating notes changed before the evidence commit. The initial local ten-service Compose run returned API readiness and both expected client configurations. It used the original image set. See the coordinator record for the separate final-image run.

Both nginx 1.30.8 clients reported six medium findings each. Their 1.30.9 digest-pinned replacements reported zero. The chiseled migration image reported one high and 43 medium results, including CVE-2026-136270. The alternative non-root Azure Linux distroless migrator passed its entrypoint check and reported zero findings. The initial API scan identified seven Go library results with available fixes in the unused base image supervisor. The new runtime excludes that binary and launches dotnet directly. Residual system package findings require distribution review. Do not infer a clean image from a successful build.

All 188 NuGet identifiers matched the included license inventory by package and version. Production lockfile entries matched the npm inventory by client, path and version for 113 dashboard and 117 admin entries. Distribution approval must account for the selected Hangfire licensing terms, redistribution notices and the actual container layers. The repository runner inventory returned zero self-hosted runners. The required workflow uses hosted Ubuntu jobs.

## Separate database identities

13 December 2026. Windows 11, Release application 263e16f, dashboard 4194258 and deployment policy 5317633. No approved production release. The previous 17b14d3 figures describe a different build.

- Solution Release build with warnings treated as errors succeeded with zero warnings. [Counts](projects-verified.json) show 10 unit, 64 architecture and 35 filtered integration passes, including seven Projects HTTP cases. The [dashboard checks](ENVIRONMENT-ACCEPTANCE.md) cover 25 Chromium cases and eight axe scans. The 35 handbook files reproduced from Git after normalizing line endings. The [offline search verifier](../scripts/verify-projects-handbook.mjs) located all 12 Arabic and English queries.
- Both connected scripts passed with a restricted identity. The API could not create tables in projects. Tested planning, replay, memberships, role changes, two languages and both themes. [Compose evidence](CLOSURE.md#database-identity-acceptance--13-december-2026) includes actual background processing. The first harness invocation reached PostgreSQL before it was ready. The completed run waited for readiness before role setup.
- For upgrade, verified the prior Windows ZIP at 7924d6b against SHA-256 b8da0aedb6ae97d56258b88d1274ae677f04ca7020b332e870922356bdd622d4. After a Vite start failure the isolated rerun created a bilingual initiative at revision 1, froze writes and took a dump. Adopted the legacy schema, applied twice, verified grants and replayed the original command. The new calendar advanced to revision 2. Restored the previous dump separately, restarted the old binary and wrote a new project at revision 2.
- Reran the [load protocol](CLOSURE.md#load-protocol-registered-before-measurement) with the restricted runtime. Four sessions and 100 valid reads per phase. Before restore p50/p95/max 418/548/725 ms in 11,057 ms. Navigation 2,013 ms, write 285 ms. After restore 538/660/779 ms in 13,686 ms. Navigation 1,573 ms, write 312 ms. Checksums matched before the new edit. The restored database advanced from 49 to 50 changes. The original stayed unchanged. No unexpected read failures. The developer log included request cancellation during browser teardown. This test used the same physical host.
- [Image review](DISTRIBUTION-REVIEW.md) and [off-host procedure](OFFHOST-RECOVERY.md) track separate release gates. The submitted head, final digests, extracted package probes and CI run belong to the external per-head manifest to avoid embedding an archive digest in itself.

### Paired restore under the migration role

On the same Windows host the [restricted restore](projects-split-recovery.json) matched 73 tables, 985 rows, 233 audit entries, 17 project changes and a private object. A full restore initially stopped because projects_migrator cannot change the bootstrap-owned pg_trgm extension comment. The transaction rolled back. Keeping the three preinstalled extension comments and replaying the remaining archive entries under the migration owner succeeded. The application role could not create tables. The original and restored file bytes matched. Owner reads passed, cross-tenant access was denied, restart and repeated migration succeeded. A database outage returned readiness 503 and liveness 200. The separate PostgreSQL 18.7 test for [list generation](../scripts/projects-restore-list.py) retained the application table comment and row, excluded exactly three extension comments and rejected an unknown extension. Follow [the procedure](OFFHOST-RECOVERY.md) before repeating this on an independent host.

## Joint workload scenarios and Gantt chart · 2026-12-14

Backend source [8fecb40](../src/Modules/Projects/Modules.Projects/Features/v1/Capacity.cs) extends the existing versioned scenario command with an optional moves array. Each distinct open task keeps its own estimate. The simulation substitutes all selected dates and calendars together, tracks the union of original and proposed working dates including vacated dates, and keeps the original workload for comparison. The single-task command and existing saved scenarios remain readable. Storage uses the current workspace and audit transaction. No migration or grant changes.

- The Release Projects.Tests assembly passed 11/11 during the build. [PlanningTests](../src/Tests/Projects.Tests/PlanningTests.cs) covers a cross-calendar move with unchanged neighboring work, fractional hours, vacated dates, immutable live dates, duplicate and invalid moves, a completed task, and JSON restoration. This assembly was built from the working tree immediately before committing 8fecb40.
- TypeScript build, Vite production build and scoped ESLint passed for the dashboard after removing a noninteractive tab stop. The [workspace browser cases](../clients/dashboard/tests/projects/workspace.spec.ts) and existing accessibility suite passed **11/11** with one Chromium worker on port 19310. The two new intercepted tests use a 390 px viewport, Arabic and English, a leap-year interval from February 28 through March 1, keyboard selection of a milestone, separate date and prerequisite saves, and two proposed moves in one request followed by readback. The mock shell emitted SignalR negotiation warnings. These checks do not establish a live browser session or a manual screen-reader result.
- Ran node scripts/build-docs.mjs to rebuild both handbooks and search. See [the workflow](en/product.md) and [الشرح العربي](ar/product.md). Existing load and recovery results refer only to their original revisions. The combined Docker run and locally published host metadata require separate verification.

### Local extension verification · 2026-12-14

Source [8fecb402b4](https://github.com/GhaylStack/ghayl-projects/commit/8fecb402b4a47bc18388b3423c26b76c5eace236). Architecture.Tests 64/64, Integration.Tests 7/7, Projects.Tests 11/11. Windows Release, isolated PostgreSQL and RustFS, no skipped cases. [Case names, finish times and SHA-256 of the local TRX logs](extension-tests.json). Local evidence does not certify CI, an off-host recovery or a clean machine. The HTTP suite persisted two simultaneous resource moves, checked the third scenario version, rejected a duplicate task and rechecked grants on replay. Both published hosts identify the backend source commit. The dashboard browser results above used intercepted responses.
