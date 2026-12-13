# Projects closure review

The [scope study](research/competitors.md) and [PR 1 matrix](https://github.com/GhaylStack/ghayl-projects/blob/e81ca63470f164445c6a8586b43309f14b0634d9/FEATURE-MATRIX.md) define the first ten rows in order. The owner included the deferred forecasting row in this review. Its four independently testable parts appear as PRJ-11 through PRJ-14. A relationship crosses project and grouping boundaries only within the same authorized workspace. A group is not a grant. Each task has at most one predecessor. The dated timeline has text links. No freeform Gantt editor, automatic rescheduling or multi-predecessor graph is implied.

## Load protocol registered before measurement

Use a disposable Release API with a two-processor .NET budget on this developer laptop. No concurrent solution or container build during the measured intervals. Create the bilingual clinic review and restricted portfolio, then extend the two completed tasks with 1,498 generated tasks in PostgreSQL. Assign 1.5 hours per generated task to one eight-hour calendar on Sunday 13 December 2026. The overload must total 2,247 h. The last write starts a task. Restore a backup into a separate database and complete the task, leaving 2,245.5 h. Verify all 1,500 records and ten restricted tasks, unchanged original database, one new change and one revision after restore. This bulk fixture does not represent 1,498 HTTP writes.

For each phase issue 25 serialized reads in each of four concurrent authenticated browser sessions. Validate every result, report nearest-rank p50 and p95, errors and elapsed time. Proposed local regression limits are zero unexpected errors, read p95 at most 3,000 ms, 1,500-article navigation within 6,000 ms and the next write within 2,000 ms. These allow overhead compared with the previous single measurements of 1,691 / 4,753 / 1,045 ms. They are local review criteria pending owner approval of a production budget.

## Operating rules

Calendars use Sunday 0 through Saturday 6, 0.01 to 24 hours per workday and up to 366 unique dates off. A task with an estimate must reference an available calendar. Distribute hundredths of an hour evenly over up to 366 inclusive dates, assigning the remainder to earlier working days. A missing start uses the due date. Keep estimates at or below 10,000 hours. Reject schedules without working days. Active work consumes capacity. Completed tasks release it and retain their original estimate for portfolio totals.

Each simulation version moves one estimated task in a snapshot of the affected resource on the proposed interval. Use the next integer version for the same scenario title. Compare the stored daily rows with the committed workload. No live rescheduling occurs. Historical versions remain even after completion. Workspace limits include 100 calendars, 100 scenario versions, 100 nested groups, 25,000 distinct live resource-days and the pre-existing four-million-character JSON cap. More than one limit can apply to a change.

## Verification

Application revision 17b14d382b802d12521312a865ac3bb72d578f83 on Windows, PostgreSQL 18.7, Valkey, RustFS, Mailpit and Chromium. See [per-case criteria and results](ACCEPTANCE.md). Rows 01–10 follow the ten P0/P1 selections, rows 11–14 split the final P2 selection. All fourteen passed their local cases. No outstanding implementation gap in these cases. Independent environments and approvals remain below.

Code paths are relative to src/Modules/Projects/Modules.Projects/Features/v1. Tests are under src/Tests/Projects.Tests, src/Tests/Integration.Tests/Tests/Projects, clients/dashboard/tests/projects and scripts.

| IDs | Implementation | Verification files |
| --- | --- | --- |
| 01, 05 | WorkspaceService.cs, Workspace.cs | IsolationTests.cs, ProjectsWorkspaceHttpTests.cs, live-projects-access.mjs |
| 02–04, 06–10 | Workspace.cs, clients/dashboard/src/pages/projects/page.tsx | WorkspaceTests.cs, ProjectsWorkspaceHttpTests.cs, workspace.spec.ts, live-projects.mjs, live-projects-access.mjs |
| 11–13 | Capacity.cs, Workspace.cs and clients/dashboard/src/pages/projects/planning.tsx | PlanningTests.cs, ProjectsWorkspaceHttpTests.cs, workspace.spec.ts, live-projects.mjs |
| 14 | Portfolios.cs, WorkspaceService.cs and the same planning page | PlanningTests.cs, IsolationTests.cs, ProjectsWorkspaceHttpTests.cs, live-projects.mjs |

1. Release build with warnings as errors passed, 0 warnings. Projects 10/10, architecture 64/64, filtered integration 35/35 including 7 Projects HTTP tests, no skips. Both frontends built. Lint passed with 12 dashboard and 8 admin warnings. Five dashboard browser cases use intercepted responses.
2. Connected acceptance passed. On disposable fixtures run scripts/live-projects.mjs then scripts/live-projects-access.mjs with the documented local origins and disposable accounts. Verified saved changes, unit grant changes, denial, bilingual review, keyboard navigation, report history, planned versus committed workload, both scenario versions and two levels of aggregation. Planning export matched freshly authorized collections. Completion produced 2/2 and ten estimated hours at both levels with no open load.
3. Upgrade and rollback passed locally. The 3af283a Windows package created revision 1 with an Arabic objective. Applied the new migrator twice. Replayed the same operation UUID, confirmed unchanged revision and identity, then saved a calendar at revision 2. Restored the prior dump separately, ran the previous API and wrote a project at revision 2. This tests a write freeze with a matched backup. It does not replay arbitrary post-cutover changes.
4. Local load passed. With four sessions, 100/100 valid reads per phase. Before restore p50/p95/max 507/676/929 ms in 13,477 ms, navigation 1,737 ms, write 255 ms. After restore 729/984/1,420 ms in 19,071 ms, navigation 2,231 ms, write 335 ms. Both phases rejected task 1,501 and unauthorized unit reads. Row checksums matched before the restored write. Revisions across both workspaces advanced 49 to 50 on the copy alone. The workload changed as specified above.

## Safe upgrade and recovery

Follow [Compose account separation and legacy adoption](../deploy/docker/README.md#database-separation) or [native account setup](../src/Host/GhaylProjects.DbMigrator/README.md#native-postgresql-role-setup). Use the matching source ZIP and private Windows README. Verify BUNDLE.json digests and use separate, protected runtime and migration credentials. Configure the API origin in both client config.json files and allow the exact browser origins in CorsOptions and FrontendOptions. Keep demo mode disabled. Freeze writes and capture the database, private files, key material and current package together. Retain hashes independently. Restore to an isolated target and compare every table and object before starting jobs. Run the new DbMigrator apply twice and verify history. Planning is additive in workspace JSON. Existing commands omit absent planning fields when fingerprinted. Verify old replay, saved calendars, fresh authorization, private file denial, audit continuity and health before switching traffic. Never use an old writer against upgraded JSON. For rollback preserve the failed copy, restore the matched pre-upgrade set separately with the old package and verify hashes, permissions and a new write. Reconcile any later writes before resuming traffic. Do not force schema downgrade on populated portfolios.

## Release evidence still required

The private archive check is tracked by exact digest in the coordinator record. Six separate approvals require clean Windows installation, clean Linux installation, paired recovery on a different host, human accessibility review in both directions and themes, distribution security and licensing review, and successful required CI on the submitted head. Local containers and simulated checks cannot establish those results.
