# Architecture

The tenant dashboard calls versioned ASP.NET Core endpoints in one modular application.

## Request path

1. `/projects` → `clients/dashboard/src/pages/projects/page.tsx`
2. `GET /api/v1/projects/workspace` · `POST /api/v1/projects/manage`
3. `src/Modules/Projects/Modules.Projects` → `ProjectsDbContext` → PostgreSQL 18.7

Use the second write endpoint for operational updates. `POST /api/v1/projects/update`

## Permissions and storage

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

The default portfolio is visible to every Projects viewer in the tenant. Select an authorized unit before entering restricted work. Unit portfolios use separate grants and revisions.

Each tenant and unit pair has one JSONB row. A zero UUID identifies the shared portfolio internally. The revision protects the entire row. Reload on HTTP 409 before reapplying an edit, even if the other writer changed a different record.

The API and DbMigrator share module registration. Apply migrations through DbMigrator. Use Contracts for cross-module references.

[GitHub](https://github.com/GhaylStack/ghayl-projects/tree/codex/ghayl-experience/src/Modules/Projects) · [Development](development.md)
