# Projects · QA cycle 2 · 2026-12-13

[Draft PR 2](https://github.com/GhaylStack/ghayl-projects/pull/2) on `codex/projects-release` targeting `build/initial-foundation`.

- Starting head `d6dca2713aa1c00f38667f3211f268f80ce99970`. Read [previous progress](../PROGRESS.md) and the [PR 1 matrix](https://github.com/GhaylStack/ghayl-projects/blob/e81ca63470f164445c6a8586b43309f14b0634d9/FEATURE-MATRIX.md).
- Tested implementation and harness **`4f680112acbb5267ad6b93364d23d3b3b48eddfd`**. This evidence follows in a documentation-only commit.
- At the starting head an administrator ended a contributor's membership while leaving unit grants in place. The same contributor session still received HTTP 200 and the restricted workspace. The fixed application returned 403.

## Access and browser evidence

Projects now requires active membership **in the destination unit** as well as its scoped grant and tenant permission. This also applies to inherited grants. Review grant-only users before rollout. Explicit Organizations.AccessAll still bypasses unit scope. The shared tenant portfolio and other modules' grant rules are unchanged. Ending membership leaves grants in place, so revoke them separately to prevent future access on rejoining.

One live Chromium run used two distinct Acme demo identities, four independent active browser contexts and a preliminary contributor login for role setup. No network mocks. Four checks passed for the unit task, document direction, theme and absence of horizontal document overflow. The administrator used English LTR light and dark. The contributor used Arabic RTL dark at 390 × 844 and light at desktop width.

Three access transitions passed in existing sessions.

1. End membership with View and Update grants intact. Read, replay, completion and export returned 403. Assignment to the former member returned 422. The unit disappeared from the authorized list. Dark export produced no download and light completion failed. Both screens cleared the task and replaced the selection with a disabled option.
2. Rejoin with the existing grants. The contributor could open the unit and read revision 23 again.
3. Revoke View with active membership and Update intact. Light export returned 403 with no download. Completion returned 403 and the unit disappeared from the list. The administrator retained access to revision 23 with the task still incomplete.

The server checks subsequent requests. A previously rendered idle screen can retain data until a denial or unit refresh. There is no push notification or remote erasure of earlier downloads.

## Mixed workload

One local run on Linux with PostgreSQL 18.7 and Release API, alongside integration tests. Each of 20 rounds issued three concurrent reads and one write across four browser contexts, then a separate stale write with a fresh operation ID. All 60 reads saw the same task and either the preceding or committed revision. Twenty writes advanced revision 3 to 23. Ten health notes and Phase 19 persisted. All 20 stale writes returned the expected 409. No unexpected results.

| Request | Count | p50 ms | p95 ms | Maximum ms |
| --- | ---: | ---: | ---: | ---: |
| Read | 60 | 77.2 | 123.5 | 230.0 |
| Revise task | 10 | 107.4 | 243.0 | 243.0 |
| Record health | 10 | 80.6 | 130.4 | 130.4 |
| Stale write | 20 | 46.8 | 89.4 | 90.6 |
| All | 100 | 77.6 | 130.4 | 243.0 |

Nearest-rank percentiles of Node performance.now() elapsed time including Playwright, browser fetch and response processing. Setup and revocation requests excluded. A single small portfolio on loopback cannot establish production throughput or a latency guarantee.

## Reproduction

Use a disposable migrated Acme demo database with the [prior local setup](TEST-EVIDENCE.md), .NET SDK 11.0.101, Node 26.14.0 and Playwright 1.65.2 with Chromium. Supply the local database connection and seed credentials privately, including Seed__DemoPassword for the browser process. Each run creates a role, assignments, a unit, grants and portfolio data. Discard the demo database after testing.

```bash
dotnet build src/Tests/Integration.Tests/Integration.Tests.csproj -c Release --no-restore -warnaserror
dotnet test src/Tests/Integration.Tests/Integration.Tests.csproj -c Release --no-build \
  --filter 'FullyQualifiedName~ProjectsWorkspaceHttpTests|FullyQualifiedName~Tests.Organizations.' \
  --logger 'trx;LogFileName=Cycle2.trx' --results-directory "$PWD/TestResults"
npm run build --prefix clients/dashboard
npm run lint --prefix clients/dashboard
node scripts/build-docs.mjs

# Separate terminals from the repository root with local environment variables set
(cd src/Host/GhaylProjects.Api && DOTNET_ENVIRONMENT=Development OpenTelemetryOptions__Enabled=false \
  ASPNETCORE_URLS=http://127.0.0.1:5098 dotnet bin/Release/net11.0/GhaylProjects.Api.dll)
(cd clients/dashboard && VITE_API_BASE_URL=http://127.0.0.1:5098 npm run dev -- --port 5177)
curl -fsS http://127.0.0.1:5098/health/ready
node scripts/qa-cycle-2.mjs
```

Release build passed with zero warnings and errors. All 8 HTTP integration tests passed (3 Projects and 5 Organizations, 0 skipped). These included inherited grants with a revoked child membership and retained sibling, cross-tenant boundaries and parallel edits. Dashboard build passed. Lint reported 0 errors and 12 Fast Refresh warnings. Regenerated the bilingual handbook. API readiness returned 200.

## Remaining checks

Use the coordinator's independent verification and clean Windows run before release. The earlier Alpine HTTPS blocker for full Linux startup and the CI limitations in [previous progress](../PROGRESS.md) were outside this targeted cycle. Screen reader review and combined database and storage recovery remain open. No release decision is implied.

## خلاصة الدورة الثانية

أصلحنا استمرار الوصول إلى محفظة الوحدة بعد إنهاء العضوية مع بقاء المنحة. يشترط الوصول المقيّد الآن عضوية سارية في الوحدة المستهدفة، حتى عند وراثة المنحة. يبقى الوصول الشامل الصريح كما كان. تعيد العضوية الجديدة تفعيل الوصول إذا ظلت المنح سارية، لذا يجب سحبها أيضًا لمنع عودة الوصول.

نجحت اختبارات HTTP الثمانية، واختبرنا حسابين في أربع جلسات حية باللغتين والوضعين. اختفت بيانات المهمة عند رفض الطلب، وقد تبقى معروضة في تبويب خامل حتى الطلب التالي أو تحديث قائمة الوحدات. بلغ المئين الخامس والتسعون 130.4 مللي ثانية لمئة طلب محلي شملت عشرين تعارضًا متعمدًا. لا تكفي العينة لتقدير سعة الإنتاج. يتولى المنسق فحص Windows والتحقق المستقل وقرار الدمج.
