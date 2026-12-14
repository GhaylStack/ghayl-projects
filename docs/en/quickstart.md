# Quick start

Run the local stack and open the organization dashboard with a test tenant.

## Choose a package

Both archives contain the offline guide under `site/index.html`. Verify SHA-256 against a trusted digest. The Windows x64 binary ZIP requires configured storage, database, secrets and hosting. It contains no source launcher. A branch checkout may differ from the pinned source ZIP.

For a one-command first start on Windows x64, use the matching review companion when supplied. Extract Ghayl-Launch to a short private directory. Place the unopened **source** ZIP beside `launch.py`. Install the prerequisites below and Python 3.11 or newer. Use a fresh local account and Linux Docker engine, a trusted development HTTPS certificate and an approved script policy.

```powershell
py -3 -I launch.py projects --start-fresh
```

Startup restores dependencies from package registries, creates persistent volumes and runs migrations. Use an isolated engine with no prior data. Direct source startup omits the companion's isolation checks. Use the Dashboard address printed by Aspire and open `/projects`. The product page trial link requires a separate running review host. Opening the page does not start services.

## Prerequisites

.NET SDK 11.0.101 · Node.js 26.14.0 · Docker (Linux) · Git

```sh
git clone --branch codex/projects-release https://github.com/GhaylStack/ghayl-projects.git
cd ghayl-projects
dotnet --version
node --version
docker info
```

Check for the generated solution `src/GhaylProjects.slnx` and the migration `InitialProjects`. If either is missing, verify the selected release branch and the archive digest before continuing.

## Start one launcher

- Windows PowerShell · `.\run-local.ps1`
- Linux / macOS · `bash run-local.sh`

Open the Aspire dashboard URL printed in the terminal. Wait for DbMigrator to complete, then open the Dashboard and API links shown in Resources. Assigned ports take precedence over these defaults.

| Resource | Local example |
| --- | --- |
| Dashboard | `http://localhost:5174/projects` |
| Admin | `http://localhost:5173` |
| API (HTTPS) | `https://localhost:7030/api/v1/projects/workspace` |
| API (HTTP) | `http://localhost:5030/api/v1/projects/workspace` |

## Check access

The default portfolio is visible to every Projects viewer in the tenant. Select an authorized unit before entering restricted work. Unit portfolios use separate grants and revisions.

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

Open the authenticated dashboard. A direct API browser visit can return 401 without an access token. For 403, review grants in the active tenant. If the schema is missing, check DbMigrator logs. Stop the launcher with Ctrl+C.

[User guide](product.md)

## Try gantt chart

Open a project and select a task bar to edit its dates. Compare moving two tasks together in a workload scenario before changing the schedule. Actual schedules depend on calendars and portfolio access. Each task supports a single predecessor within the same portfolio.

Open the tour on the product home page to compare views and try the local exercise without sending data. Saving in the application requires a signed-in account with the appropriate access.

For a Linux source launch, check `docker info` and `docker buildx version`. Service images require BuildKit. For the optional Compose path only, if Compose 2.40.3 asks for `FSH_API_URL` despite a configured `GHAYL_API_URL`, duplicate the four `GHAYL_` URL values under the matching `FSH_` names for `API_URL`, `ADMIN_URL`, `DASHBOARD_URL` and `S3_PUBLIC_URL` in the local environment file. Keep passwords and keys outside source control.
