# Projects environment and accessibility acceptance

13 December 2026, Asia/Muscat. Product branch `codex/projects-release`. The source below identifies the dashboard tested, independent of later documentation or container changes. See [closure protocol](CLOSURE.md) and [paired recovery procedure](OFFHOST-RECOVERY.md).

## Clean operating systems — both open

Windows 11 Pro 10.0.26300, about 18.6 GiB available RAM and 133 GiB free on C: at inspection. The Hyper-V VM Management and Host Compute services were running. Both `Get-VM` and `Get-VMHost` returned insufficient permissions to this session. Windows Sandbox, VirtualBox, VMware and QEMU launchers were unavailable on the command path. No ISO was found in the top level of Downloads or Documents. No host policy, user membership, virtualization setting or existing VM was modified.

WSL 2.7.14 listed the existing Ubuntu 24.04 and Docker Desktop distributions. Ubuntu 24.04.5 ran kernel 6.18.33.2-microsoft-standard-WSL2. It had no native node, dotnet or QEMU system launcher. The KVM device was root:kvm mode 0660 and this user lacked write access. The existing WSL installation and Docker Desktop share this laptop. Neither proves first installation in a clean guest. No new guest could be provisioned with the available VM permissions.

To close each gate on this laptop, use an approved disposable clean guest with a working Linux container engine. A Windows guest running Docker Desktop needs nested virtualization. Record the clean snapshot, OS build, architecture, CPU/RAM allocation, engine and tool versions, package SHA-256 and commit. Use fresh isolated test volumes and loopback ports. Do not reuse the development build cache or credentials.

1. Windows x64 — follow the matched Windows README on a clean image. Verify BUNDLE.json hashes, runtime and client configuration, then run the source preflight `powershell.exe -NoProfile -File .\run-local.ps1 -CheckOnly`. Apply the packaged migrator twice against the test database, serve both clients, verify health and login, then persist and reopen a planning change after restart.
2. Linux — unpack the source, install documented prerequisites and run `bash run-local.sh` for the cold Aspire path. Verify dashboard, admin and API startup. Separately follow the [Compose guide](../deploy/docker/README.md) and record the image digests, migration result and readiness. Confirm a retained planning change after a restart.
3. Save redacted command results, health responses, tested identities by role and before/after revisions for each guest. A failure requires diagnosis and a new run from the clean snapshot. A guest on this laptop never qualifies as the independent recovery host.

## Automated dashboard checks

Dashboard revision `4194258acf409361df35b6551e7648d961876ae3`. Windows, Playwright 1.65.2, Chromium 159.0.8154.6 and axe-core 4.14.1. A dedicated Vite server used localhost port 19410 with one worker, retries disabled. These tests render the real frontend with synthetic sessions and intercepted API responses. They cannot establish server permissions, assistive technology compatibility or a physical-device pass.

The initial scan identified keyboard access to links in collapsed navigation, a profile menu label omitting visible text, and insufficient contrast in initials, active links and branding. The sidebar now makes collapsed content inert. Profile controls use visible text and a localized screen-reader prompt. Text uses higher-contrast theme tokens while retaining the active brand bar. The [new test](../clients/dashboard/tests/projects/accessibility.spec.ts) expands the planning section and a saved scenario by keyboard, checks nested totals, overload text, named weekday controls and reverse focus order, and checks for horizontal overflow. It centers the capacity table before each full-page scan so the sticky header does not obscure the measured cells. Both violations and incomplete results fail the test.

From clients/dashboard after npm ci, use the normal Playwright server or an isolated base URL for equivalent runs.

```sh
npm run build
npm run lint
npm run test:e2e -- --project=chromium --workers=1 --retries=0 --forbid-only tests/projects/ tests/i18n/command-palette.spec.ts tests/i18n/rtl-layout.spec.ts tests/i18n/i18n.spec.ts tests/settings/tenant-branding-runtime.spec.ts
```

On the stated source the dashboard production build passed. Lint returned zero errors and 12 warnings. Chromium passed 25/25 in the final run, including five existing Projects cases, four new accessibility cases and 16 language, direction and tenant-branding cases. The test runner performed eight full-page scans with the WCAG 2.0, 2.1 and 2.2 A/AA tags supported by axe. The counts below are applicable rules per view.

| Locale | Theme | 390 × 844 passed | 1280 × 844 passed | Violations | Incomplete |
| --- | --- | --- | --- | --- | --- |
| ar-OM | Light | 29 | 30 | 0 | 0 |
| ar-OM | Dark | 29 | 30 | 0 | 0 |
| en-US | Light | 29 | 30 | 0 | 0 |
| en-US | Dark | 29 | 30 | 0 | 0 |

## Human check — pending, no reviewer sign-off

Use a disposable authorized workspace with one initiative, a nested portfolio pair, an eight-hour calendar, and a nine-hour task on a working day. Use keyboard only with a screen reader and an Arabic voice installed. Repeat the short path for Arabic RTL and English LTR, light and dark. Check at 200% zoom too.

1. Tab through navigation and the profile menu. Listen for the visible name and action. Closed groups must be skipped. Check the visible focus indicator in both directions and return focus after closing the menu.
2. Open planning with Enter. Confirm each weekday is named and its checked state is announced. Uncheck all workdays and submit a named calendar with an owner. Confirm the error receives focus and is read, then correct the entry and save.
3. Navigate the capacity table by row and column. Confirm the date, nine hours against eight available and the overload are understandable without color. Hear the parent and child totals without double counting.
4. Open two saved scenario versions for one task. Compare dates and capacity. Reopen committed work and confirm its dates did not move. Trigger the authorized planning export by keyboard. Verify the download and return to the page without a focus trap.

**رحلة المراجع بالعربية** تنقّل بلوحة المفاتيح وقارئ الشاشة في المظهرين. تحقّق من اسم قائمة الحساب وتجاوز المجموعات المطوية. افتح «الموارد والسيناريوهات والمحافظ»، وألغِ أيام العمل ثم احفظ. استمع إلى الخطأ وصحّحه. تحقّق من قراءة تسع ساعات مقابل ثمانٍ مع عبارة «تجاوز السعة»، ومن مجموع المحفظتين دون تكرار. قارن نسختي محاكاة لمهمة واحدة، وراجع بقاء الموعد الأصلي، ثم صدّر الخطة وتحقّق من عودة التركيز.

Record reviewer, date, package hash, application commit, OS/browser, reader and voice versions, locale, theme, zoom, observed speech and focus, outcome per step and any defect/retest. Record approval only after all four combinations have a signed result.

## CI — open

At inspection [PR 2](https://github.com/GhaylStack/ghayl-projects/pull/2) was a draft targeting build/initial-foundation. The Product CI workflow includes that PR base and release branch pushes, with Ubuntu hosted jobs and manual dispatch. The [7924d6b run](https://github.com/GhaylStack/ghayl-projects/actions/runs/49134041301) failed before allocation under the account restriction. The repository self-hosted runner API returned HTTP 200 with zero runners. This laptop exposed no actions.runner service. The owner or administrator must restore hosted allocation or approve an alternate runner and matching workflow configuration. Check the final head independently and require all required checks to pass. Local results do not change GitHub status.
