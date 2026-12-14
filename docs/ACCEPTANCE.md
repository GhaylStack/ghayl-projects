# Projects acceptance · 13 December 2026

Scope follows the [review matrix](https://github.com/GhaylStack/ghayl-projects/blob/e81ca63470f164445c6a8586b43309f14b0634d9/FEATURE-MATRIX.md). Rows 01–10 follow the original selections. Rows 11–14 expand the P2 forecasting selection. [Latest integrated evidence](TEST-EVIDENCE.md#separate-database-identities) supplements each linked case. Product acceptance is separate from approval of a release, installation or deployment. Proved refers to the documented local cases on the stated source revision.

| ID | Priority | Criterion | Status | Remaining work | Owner | Tested SHA | Evidence path | Blocker |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PRJ-01 | P0 | Reject viewer completion, contributor health writes, outsiders and cross-tenant reads | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Results](TEST-EVIDENCE.md#automated-checks) and [HTTP](../src/Tests/Integration.Tests/Tests/Projects/ProjectsWorkspaceHttpTests.cs) | None |
| PRJ-02 | P0 | Reject orphans and invalid owners, reload bilingual initiative with multiple projects and active member | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Results](TEST-EVIDENCE.md#automated-checks) and [Live](../scripts/live-projects-access.mjs) | None |
| PRJ-03 | P0 | Distinguish yesterday and today in Muscat, show owner and blocker, clear flags on completion | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Results](TEST-EVIDENCE.md#automated-checks) and [Chromium](../clients/dashboard/tests/projects/workspace.spec.ts) | None |
| PRJ-04 | P0 | Reject self, cycles, premature completion and new unfinished blockers on active work without mutation | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Results](TEST-EVIDENCE.md#automated-checks) and [Live](../scripts/live-projects-access.mjs) | None |
| PRJ-05 | P0 | Require operation UUID, race edits, replay duplicates once, retain actor and audit history | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Results](TEST-EVIDENCE.md#automated-checks) and [HTTP](../src/Tests/Integration.Tests/Tests/Projects/ProjectsWorkspaceHttpTests.cs) | None |
| PRJ-06 | P0 | Show 1/10, no percentage for empty work, unreported health and two retained risk reports at 10/10 | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Results](TEST-EVIDENCE.md#automated-checks) and [Live](../scripts/live-projects-access.mjs) | None |
| PRJ-07 | P1 | Milestone shifts three days with unchanged baseline, equal list and timeline variance, invalid ranges rejected | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Results](TEST-EVIDENCE.md#automated-checks) and [Live](../scripts/live-projects.mjs) | None |
| PRJ-08 | P1 | Reject cross-project cycles and remove protected details on revoked access while retaining the blocker | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Results](TEST-EVIDENCE.md#automated-checks) and [Live](../scripts/live-projects-access.mjs) | None |
| PRJ-09 | P1 | Reopen saved blocked filter after grant changes, export current authorized selection with time, cancel stale downloads | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Results](TEST-EVIDENCE.md#automated-checks) and [Live](../scripts/live-projects-access.mjs) | None |
| PRJ-10 | P1 | Reject incompatible units and preserve observations after all work completes | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Results](TEST-EVIDENCE.md#automated-checks) and [Live](../scripts/live-projects-access.mjs) | None |
| PRJ-11 | P2 | Persist the weekly hours and days off, reject duplicates and a window without available days | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Calendar](CLOSURE.md#verification) | None |
| PRJ-12 | P2 | Allocate hundredths exactly, flag overload, release completed work, reject excessive resource-day rows | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Capacity](CLOSURE.md#verification) | None |
| PRJ-13 | P2 | Preserve two projected versions, compare overload and retain live dates and prior snapshots | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Scenarios](CLOSURE.md#verification) | None |
| PRJ-14 | P2 | Reject cycles, aggregate each descendant once and export only the authorized tree | proved | Repeat on production target | Projects | 263e16f server, 4194258 dashboard, 5317633 policy | [Portfolios](CLOSURE.md#verification) | None |

[Expanded review, evidence and release gates](CLOSURE.md)

## Authorization follow-up

[Queued authorization and theme checks](TEST-EVIDENCE.md#queued-authorization-and-theme-regressions) on 6ed4803 additionally cover PRJ-01, PRJ-02 and PRJ-05. A queued grant revocation prevented both the pending edit and later replay without an extra audit entry. An active membership with a disabled identity could not receive new work. Both live journeys passed again.

## Verification beyond individual features

The [capacity and recovery run](TEST-EVIDENCE.md#capacity-and-database-recovery) at 58e04aa rendered 1,500 tasks, rejected overflow, reconciled 42 changes and preserved permission denial across restore. The next write raised the audit count to 43. The 1,498 additional synthetic rows were populated via SQL. See [release checklist](../RELEASE-CHECKLIST.md) for independent gates.

لا تعني نتيجة قبول ميزات المنتج اعتماد الإصدار أو النشر. تشمل المراجعة صلاحيات العضوية وتغيير المنح أثناء الجلسة ومطابقة البيانات بعد الاستعادة.
