# Ghayl Projects

[العربية](README.ar.md) · [GitHub](https://github.com/GhaylStack/ghayl-projects) · [Actions](https://github.com/GhaylStack/ghayl-projects/actions)

A delivery lead can find blocked tasks across an initiative and explain why a completed project may still be at risk.

**Private development build** · Initiatives and delivery planning · `/projects`

## Run locally

Use the prepared checkout with the generated solution and migration. Install .NET SDK 11.0.101, Node.js 26.14.0 and Docker with Linux containers.

- Windows · `.\run-local.cmd`
- Bash · `bash run-local.sh`
- Dashboard default · `http://localhost:5174/projects` · Check the assigned port in Aspire.

The default portfolio is visible to every Projects viewer in the tenant. Select an authorized unit before entering restricted work. Unit portfolios use separate grants and revisions.

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

## First check

Make plan approval depend on a survey. Reject the reverse link, complete the survey and check that approval becomes available.

Each task accepts one prerequisite anywhere in its portfolio. Completion is final. Owner labels and member references grant no access. Each portfolio supports 100 initiatives, 300 projects, 1,500 tasks, 1,000 notes and 1,000 measurements.

## Handbook

[Introduction](docs/en/introduction.md) · [Quick start](docs/en/quickstart.md) · [User guide](docs/en/product.md) · [Architecture](docs/en/architecture.md) · [Development](docs/en/development.md) · [Testing](docs/en/testing.md) · [Deployment](docs/en/deployment.md) · [Known limitations](docs/en/known-limitations.md) · [Roadmap](docs/en/roadmap.md)

Build the local handbook with `npm install --ignore-scripts` then `npm run docs:build`. Open `site/index.html`.

[Competitor research](docs/research/competitors.md) · [Verification status](docs/TEST-EVIDENCE.md) · [GhaylStack 1.1.0](https://github.com/GhaylStack/ghaylstack/tree/8de49efb83121816f5842628946ce6a6096fc94b)

Keep the original LICENSE, NOTICE, third-party notices and font licenses with redistributed source.
