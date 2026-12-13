# Ghayl Projects · مصفوفة ميزات غيل للمشاريع

**Release decision · In development.** A delivery lead should be able to open a blocked task and identify the predecessor and responsible person. A portfolio lead should see why a fully completed work list can coexist with a permit risk.

**قرار النطاق** يُحسب الإنجاز من أعداد المهام، ويظل تقدير صحة المشروع مستقلًا عنه. لا تمنح تسمية المسؤول صلاحية الاطلاع. يتطلب الإطلاق اجتياز جميع بنود P0 وP1، بما فيها التبعيات العابرة للمشاريع وتقارير المخاطر.

## First-party observations · accessed 2026-12-13

| Product | Workflow and interaction | Setup, operation and integration |
| --- | --- | --- |
| [OpenProject Gantt](https://www.openproject.org/docs/user-guide/gantt-chart/) | Users link work packages on a timeline. Lines display predecessor and successor relationships. | Scheduling mode affects dates. The chart represents a subset of the relations in work package details. |
| [Asana portfolios](https://asana.com/features/goals-reporting/portfolios) | Leads scan project health and drill into details or share portfolio updates. | Group projects in a portfolio and use portfolio dashboards to present metrics including task status and budget. |
| [Jira Plans](https://support.atlassian.com/jira-software-cloud/docs/what-is-advanced-roadmaps) | Planners review dependencies beyond the plan and explore alternatives before committing changes. | Advanced planning uses Jira work items and team capacity. Changes can remain in the plan until explicitly saved to work items. |

**Ghayl decision.** A filterable list is the primary interface. Pair each timeline relationship with a keyboard-accessible text link. Keep manual health, calculated completion and measured outcomes distinct. Integrate identity and reporting through Ghayl contracts. The comparison is documentation research only. No vendor code or services are required. See the [earlier study](docs/research/competitors.md) for edition and license boundaries.

## Release matrix

Baseline `7474f3c` · [Workspace](src/Modules/Projects/Modules.Projects/Features/v1/Workspace.cs) · [Domain tests](src/Tests/Projects.Tests/WorkspaceTests.cs). Existing means source observed. Partial indicates additional work. Pending means release acceptance remains unverified.

| Feature | Problem | Priority / decision | Baseline and implementation | Acceptance | Test status |
| --- | --- | --- | --- | --- | --- |
| Scope and roles | Shared portfolio discloses restricted work | P0 adopt | Partial. Apply tenant, organization and unit checks to every command, total, lookup, report and linked project. Separate View, Update and Manage. | A viewer cannot complete work. A contributor cannot publish health. A lead outside the unit cannot retrieve its task IDs or totals. | Pending HTTP |
| Initiatives and owners | Unowned work cannot be escalated | P0 adopt | Partial. Keep initiative → project → task hierarchy. Extend owner labels with membership IDs and distinguish objective from title. | Reject orphan projects and invalid owners. Reload a bilingual initiative with two projects and resolve the correct accountable team. | Pending API + browser |
| Task dates and filters | Due-today work appears late | P0 adopt | Partial. Extend Done flag to open, active and done. Compare calendar dates in Asia/Muscat. Include owner and blocker links in filtered lists. | On 13 Dec 2026, survey due Dec 12 is overdue and approval due Dec 13 is blocked only. Completion clears both flags. | Pending date boundary |
| Dependencies | Cycles and premature completion | P0 adopt | Existing single prerequisite per task within a project. Validate every write on the server and preserve links on rejection. | Reject self-link, A→B→C→A and closing B before A. Completing A enables B. Check persisted state after rejection. | Pending live chain |
| Revision and retry | Concurrent planning loses changes | P0 adopt | Partial. Retain optimistic revision checks, add operation IDs and audit actor, before and after state. | Two writers race at one revision. One receives 409. Replay committed action without duplicating work or notes. | Pending PostgreSQL race |
| Completion and health | Task counts conceal a critical risk | P0 adopt | Partial. Aggregate done and total counts before division. Keep attributed, dated health notes. Add structured risk, next action, owner and review date. | 1/1 and 0/9 yield 10% combined. Empty work has no percentage. After 10/10, At risk persists with both prior reports. Missing health reads Unreported. | Pending reporting |
| Phases, milestones and timeline | A slipped date loses its baseline | P1 adopt | Planned. Store phases, baseline and current dates with dated milestones. Link timeline and accessible list. | Move a milestone three days. Baseline stays fixed and both views show the same variance. Reject reversed ranges. | Pending keyboard + browser |
| Cross-project blockers | A dependency is hidden in another plan | P1 adopt | Planned. Extend cycle detection across projects with access checks on both ends and safe handling after revocation. | Reject a cross-project cycle. Revoking access removes protected titles and owner details without enabling blocked completion. | Pending scope + graph |
| Saved filters and reports | Weekly updates require manual reconciliation | P1 adopt | Planned. Persist filter definitions per user and regenerate authorized exports with snapshot time. | Reopen a blocked-only view after changing permissions. Export and visible tasks match with no inaccessible data. | Pending export |
| Outcome measures | Delivery volume is confused with impact | P1 adopt | Planned. Capture unit, baseline, current observation, date and target separately from work items. | Completing every task leaves an unchanged outcome unchanged. Reject observations in incompatible units. | Pending domain |
| Capacity and nested portfolios | Forecasts lack calendars and estimates | P2 defer | Introduce explicit scenario versions when estimates are available. | Running a simulation leaves committed dates and hierarchy intact. | Deferred |

**Verification path.** Follow [candidate checks](docs/TEST-EVIDENCE.md) and repeat the clinic review in Arabic RTL and English LTR with live HTTP and PostgreSQL. Verify narrow screens, themes, keyboard relations and status text independent of color. Exercise 1,500 tasks and the next write, restart, restore and record count reconciliation, latency, exact SHA and nonzero test counts. Keep mocked browser results separate.

## Initial validation · 2026-12-13

Baseline commit 7474f3cba2cf6d945413820368b0607333bd8d16

GitHub blocked runner allocation due to account payment or spending limits. No tests ran. Review billing before retrying.

- [Prepare foundation](https://github.com/GhaylStack/ghayl-projects/actions/runs/49101490383) · attempt 1 · failure
- [Product CI](https://github.com/GhaylStack/ghayl-projects/actions/runs/49101490363) · attempt 1 · failure

تعذّر بدء المهام بسبب الفوترة. لم تُنفَّذ اختبارات التطبيق في هذه التشغيلات. راجع [معايير القبول](FEATURE-MATRIX.md) قبل اعتماد الإصدار.

[Independent Windows checks by commit](WINDOWS-VERIFICATION.md) · [Implementation review](https://github.com/GhaylStack/ghayl-projects/pull/2)
