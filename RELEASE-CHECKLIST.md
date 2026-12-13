# Release checks · قائمة التحقق

**Private draft • مسودة خاصة** — 2026-12-13 · [Evidence / الأدلة](docs/TEST-EVIDENCE.md)

- [x] Pinned detached source and original notices, including Tajawal OFL. توليد المصدر وحفظ الإشعارات والرخص.
- [x] Review official OpenProject, Asana and Jira documentation. مراجعة مصادر المنافسين الرسمية.
- [x] Release build, architecture, product, identity, HTTP, files, sessions and health checks on Linux. البناء والاختبارات المحددة على لينكس.
- [x] API tenant and unit denial, grant revocation, stale writes, same-operation replay, real PostgreSQL race, cycles and blocked completion. اختبار العزل وسحب المنح والتزامن ومنع الحلقات.
- [x] Chromium Arabic RTL dark and English LTR light at 390 px, keyboard timeline, filter, revocation and export. سيناريو حي يشمل تقارير المخاطر بعد الإتمام.
- [x] Clean schema, upgrade from initial schema, repeat, restart, isolated PostgreSQL backup restoration and row reconciliation. الترحيل وإعادة التشغيل والاستعادة ومطابقة البيانات.
- [x] npm and NuGet advisory checks. Rebuild handbook and verify local links. مراجعة التبعيات وإعادة بناء الدليل وفحص الروابط.
- [ ] Full Aspire cold start on Linux. Resolve verified APKINDEX TLS in Docker first. تشغيل الحزمة كاملة على لينكس بعد إصلاح اتصال Docker.
- [ ] Clean Windows preflight and Docker runtime. اختبار التشغيل الأولي والكامل على ويندوز.
- [ ] CI for approved candidate SHA, container security scans and license review for distribution. التحقق الآلي وفحص الصور ومراجعة التراخيص.
- [x] Distinct live browser accounts, membership and grant changes, both themes in each locale. التحقق من الحسابات وتبدّل الصلاحيات والسمات.
- [ ] Complete assistive technology and additional browser checks. فحص تقنيات الإتاحة والمتصفحات الأخرى.
- [ ] Production-shaped load and recovery exercise including object storage, restricted API identity and post-backup writes. اختبار الحمل واستعادة الملفات والبيانات بصلاحيات تشغيل محدودة.
- [ ] Coordinator approval, release and deployment gates. موافقة المنسق وبوابات الإصدار والنشر.

- [x] Matching concurrent retries returned the same initiative, changed input conflicted, and a later retry returned the current revision. تأكد منع التكرار وعرض المراجعة الحالية.


## Windows review · a59fc3b

- [x] Release build, both clients, scoped tests, authenticated bilingual smoke and isolated database inventory restore. [Evidence](docs/TEST-EVIDENCE.md)
- [ ] Confirm clean-host startup, full P0/P1 journeys, production recovery, off-host recovery, accessibility, performance and CI at the final candidate.


## Scoped acceptance · 58e04aa

- [x] [Ten product criteria](docs/ACCEPTANCE.md), 4 unit, 64 architecture and 16 HTTP tests, three intercepted browser cases and two live product journeys.
- [x] [Same-instance recovery](docs/TEST-EVIDENCE.md#capacity-and-database-recovery) at the 1,500-task cap with denial, audit digests, rejection of overflow and next write.
- [x] [6ed4803 authorization and navigation recheck](docs/TEST-EVIDENCE.md#queued-authorization-and-theme-regressions) passed queued revocation, inactive owner, duplicate replay, theme cache and both live journeys.
- [ ] Recheck the final integrated candidate. Independent operations, accessibility, CI and deployment gates above remain open.

- [x] Populated rollback impact and same-host database and object-store restore with tenant denials at da717dc. [Evidence](docs/TEST-EVIDENCE.md)
- [ ] Verify independent-host recovery and the exact reviewed commit in CI.

- [x] Both client builds and lint exited 0 at 1e96d29. All 40 primary button color and focus states passed. [Details](docs/TEST-EVIDENCE.md)

## Expanded Projects review · 17b14d3

- [x] [14 local criteria](docs/ACCEPTANCE.md) including the owner-selected forecasting scope.
- [x] [Release build, focused tests, connected journeys, prior-version upgrade, rollback and local load](docs/CLOSURE.md).
- [ ] Verify the final private package against its external manifest. Record the result in MASTER-PROGRESS.md.
- [ ] Clean Windows and clean Linux cold starts, independent paired restore, human accessibility, distribution review and required CI. Track each separately in the coordinator record.
