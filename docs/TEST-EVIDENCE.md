# Ghayl Projects verification record

[Actions](https://github.com/GhaylStack/ghayl-projects/actions) · [English procedure](en/testing.md) · [إجراءات التحقق](ar/testing.md)

This file lists the evidence required for a candidate commit. No CI outcome is asserted here. Check the run for that exact commit and record failed or skipped jobs separately.

لا يثبت وجود أوامر الاختبار نجاحها. طابق معرّف النسخة مع تشغيل GitHub Actions وأرفق النتائج الفعلية وسجّل أي إخفاق أو تخطٍّ.

| Check | Evidence to retain |
| --- | --- |
| Foundation | Pinned commit `8de49efb83121816f5842628946ce6a6096fc94b`, prepared solution and reviewed `InitialProjects` migration |
| Domain | Release build, architecture report and `Projects.Tests` results |
| Persistence | Docker-backed integration report with `FullyQualifiedName~ProjectsWorkspaceHttpTests` and tenant isolation results |
| Browser | Chromium report and screenshots for `tests/projects/workspace.spec.ts`. HTTP is mocked. |
| Deployment | PostgreSQL upgrade, restart, second migration and backup restoration with synthetic records |

## Live acceptance

Make plan approval depend on a survey. Reject the reverse link, complete the survey and check that approval becomes available.

اربط اعتماد الخطة بإنهاء المسح وتحقّق من رفض الربط العكسي، ثم أتمّ المسح وتأكد من إتاحة الاعتماد.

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
