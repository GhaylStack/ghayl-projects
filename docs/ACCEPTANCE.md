# Projects acceptance · 13 December 2026

Scope follows the [review matrix](https://github.com/GhaylStack/ghayl-projects/blob/e81ca63470f164445c6a8586b43309f14b0634d9/FEATURE-MATRIX.md). The identifiers below follow its row order. Product acceptance is separate from approval of a release, installation or deployment. A dash in the SHA column means the current implementation has not been tested yet.

| ID | Priority | Criterion | Status | Remaining work | Owner | Tested SHA | Evidence path | Blocker |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PRJ-01 | P0 | Reject viewer completion, contributor health writes, outsiders and cross-tenant reads | implemented needing acceptance | Verify HTTP and active sessions | agent_projects | — | [HTTP](../src/Tests/Integration.Tests/Tests/Projects/ProjectsWorkspaceHttpTests.cs) | Local test slot |
| PRJ-02 | P0 | Reject orphans and invalid owners, reload bilingual initiative with multiple projects and active member | implemented needing acceptance | Verify membership and reload | agent_projects | — | [Live](../scripts/live-projects-access.mjs) | Local test slot |
| PRJ-03 | P0 | Distinguish yesterday and today in Muscat, show owner and blocker, clear flags on completion | implemented needing acceptance | Verify date boundary | agent_projects | — | [Chromium](../clients/dashboard/tests/projects/workspace.spec.ts) | Local test slot |
| PRJ-04 | P0 | Reject self, cycles, premature completion and new unfinished blockers on active work without mutation | implemented needing acceptance | Read rejected chain back over HTTP | agent_projects | — | [Live](../scripts/live-projects-access.mjs) | Local test slot |
| PRJ-05 | P0 | Require operation UUID, race edits, replay duplicates once, retain actor and audit history | implemented needing acceptance | Verify races and audit after restore | agent_projects | — | [HTTP](../src/Tests/Integration.Tests/Tests/Projects/ProjectsWorkspaceHttpTests.cs) | Local test slot |
| PRJ-06 | P0 | Show 1/10, no percentage for empty work, unreported health and two retained risk reports at 10/10 | implemented needing acceptance | Verify weighted report and history | agent_projects | — | [Live](../scripts/live-projects-access.mjs) | Local test slot |
| PRJ-07 | P1 | Milestone shifts three days with unchanged baseline, equal list and timeline variance, invalid ranges rejected | implemented needing acceptance | Verify keyboard and revision | agent_projects | — | [Live](../scripts/live-projects.mjs) | Local test slot |
| PRJ-08 | P1 | Reject cross-project cycles and remove protected details on revoked access while retaining the blocker | implemented needing acceptance | Verify both open sessions | agent_projects | — | [Live](../scripts/live-projects-access.mjs) | Local test slot |
| PRJ-09 | P1 | Reopen saved blocked filter after grant changes, export current authorized selection with time, cancel stale downloads | implemented needing acceptance | Verify denial, snapshot and selection changes | agent_projects | — | [Live](../scripts/live-projects-access.mjs) | Local test slot |
| PRJ-10 | P1 | Reject incompatible units and preserve observations after all work completes | implemented needing acceptance | Verify measurement readback | agent_projects | — | [Live](../scripts/live-projects-access.mjs) | Local test slot |

## Verification beyond individual features

Exercise 1,500 tasks, reject overflow, restart against a restored database, reconcile the workspace and audit history, verify current permissions and persist the next write. Record timings and counts in [test evidence](TEST-EVIDENCE.md). See [release checklist](../RELEASE-CHECKLIST.md) for independent gates.

لا تعني نتيجة قبول ميزات المنتج اعتماد الإصدار أو النشر. تشمل المراجعة صلاحيات العضوية وتغيير المنح أثناء الجلسة ومطابقة البيانات بعد الاستعادة.
