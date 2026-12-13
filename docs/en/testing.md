# Testing

Run these checks against a single commit with Docker available for the integration fixture.

## Focused checks

```sh
dotnet build src/GhaylProjects.slnx -c Release -warnaserror
dotnet test src/Tests/Projects.Tests/Projects.Tests.csproj -c Release
dotnet test src/Tests/Architecture.Tests/Architecture.Tests.csproj -c Release
dotnet test src/Tests/Integration.Tests/Integration.Tests.csproj -c Release --filter "FullyQualifiedName~ProjectsWorkspaceHttpTests"
npm ci --prefix clients/dashboard
npm run build --prefix clients/dashboard
npm run lint --prefix clients/dashboard
cd clients/dashboard
npx --no-install playwright install chromium
npm run test:e2e -- --project=chromium tests/projects/workspace.spec.ts
```

The final two commands run inside the dashboard directory. The Playwright suite intercepts HTTP calls. To test real persistence, run the integration suite and repeat the workflow in [the local application](quickstart.md).

## Manual acceptance

1. Make plan approval depend on a survey. Reject the reverse link, complete the survey and check that approval becomes available.
2. Sign in as another tenant. Confirm the first record cannot be read. Repeat the write without the required grant and check for denial.
3. Reload after server restart. Check Arabic RTL and English, light and dark themes, narrow screens and keyboard focus.

For evidence record the commit, run URL, test output and any skipped checks. This guide specifies commands and expected behavior. Verify outcomes in [GitHub Actions](https://github.com/GhaylStack/ghayl-projects/actions).

## Live browser

Use an isolated, fresh Development database. Configure the local database connection, signing key and strong temporary seed passwords outside Git. Run DbMigrator with `apply --seed` then `seed-demo`. Start the API at `http://127.0.0.1:5098` and the dashboard with `VITE_API_BASE_URL=http://127.0.0.1:5098 npm run dev --prefix clients/dashboard -- --port 5177`. From the repository root run `node scripts/live-projects.mjs` with the same Seed__DemoPassword. The test writes synthetic data to the empty Acme portfolio and expects a fresh database each time. It checks login, a moved milestone, a saved filter, a downloaded report, two risk reports and an Arabic reload at full completion.
