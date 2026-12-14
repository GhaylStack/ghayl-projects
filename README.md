<p align="center">
  <a href="https://ghaylstack.github.io/ghayl-projects/index.en.html"><img src="branding/showcase/cover.svg" width="100%" alt="Ghayl Projects — Initiatives and delivery planning"></a>
</p>

<p align="center"><strong>Plan around the people doing the work.</strong><br>
Match tasks to the people doing them. Compare scheduled hours with available time and spot a conflict before you promise a delivery date.</p>

<p align="center">
  <a href="https://ghaylstack.github.io/ghayl-projects/index.en.html#case"><strong>Try the scenario →</strong></a> ·
  <a href="https://github.com/GhaylStack/ghayl-projects/releases/download/source-2026.12/ghayl-projects-2026.12-source.zip"><strong>Download source ZIP</strong></a> ·
  <a href="https://ghaylstack.github.io/ghayl-projects/index.en.html#start"><strong>Run locally →</strong></a>
  · <a href="https://github.com/GhaylStack/ghayl-projects/releases/download/source-2026.12/ghayl-projects-2026.12-source.zip.sha256">SHA-256</a>
</p>

<p align="center">
  <a href="https://ghaylstack.github.io/ghayl-projects/index.en.html#modules">Features</a> ·
  <a href="https://ghaylstack.github.io/ghayl-projects/index.en.html#records">Sample records</a> ·
  <a href="https://ghaylstack.github.io/ghayl-projects/index.en.html#architecture">Architecture</a> ·
  <a href="https://ghaylstack.github.io/ghayl-projects/docs/en/">Developer handbook</a> ·
  <a href="START-HERE.md">Offline setup</a>
</p>

<p align="center">
  <a href="https://github.com/GhaylStack/ghayl-projects/actions/workflows/ci.yml"><img alt="Product CI" src="https://github.com/GhaylStack/ghayl-projects/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/GhaylStack/ghayl-projects/actions/workflows/compose-acceptance.yml"><img alt="Compose acceptance" src="https://github.com/GhaylStack/ghayl-projects/actions/workflows/compose-acceptance.yml/badge.svg?event=pull_request"></a>
  <a href="https://github.com/GhaylStack/ghayl-projects/actions/workflows/pages/pages-build-deployment"><img alt="Pages deployment" src="https://github.com/GhaylStack/ghayl-projects/actions/workflows/pages/pages-build-deployment/badge.svg?branch=main"></a>
</p>

<p align="center"><strong>English</strong> · <a href="README.ar.md">العربية</a> · <a href="RELEASE-CHECKLIST.md">Release checklist</a></p>

## Explore Ghayl Projects

<p align="center">
  <a href="https://ghaylstack.github.io/ghayl-projects/index.en.html#tour">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="site/showcase/desktop-en-dark.png">
      <img src="site/showcase/desktop-en-light.png" width="100%" alt="Ghayl Projects · Initiatives and delivery planning">
    </picture>
  </a>
</p>

<p align="center">
  <a href="site/showcase/desktop-en-light.png">English</a> ·
  <a href="site/showcase/desktop-ar-light.png">العربية</a> ·
  <a href="docs/en/architecture.md">Architecture</a>
</p>

Use **Admin** for tenant settings and **Dashboard** for daily work. Open `/projects` after signing in.

### Try it in your browser

**[Opening a new branch](https://ghaylstack.github.io/ghayl-projects/index.en.html#case)** · Networking needs six hours and checkout setup needs four. The crew has eight hours on Thursday. Try a different allocation while keeping the baseline intact.

[Additional exercise](https://ghaylstack.github.io/ghayl-projects/index.en.html#example). Make day five a day off. Compare the finish date with the original schedule, then restore the working day. Reset to start again. The sample uses fictional data and needs no account.

### First task after local setup

Make plan approval depend on a survey. Reject the reverse link, complete the survey and check that approval becomes available.

## What you can do

| Capability | What to try |
| --- | --- |
| Portfolios | Separate shared work from restricted unit plans |
| Dependencies | Follow a blocked task to its prerequisite and owner |
| Milestones | Compare the revised date with the original baseline |
| Health | Keep an attributed risk history at any completion level |
| Outcomes | Compare a dated observation with its target |

[User guide](docs/en/product.md) · [Current limits](docs/en/known-limitations.md) · [Roadmap](docs/en/roadmap.md)

### From survey to approval

Each task accepts one prerequisite anywhere in its portfolio. Completion is final. Owner labels and member references grant no access. Each portfolio supports 100 initiatives, 300 projects, 1,500 tasks, 1,000 notes and 1,000 measurements.

![From survey to approval · Initiative · Projects · Tasks · Dependency · Progress](branding/showcase/request.svg)

## Architecture

![Admin, Dashboard and optional Mobile connect to the ASP.NET Core API](branding/showcase/system.svg)

Both web applications use an ASP.NET Core 11 API with tenant isolation and permission checks. PostgreSQL stores application data, Valkey provides caching, and RustFS stores files. Aspire coordinates local development.

[Explore the architecture](docs/en/architecture.md)

## Get started · Ghayl Projects

### 1. Prepare your workspace

Download the [2026.12 source](https://github.com/GhaylStack/ghayl-projects/releases/download/source-2026.12/ghayl-projects-2026.12-source.zip) and its [checksum](https://github.com/GhaylStack/ghayl-projects/releases/download/source-2026.12/ghayl-projects-2026.12-source.zip.sha256). [Verify the ZIP](START-HERE.md) before extraction.

Extract the ZIP into a short path. Open `site/index.en.html` for the offline demo. To start the full application, use an isolated development environment. Install .NET SDK 11.0.101, Node.js 26.14.0 and Docker with Linux containers. The bundled guide reflects the release. The [newer scenario](https://ghaylstack.github.io/ghayl-projects/index.en.html#case) is available online.

Start Docker first. Before upgrading, back up persistent data and keys and review the [database ownership instructions](deploy/docker/README.md).

### 2. Check and run the source checkout

From the repository root in PowerShell, run the preflight, then start Aspire.

~~~powershell
.\run-local.cmd -CheckOnly
if ($LASTEXITCODE) { throw "Preflight" }
.\run-local.cmd
~~~

- Windows · `.\run-local.cmd`
- Bash · `bash run-local.sh`
- Dashboard default · `http://localhost:5174/projects` · Check the assigned port in Aspire.

### 3. Set up access

The default portfolio is visible to every Projects viewer in the tenant. Select an authorized unit before entering restricted work. Unit portfolios use separate grants and revisions.

`Permissions.Projects.Workspace.View` · `Permissions.Projects.Workspace.Manage` · `Permissions.Projects.Workspace.Update`

## Release quality

The [2026.12 source release](https://github.com/GhaylStack/ghayl-projects/releases/tag/source-2026.12) passed seven isolated checks, including database permissions and a write after restore. Site integrations, physical devices and live infrastructure were outside their scope.

[Application tests](https://github.com/GhaylStack/ghayl-projects/actions/runs/49370317733) · [Deployment and recovery](https://github.com/GhaylStack/ghayl-projects/actions/runs/49370317902)

[GitHub Actions](https://github.com/GhaylStack/ghayl-projects/actions) · [Acceptance criteria](docs/ACCEPTANCE.md) · [Historical test notes](docs/TEST-EVIDENCE.md) · [Release checklist](RELEASE-CHECKLIST.md)

Before deployment, review the [known limitations](KNOWN-LIMITATIONS.md) and the [HTTPS deployment guide](docs/DEPLOY-HTTPS.md). Validate secrets, backups and recovery on the target system.

## Documentation and community

| I want to… | Go to |
| --- | --- |
| Start or troubleshoot | [Introduction](docs/en/introduction.md) · [Quick start](https://ghaylstack.github.io/ghayl-projects/docs/en/quickstart/) · [Windows guide](docs/WINDOWS-LOCAL.md) |
| Use the app | [User guide](docs/en/product.md) · [Online handbook](https://ghaylstack.github.io/ghayl-projects/docs/en/) |
| Develop and test | [Development](docs/en/development.md) · [Testing](docs/en/testing.md) |
| Deploy and recover | [Deployment](docs/en/deployment.md) · [Progress](PROGRESS.md) |
| Report a problem | [Issues](https://github.com/GhaylStack/ghayl-projects/issues) · [Security](SECURITY.md) |

Build the local handbook with `npm ci --ignore-scripts` then `npm run docs:build`. Open `site/index.en.html`.

[Competitor research](docs/research/competitors.md) · [Historical test notes](docs/TEST-EVIDENCE.md) · [GhaylStack 1.1.0](https://github.com/GhaylStack/ghaylstack/tree/8de49efb83121816f5842628946ce6a6096fc94b)

[MIT license](LICENSE) · [NOTICE](NOTICE) · [Third-party notices](THIRD-PARTY-NOTICES.md)

Keep the original LICENSE, NOTICE, third-party notices and font licenses with redistributed source.
