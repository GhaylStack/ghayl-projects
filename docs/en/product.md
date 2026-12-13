# Ghayl Projects

Open **Ghayl Projects** at `/projects` in the organization dashboard. Check **Portfolio access** before entering data. Every Projects viewer in the tenant can see the shared portfolio. For restricted work select an authorized organization unit first. Switching portfolios resets the current form and task selection.

## Weekly review

1. In **Plan an initiative or project**, enter “Clinic access”, the objective “Reduce waiting time” and the responsible team. Add a project under that initiative. In a unit you can also paste an active member’s user UUID. Neither a label nor an assignment grants access.
2. Create “Survey” and “Approval”. Enter a phase, an optional start and a due date. Mark Approval as a milestone. Open **Edit task and prerequisite** on Approval and choose Survey. The link saves immediately. Tasks may have one prerequisite, including another project’s task in the same portfolio. A reverse link or a cycle is rejected.
3. Open **Blocked**, follow the predecessor button to Survey and check the owner. Start and finish Survey, then complete Approval. Blocked work cannot start or finish. Completion is final. A date becomes overdue after the day ends in Asia/Muscat. Reload after midnight.
4. Publish **At risk** with “Permit pending”, an owner, review date and next action. Each note retains its author and time. The newest assessment stays visible at 100% completion. Until the first report, health reads **No report yet**.
5. Open **Initiative report**. One complete task in one project and nine open tasks in another yield 1/10 (10%). Empty projects show no percentage. Select blocked or overdue counts to see the relevant tasks.

## Plan and measure

Change a milestone’s due date by three days. The task and keyboard-accessible timeline retain the original date and show the variance. A start after the due date is invalid. Phases are task labels. The timeline orders tasks by due date without automatically rescheduling successors.

Record a dated observation under **Outcome measurements**. Give each indicator a unit, baseline, current value and target. Later observations for the same name require the same unit, baseline and target and a later date through today in Muscat. Completing tasks never changes these measurements.

Search by title, phase or owner. Save one status filter per user, tenant and portfolio on this device. Search text is temporary. Export rechecks access and revision before downloading JSON with the visible tasks, project notes, initiative measurements and snapshot time. If another change arrives, review the refreshed data and export again. Protect downloaded files as you would the source.

## API and access

All routes start at `/api/v1/projects`. Grant `Permissions.Projects.Workspace.View` to read. Use GET `/units` for active authorized units and GET `/workspace` for data and revision. Append `?unit=<uuid>` to portfolio requests for unit data. Omitting it always selects the shared tenant scope. For a restricted portfolio, grant the same permissions through Organizations and maintain active membership in the destination unit. An inherited grant still requires membership in that unit. The explicit Organizations AccessAll permission retains its tenant-wide reach and still requires Projects permissions. Ending membership leaves grants intact, so revoke the grants too if access should stay withdrawn after rejoining. An open page clears restricted data on the next denied request or scope refresh. Previously downloaded files remain on the device.

| Endpoint | Additional permission | Actions |
| --- | --- | --- |
| POST `/manage` | Manage | initiative, project, health, measure |
| POST `/update` | Update | item, revise, link, start, complete |

Send the current revision and a fresh operation UUID per edit. Retry an ambiguous response with the identical command, actor, scope and UUID. A matching replay returns the current view. A stale revision or conflicting reuse returns 409. Reload before reapplying. A rule violation returns 422. Access denial returns 403. The database stores actor, timestamp, previous and resulting record with the revision in one transaction. See [limits](known-limitations.md) and [migration and recovery](deployment.md).
