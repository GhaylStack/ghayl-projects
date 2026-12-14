# Ghayl Projects

Open **Ghayl Projects** at `/projects` in the organization dashboard. Check **Portfolio access** before entering data. Every Projects viewer in the tenant can see the shared portfolio. For restricted work select an authorized organization unit first. Switching portfolios resets the current form and task selection.

## Weekly review

1. In **Plan an initiative or project**, enter “Clinic access”, the objective “Reduce waiting time” and the responsible team. Add a project under that initiative. In a unit you can also paste an active member’s user UUID. Neither a label nor an assignment grants access.
2. Create “Survey” and “Approval”. Enter a phase, an optional start and a due date. Mark Approval as a milestone. Open **Edit task and prerequisite** on Approval and choose Survey. The link saves immediately. Tasks may have one prerequisite, including another project’s task in the same portfolio. A reverse link or a cycle is rejected.
3. Open **Blocked**, follow the predecessor button to Survey and check the owner. Start and finish Survey, then complete Approval. Blocked work cannot start or finish. Completion is final. A date becomes overdue after the day ends in Asia/Muscat. Reload after midnight.
4. Publish **At risk** with “Permit pending”, an owner, review date and next action. Each note retains its author and time. The newest assessment stays visible at 100% completion. Until the first report, health reads **No report yet**.
5. Open **Initiative report**. One complete task in one project and nine open tasks in another yield 1/10 (10%). Empty projects show no percentage. Select blocked or overdue counts to see the relevant tasks.

## Find the work holding up several projects

Open **Trace blockers across projects** with View access. It covers the selected workspace, including projects outside the current initiative. A task search or status filter does not change this list.

1. In a test portfolio, create “Permit” in one project. In another, make “Review” and “License” depend on Permit, then make “Publish” depend on Review.
2. Find Permit and expand **Waiting tasks (3)**. Two tasks depend directly on Permit and one depends on it through Review. Each appears once. The first unfinished prerequisites with the most waiting tasks appear first. Earlier due dates break ties.
3. Tab to a task and press Enter. The dashboard switches projects if needed, clears the current task filters and focuses its card. Save outstanding edits before navigating. The saved filter preference stays on the device.
4. After Permit is complete, Review and License can start. Publish still waits on Review. The report never changes dates or marks a task complete. If a chain is incomplete or circular, reload the workspace and inspect the links before acting.

## Plan and measure

Change a milestone’s due date by three days. The task and keyboard-accessible timeline retain the original date and show the variance. A start after the due date is invalid. Phases are task labels. The timeline orders tasks by due date without automatically rescheduling successors.

Record a dated observation under **Outcome measurements**. Give each indicator a unit, baseline, current value and target. Later observations for the same name require the same unit, baseline and target and a later date through today in Muscat. Completing tasks never changes these measurements.

Search by title, phase or owner. Save one status filter per user, tenant and portfolio on this device. Search text is temporary. Export rechecks access and revision before downloading JSON with the visible tasks, project notes, initiative measurements and snapshot time. If another change arrives, review the refreshed data and export again. Protect downloaded files as you would the source.

## Resource calendars and capacity

Use two new, open tasks for this exercise. Select the shared workspace or an authorized unit and expand **Resources, scenarios and portfolios**.

1. With Manage permission, create a resource calendar named “Clinic team”. Enter an owner and 8 hours per day. Select Sunday through Thursday and enter `2026-12-14` under **Days off**. Separate additional dates with commas. To change availability later, select the existing calendar to edit. An edit must leave at least one working day for every open task assigned to it.
2. With Update permission, select that calendar on both tasks and enter 5 **Estimated hours** each. Set both due dates to `2026-12-13` and leave the start dates blank. Under **Daily workload**, Sunday shows 10 hours against a capacity of 8. **Over capacity** warns of the extra 2 hours. Saving does not move tasks automatically.
3. For a task spanning several days, the estimate is divided over working days from start through due date. Earlier days get any extra hundredths of an hour. Without a start date only the due date counts. For example, a 5-hour task from 13 to 15 December uses 2.5 hours on Sunday and 2.5 on Tuesday because Monday is off.

Allow 0.01 to 24 hours per working day and up to 366 distinct dates off per calendar. Each estimate must be positive and at most 10,000 hours, with up to two decimal places. The interval can span at most 366 calendar days including both ends. Work without an estimate consumes no capacity. Completing a task releases its hours while its estimate remains in portfolio totals.

## Workload simulation

Under **What-if scenarios**, select the second open, estimated task. Enter “Clinic cover”, an owner and both proposed dates. Try the original Sunday first and choose **Save simulation**. Repeat with the same name and set both dates to Tuesday `2026-12-15`. Expand versions 1 and 2. The second snapshot shows 5 hours on Tuesday without overload. The live Sunday workload still reads 10 hours.

To test a joint move, choose **Add another task**. Pick each task once. Set the proposed dates for each and keep its existing resource or choose another calendar. For example, move both five-hour tasks to Tuesday. Saving records one version showing the vacated Sunday at zero hours and Tuesday at ten against eight. Other work sharing either day still counts. A duplicate, closed or unavailable task, or a range with no working day rejects the entire version.

The comparison covers the affected working dates on both the original and proposed calendars. Single-task simulations that keep the existing calendar show the proposed interval. It keeps the original and proposed dates and the source workspace revision. It does not change committed dates, prerequisites or the hierarchy. To adopt a proposal, edit the live task separately and check the daily workload again.

## Edit the schedule

Open **Gantt chart** after choosing a project. Search and status filters affect the bars. The horizontal axis runs left to right in either language. A task with no start occupies its due day. A diamond marks a milestone and lines connect visible prerequisites. Tab to a bar and press Enter to inspect its baseline, dates and status. Follow the predecessor link to open a task outside the current view.

With Update access, choose **Save dates** or **Save prerequisite** on an unfinished task. These are separate live edits. A changed date keeps the baseline. Successors retain their dates. A stale edit requires a reload. The text timeline remains available.

## Nested portfolios and permissions

Create “Muscat” with **No parent**, then “Seeb” with Muscat as its parent. Enter owners and use **Assign initiative** to place the initiative containing both tasks in Seeb. For a single project containing only these tasks, each level shows one project, 0/2 complete and 10 estimated hours. Do not add parent and child totals together. Use **Move portfolio** to change the parent. Moving a portfolio beneath itself or a descendant is rejected.

Each initiative belongs to at most one group. These groups organize work within the selected workspace. They grant no access or extra privacy. A task can depend on one task from another project or group in that workspace, never across units or tenants. Each workspace allows 100 calendars, 100 saved versions across all scenarios, 100 portfolio groups and 25,000 distinct resource and date pairs in the live workload.

## Export a report or the plan

- **Export filtered report (JSON)** saves `ghayl-projects.json` for the current selection, including visible tasks, project notes and initiative measurements.
- **Export entire plan (JSON)** saves `ghayl-planning.json` across the authorized workspace regardless of the task filter. It includes initiatives, projects, tasks assigned to resource calendars, calendars, workload, simulations, portfolios and totals. Unestimated tasks are absent from the task list even when they contribute to the totals.

Both downloads include the export time and revision. Review the scope before sharing. Access revocation cannot recall a downloaded file.

## API and access

All routes start at `/api/v1/projects`. Grant `Permissions.Projects.Workspace.View` to read. Use GET `/units` for active authorized units and GET `/workspace` for data and revision. Append `?unit=<uuid>` to portfolio requests for unit data. Omitting it always selects the shared tenant scope. For a restricted portfolio, grant the same permissions through Organizations and maintain active membership in the destination unit. An inherited grant still requires membership in that unit. The explicit Organizations AccessAll permission retains its tenant-wide reach and still requires Projects permissions. Ending membership leaves grants intact, so revoke the grants too if access should stay withdrawn after rejoining. An open page clears restricted data on the next denied request or scope refresh. Previously downloaded files remain on the device.

| Endpoint | Workspace permissions | Actions |
| --- | --- | --- |
| GET `/units` | View | Authorized units |
| GET `/workspace` | View | Revision, workspace, daily loads and portfolio totals |
| POST `/manage` | View + Manage | `initiative`, `project`, `health`, `measure`, `calendar`, `scenario`, `portfolio`, `movePortfolio`, `assignPortfolio` |
| POST `/update` | View + Update | `item`, `revise`, `link`, `start`, `complete` |

For planning writes, include the action, title and owner. Use the following fields with the revision and operation UUID.

| Action | Fields |
| --- | --- |
| `calendar` | `weekdays` (Sunday 0 to Saturday 6), `hoursPerDay`, `daysOff` (ISO dates). Include the calendar `id` to edit. |
| `item`, `revise` | Set `resourceId` and `estimateHours` together. On revision, omitting both retains the estimate. Set hours to 0 without a resource to remove it. |
| `scenario` | Next `version` for the title, beginning at 1. Send either task `id`, `start`, `due` or a `moves` array with those fields per task and optional `resourceId`. The array uses distinct open estimated tasks and up to 25,000 affected resource days. |
| `portfolio`, `movePortfolio`, `assignPortfolio` | `parent` is the destination portfolio or null. Omit `id` to create. Use the portfolio ID to move or initiative ID to assign. |

Send the current revision and a fresh operation UUID per edit. Retry an ambiguous response with the identical command, actor, scope and UUID. A matching replay returns the current view. A stale revision or conflicting reuse returns 409. Reload before reapplying. A rule violation returns 422. Access denial returns 403. The database stores actor, timestamp, previous and resulting record with the revision in one transaction. See [limits](known-limitations.md) and [migration and recovery](deployment.md).

## Task timeline and calendar

Open the Gantt chart, use the keyboard to zoom up to 400% and locate today in Muscat time. When today falls outside the task range, the chart identifies which side of the range it falls on. Zooming never updates task dates.

## Review dependent dates

Select a saved predecessor in Gantt with update permission and preview dependent dates. Review every old and new range. The calculation uses working days, calendars and estimates within the current workspace. It pushes overlapping successors later while preserving working-day duration. It never pulls tasks forward or redistributes resources. Resolve capacity or calendar conflicts before proceeding. Editing the anchor invalidates the preview. Approve the entire batch or discard it. Refresh and preview again after a conflict.
