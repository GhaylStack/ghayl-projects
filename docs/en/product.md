# Ghayl Projects

Open **Ghayl Projects** at `/projects` in the organization dashboard. A tenant has one portfolio. Everyone granted View can see its full contents. Use a separate tenant if the records must be isolated. Owner names are planning labels and confer no permissions.

## Run a weekly review

1. Under **Plan an initiative or project**, add the objective “Improve clinic access” and a responsible team. Choose it when adding the “Muscat clinic” project.
2. Select the project and add “Site survey” and “Approve plan” with their owners and due dates. In the second task's prerequisite selector, choose “Site survey”.
3. Open **Blocked** to find the approval and the responsible survey team. Finish the survey, then finish the approval. Due dates become overdue after the day ends in Asia/Muscat. Reload if the page was left open overnight.
4. Publish **At risk** with “Permit pending, call the municipality”. Check that both tasks are complete while the risk remains visible. Health notes include the authenticated author's ID and time. The latest note appears first.

The completed fraction uses item counts. Initiative totals include items in all child projects. A task accepts one prerequisite in its own project. Self-links, dependency cycles and completing blocked work are rejected. Completion is final in this version.

## Access and API

Under `Permissions.Projects.Workspace`, grant View for GET `/api/v1/projects/workspace`. Add Manage for POST `/api/v1/projects/manage` to create initiatives, projects and health reports. Add Update for POST `/api/v1/projects/update` to add, link or finish work. Grant all three for the walkthrough. Permissions apply tenant-wide. Department-level portfolios and account assignments are outside this release.

The workspace response includes a revision. Send that revision with each command. A stale write returns 409. Reload and reapply the intended change. A rejected rule or capacity limit returns 422. There is no offline queue. Maximums per tenant are 100 initiatives, 300 projects, 1,500 tasks and 1,000 notes. The serialized workspace is also limited to 4,000,000 characters. Reports and names are limited to 140 characters.

## Deployment and verification

Back up each affected tenant database before running DbMigrator with schema privileges. Migration `20261213000100_InitialProjects` adds `projects."Workspaces"` with a tenant primary key, JSONB payload and revision. The API uses normal data access. No demo records are seeded. A rollback drops the new table. Stop writes, archive it and restore the backup in an isolated environment before planning data recovery.

Run `dotnet test src/Tests/Projects.Tests/Projects.Tests.csproj -c Release` for domain and SQLite isolation tests. Verify the PostgreSQL migration, restart persistence, two concurrent edits, anonymous requests, view-only writes, tenant switching, Arabic and English, narrow screens and both themes in a test deployment. The research roadmap includes later features. This slice has no timeline, capacity forecasts, cross-project links or strategic outcome measurement.
