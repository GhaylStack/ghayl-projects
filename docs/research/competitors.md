# Ghayl Projects | غيل للمشاريع

## Dependency review · 14 December 2026

The [OpenProject Gantt guide](https://www.openproject.org/docs/user-guide/gantt-chart/) describes lines between predecessor and follower and scheduling rules for overlaps. Our review asks a different question before changing dates. Which unfinished prerequisite holds up the most work? The dashboard ranks shared roots and counts each waiting task once, including indirect dependencies. This list gives no estimate of the critical path or delivery delay. Documentation review only.

تشرح وثائق OpenProject روابط المتطلبات وقواعد معالجة التداخل الزمني. يرتّب غيل المتطلبات السابقة حسب عدد المهام المنتظرة مباشرةً أو عبر مهام أخرى. لا تقدّر القائمة مدة التأخير أو المسار الحرج. استندت المقارنة إلى الوثائق فقط.

Product discovery · 13 December 2026 · Proposed scope and release tests

## Decision

A portfolio lead needs to answer “Which initiative is slipping, what is blocking it, and who can act?” A delivery lead needs to answer the same question from the work list without preparing a second report. Start with one traceable path from initiative to project to work item. Keep reported health separate from calculated completion. A project can have nine finished tasks and one critical dependency that threatens delivery.

## Evidence and feature selection

| Product and primary sources | Documented behavior | Decision for Ghayl | License or edition boundary |
| --- | --- | --- | --- |
| [OpenProject Gantt](https://www.openproject.org/docs/user-guide/gantt-chart/) and [portfolio management](https://www.openproject.org/collaboration-software-features/project-portfolio-management/) | Users can filter work packages, schedule on a timeline, manage relations and inspect project lists. | Prioritize a filterable work list and dependency links. Add a timeline after relation and date rules are reliable. | The [repository](https://github.com/opf/openproject) specifies GPLv3. Targeted sharing of filtered project lists is an Enterprise add-on. |
| [Asana portfolios](https://asana.com/features/goals-reporting/portfolios) and [reporting](https://help.asana.com/s/article/portfolio-progress-and-reporting) | Nested portfolios group work and project status updates communicate progress. | Start with a single initiative level, named owners and dated health notes. Preserve previous notes so managers can see what changed. | Portfolio reporting is a commercial feature on specified tiers including Advanced. |
| [Jira Plans](https://support.atlassian.com/jira-software-cloud/docs/what-is-advanced-roadmaps) | Plans expose cross-team dependencies, capacity and alternative planning scenarios. | Show the actual blocker and its owner first. Defer capacity forecasts until working calendars and estimates exist. | The cited advanced planning features require Jira Cloud Premium or Enterprise. |

These are observations from vendor documentation. No comparative benchmark or hands-on performance test was conducted. Implement independently using original code, copy and layouts. Review any future component's license separately.

## Proposed releases

- **P0 — Weekly review.** An initiative has an objective and accountable owner. Each project belongs to one initiative. Each work item has a project, owner, due date and state of open, active or done. Link prerequisites within a project. Show blocked and overdue indicators, a filtered list, completion counts and an append-only health update with author, date, risk and next action. Enforce viewer, contributor and lead permissions on the server. Contributors edit work, leads manage structure and publish updates.
- **P1 — Planning.** Add milestones, a keyboard-accessible timeline paired with the work list, baseline dates, cross-project dependencies with visibility checks, saved filters and exports. Add measurable targets with units, baseline, current value, target and observation date. Task completion alone cannot establish strategic impact.
- **P2 — Forecasting.** Introduce resource calendars, workload scenarios and optional nested portfolios after validating demand and data quality. Keep simulations separate from committed schedules.

Arabic and English share stable IDs and stored values. Mirror navigation for RTL, isolate dates and mixed-script identifiers, and preserve user-entered text. Show status words alongside colors. Self-hosted deployments should run without a vendor account, cloud fonts or outbound telemetry. Store dates as calendar dates and use the workspace time zone for overdue checks. Keep each workspace's records and aggregates permission-scoped.

## First end-to-end slice and acceptance tests

Use a self-hosted test workspace set to Asia/Muscat. Freeze its local date at 13 December 2026.

1. A lead creates “تحسين الوصول” and project “Clinic access”. Add item A, “Survey”, due 12 December and item B, “Approve plan”, due 13 December with A as prerequisite. Assign different owners. After reload the project and initiative show 0/2 done, one overdue and one blocked. Selecting the blocked count opens B and links to A and its owner.
2. Reject A depending on B, A depending on itself and completing B while A is open. Verify rejected writes leave counts and relations unchanged. Complete A. B becomes available, overdue falls to zero and both summaries show 1/2. Complete B and verify 2/2. A project with no work displays “No work items” instead of a percentage. Aggregate item counts across projects before calculating a percentage.
3. Publish an at-risk update citing a pending permit, then a second update. Verify both remain attributable and ordered after restart. Completing tasks never overwrites the lead's assessment. A project with no update shows “Unreported”.
4. Switch to Arabic and back. Confirm the same records, legible dates, focus order and functioning filters. Verify a viewer cannot write via a direct request and a second workspace cannot read item IDs, names or totals. Repeat the review without outbound network access to confirm local operation.

## Implementation review · 13 December 2026

Rechecked the official OpenProject Gantt guide, Asana portfolio feature page and Atlassian Plans article linked above. The first supports a schedule with relations, the second shows portfolio updates and timeline views, and the third explicitly considers dependencies outside a plan and capacity. For this review build, use chronological keyboard links and a task list, independent risk reports and a workspace-bounded dependency graph. Resource simulation remains deferred. The Asana Help Center link rendered only a loading shell and supplied no evidence for this review.

راجعت صفحات OpenProject وAsana وJira الرسمية أعلاه. اعتمدنا روابط زمنية قابلة للتنقل بلوحة المفاتيح وتقارير حالة مستقلة وتبعيات ضمن المحفظة. تبقى محاكاة السعة مؤجلة. لم نستخدم صفحة مركز مساعدة Asana التي لم تعرض محتواها.

## Owner scope update · 2026-12-13

Calendars, daily workload, versioned simulations and nested portfolio totals are included in this review. One scenario can move several estimated tasks across working calendars without changing live dates. Groups share the workspace access boundary. See [limits and recovery](../CLOSURE.md).
