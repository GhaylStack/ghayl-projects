# Ghayl Projects · 2026-12-13

[Draft PR 2](https://github.com/GhaylStack/ghayl-projects/pull/2) targets `build/initial-foundation` at `7474f3c`. Only `codex/projects-release` receives implementation changes. The coordinator owns [scope PR 1](https://github.com/GhaylStack/ghayl-projects/pull/1). Its matrix was reviewed at `d5da2ce`. No merge, publication, visibility or billing changes.

| Checkpoint | Change |
| --- | --- |
| 104cc10 | 2,995 files generated from the pinned local pack, product integration and initial handbook |
| 31ac8bc | Unit-scoped portfolios, migration, replay and audit, dependencies, dates, milestones, reports, health and outcomes |
| bd9183c | Keep the tenant lookup alive through request cancellation. Regression covered in Identity.Tests |
| 1c97b52 | Live Chromium scenario, bilingual handbook, local Tajawal and license assets, access-revocation test |

The owner selection `gpt-6.3-astra` / `medium` is recorded in product.json. The running session exposed no control or attestation for the exact model and effort. The implementation used a single agent.

## Resume

1. Fetch the candidate and use a fresh checkout of `codex/projects-release`. Follow [test evidence](docs/TEST-EVIDENCE.md) and run `python3 .github/scripts/check-product.py`.
2. On a Docker builder with working verified Alpine 3.24 HTTPS, run `docker build --target valkey-alpine deploy/docker/maintenance` then `bash run-local.sh`. Check the migration exit status, API readiness, dashboard and admin. Confirm the image package pins still resolve. Keep verification enabled.
3. Check `.\run-local.cmd -CheckOnly` and full startup on a clean Windows host with Docker Desktop Linux containers. Review the checklist before sending the candidate to the coordinator. The current draft target is outside the CI pull request trigger. Recheck immutable CI results when runner access is restored.
4. Repeat a two-user unit review with membership changes and assess accessibility with a screen reader. Rehearse database and storage recovery together before production approval.

## نقطة الاستئناف

المسودة رقم 2 للمراجعة فقط. اجتاز الإصدار التجريبي محليًا 577 اختبار ‎.NET وثلاث حالات متصفح بمحاكاة الشبكة ومسارًا حيًا مستقلًا. راجع [الأدلة](docs/TEST-EVIDENCE.md) و[قائمة الإصدار](RELEASE-CHECKLIST.md). ابدأ بالأمر `python3 .github/scripts/check-product.py` ثم أعد بناء Valkey على جهاز Docker يثق باتصال مستودعات Alpine. أعد تجربة التشغيل الكامل على لينكس وويندوز وتحقق من نتائج CI للمراجعة نفسها قبل تسليم بوابات الإصدار للمنسق. لا يوجد دمج أو نشر. الإعداد المطلوب مثبت في ملف المنتج، وتعذر التحقق من نموذج الجلسة ومستوى الاستدلال الفعليين.

## Follow-up · 2026-12-13

152da0ebeb98c75fcdd7a9a6dff2f2b630b79685

Matching concurrent retries now reload the committed portfolio after resolving the operation ID. Reuse with a different actor or command still conflicts. The pending SQLite and PostgreSQL regressions exercise a stale tracked revision, identical parallel creation, changed input and a later replay.

Run Projects.Tests and ProjectsWorkspaceHttpTests. Confirm two identical operations return the same committed initiative, changed input returns 409 and a later replay returns the current revision.

تقرأ إعادة المحاولة المتزامنة النسخة المحفوظة من المحفظة. يلزم تأكيد التزامن ومنع تكرار السجلات على قاعدة حية.


## Windows checkpoint · a59fc3b

Release build, 4/4 unit, 64/64 architecture, 3/3 product HTTP and 106/106 additional HTTP tests passed. Chromium mocked suite, 3 passed. Connected login passed in both languages. See [test evidence](docs/TEST-EVIDENCE.md). Resume with clean Windows startup, data-preserving recovery, paired off-host recovery and remaining scope scenarios. Keep the draft open.


## Acceptance checkpoint · 58e04aa · 2026-12-13

The [ten product criteria](docs/ACCEPTANCE.md) have local evidence. Release build, 4/4 Projects, 64/64 Architecture, 16/16 combined HTTP, dashboard build, 3/3 mocked Chromium and both live product journeys passed. Active task links require a finished predecessor. Clients must supply operation IDs. Export aborts on a changed view or replaced snapshot. Restricted unit access refreshes while selected.

The [rehearsal](docs/TEST-EVIDENCE.md#capacity-and-database-recovery) restored 1,510 tasks across two portfolios. The 1,500-task shared portfolio rejected overflow, then accepted a task completion after restore. Separate deployment gates remain open. The coordinator owns CI, the shared tenant theme follow-up, packaging and release decisions. Rebuild the integrated head and repeat the tests in [evidence](docs/TEST-EVIDENCE.md#automated-checks) with fresh disposable data. No release or publication was performed.

اكتمل القبول المحلي لبنود نطاق المنتج العشرة على النسخة الموضّحة. تبقى بوابات التشغيل النظيف والاستعادة المستقلة والإتاحة والتحقق الآلي مفتوحة قبل الإصدار.


## Scope and theme follow-up · 6ed4803

Unit writes now coordinate with organization grant and membership edits. Scoped retries reacquire authorization after rollback. Assignments check the referenced identity as well as membership. The shared theme fix ae8687d was included. [Recheck](docs/TEST-EVIDENCE.md#queued-authorization-and-theme-regressions) passed Release build, 4/4 unit, 64/64 architecture and 31/31 HTTP plus the two live journeys. No 5xx responses were observed among 1,928 responses including 58 theme paths. Canceled navigation traces remained. Keep the earlier database recovery timing tied to 58e04aa. Remaining release gates are tracked in [the checklist](RELEASE-CHECKLIST.md).

## Paired recovery at da717dc

73 tables and 1 private objects matched on the same host. See [rollback impact](docs/TEST-EVIDENCE.md). Next verify independent-host recovery and hosted checks at the final commit.

## Primary button accessibility · 1e96d29

Rebuilt both clients after the contrast correction. The focused 40-state Chromium check passed. [Evidence](docs/TEST-EVIDENCE.md)

## Projects · 2026-12-13 · 17b14d3

تشمل المراجعة تقويمات الموارد وعبء كل يوم ونسخ المحاكاة وتجميع المحافظ المتداخلة. تنقل المحاكاة مهمة واحدة دون تعديل التواريخ المعتمدة. تخضع المجموعات لصلاحيات مساحة العمل. راجع [الحدود والاستعادة](docs/CLOSURE.md). نجحت ١٤ حالة قبول محلية. تبقى بوابات الاعتماد الخارجي مفتوحة. راجع سجل المنسق لبصمة الحزمة وتشغيل CI.

## 13 December · restricted deployment and handbook

The [14 criteria](docs/ACCEPTANCE.md) were rechecked with server 263e16f, dashboard 4194258 and database policy 5317633. A previous populated 7924d6b installation was upgraded and rolled back on disposable databases. Windows and Docker Desktop exercises used distinct PostgreSQL credentials. The new [handbook search verifier](scripts/verify-projects-handbook.mjs) checks packaged files and twelve offline searches. See [evidence](docs/TEST-EVIDENCE.md#separate-database-identities) and [eleven gates](RELEASE-CHECKLIST.md). Resume from the latest submitted head and matching coordinator digests. Independent recovery remains deferred. No merge, publication or production approval.

### Local extension verification · 2026-12-14

Source [8fecb402b4](https://github.com/GhaylStack/ghayl-projects/commit/8fecb402b4a47bc18388b3423c26b76c5eace236). Architecture.Tests 64/64, Integration.Tests 7/7, Projects.Tests 11/11. Windows Release, isolated PostgreSQL and RustFS, no skipped cases. [Case names, finish times and SHA-256 of the local TRX logs](docs/extension-tests.json). Local evidence does not certify CI, an off-host recovery or a clean machine. The HTTP suite persisted two simultaneous resource moves, checked the third scenario version, rejected a duplicate task and rechecked grants on replay. Both published hosts identify the backend source commit. The dashboard browser results above used intercepted responses.
