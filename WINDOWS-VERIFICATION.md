# Ghayl Projects · Windows verification

2026-12-13 · Windows, .NET SDK 11.0.101, Python 3.13.16, Docker Engine 29.10.1. Independent checkouts from the private implementation branch. Each result below applies only to its linked revision.

تخص النتائج الالتزام المحدد في كل قسم. لا تثبت هذه الفحوص نجاح GitHub Actions أو اكتمال متطلبات الإصدار.

## Commands

Run from a clean repository root with Python UTF-8 mode enabled. The HTTP step requires the source gate and a successful unit suite.

```powershell
$env:PYTHONUTF8=1
$env:DOTNET_PROCESSOR_COUNT=4
python scripts/validate-repository.py
python .github/scripts/check-product.py
dotnet test src/Tests/Projects.Tests/Projects.Tests.csproj -c Release --logger 'trx;LogFileName=unit.trx'
dotnet test src/Tests/Integration.Tests/Integration.Tests.csproj -c Release --filter 'FullyQualifiedName~ProjectsWorkspaceHttpTests' --blame-hang-timeout 8min --blame-hang-dump-type none --logger 'trx;LogFileName=http.trx'
```

## [31ac8bc5d915](https://github.com/GhaylStack/ghayl-projects/commit/31ac8bc5d9152b7c6649f257b8de4262c8f61eb7)

Bilingual documentation, product metadata, XML and source provenance validated.
Verified GhaylProjects source, migration and test selection.

**unit** · 4/4 passed. Exit code 0.

- Passed · `Projects.Tests.WorkspaceTests.Replanning_preserves_baseline_rejects_cycles_and_separates_outcomes`
- Passed · `Projects.Tests.WorkspaceTests.Full_workspace_rejects_overflow_and_a_long_cycle_without_recursion`
- Passed · `Projects.Tests.WorkspaceTests.Only_a_valid_acyclic_chain_can_be_completed_in_order`
- Passed · `Projects.Tests.IsolationTests.Tenant_filters_and_revision_checks_prevent_lost_updates`

**http** · 2/2 passed. Exit code 0.

- Passed · `Integration.Tests.Tests.Projects.ProjectsWorkspaceHttpTests.Persisted_workspace_requires_grants_and_never_crosses_tenants`
- Passed · `Integration.Tests.Tests.Projects.ProjectsWorkspaceHttpTests.Unit_grants_replay_and_parallel_edits_are_scoped`

## [104cc10e009e](https://github.com/GhaylStack/ghayl-projects/commit/104cc10e009e240902ab2571ec6c11ff1c8137bf)

Bilingual documentation, product metadata, XML and source provenance validated.
Verified GhaylProjects source, migration and test selection.

unit · failed before a TRX report was produced. CA1307

http · no completed run recorded.

## Remaining checks

Re-run on the integrated head. Complete architecture, both web builds, live bilingual browser journeys, backup and restore, load tests and release verification. See [release scope](FEATURE-MATRIX.md).

## Handbook and launcher preflight

[Implementation d6dca2713aa1](https://github.com/GhaylStack/ghayl-projects/commit/d6dca2713aa1c00f38667f3211f268f80ce99970) with the docs/.gitattributes LF rule from this review. Windows, Node 26.14.0, npm 11.21.3. The archive SHA-256 matched the Node distribution manifest.

CheckOnly detected the SDK, Node and Docker Linux engine. It warned about PATH length. It starts no services.

Generated 22 HTML pages. Checked 574 local references, Arabic RTL and English LTR markup, and coverage of both search indexes. No changed or untracked site files after regeneration. External links and browser interactions need separate checks.

Use a fresh checkout containing both branches so the line-ending rule applies.

```powershell
.\run-local.cmd -CheckOnly
npm ci --ignore-scripts --no-audit --no-fund
node scripts/build-docs.mjs
python -X utf8 scripts/check-handbook.py
git diff --exit-code -- site
git ls-files --others --exclude-standard -- site
```
