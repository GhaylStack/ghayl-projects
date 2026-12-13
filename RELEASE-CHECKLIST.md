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
- [ ] Validate membership changes with distinct live browser accounts, both themes per locale, assistive technology and other target browsers. التحقق من تعدد المستخدمين والعضويات والإتاحة وبقية المتصفحات.
- [ ] Production-shaped load and recovery exercise including object storage, restricted API identity and post-backup writes. اختبار الحمل واستعادة الملفات والبيانات بصلاحيات تشغيل محدودة.
- [ ] Coordinator approval, release and deployment gates. موافقة المنسق وبوابات الإصدار والنشر.

- [ ] Run Projects.Tests and ProjectsWorkspaceHttpTests. Confirm two identical operations return the same committed initiative, changed input returns 409 and a later replay returns the current revision. تقرأ إعادة المحاولة المتزامنة النسخة المحفوظة من المحفظة. يلزم تأكيد التزامن ومنع تكرار السجلات على قاعدة حية.


## Windows review · a59fc3b

- [x] Release build, both clients, scoped tests, authenticated bilingual smoke and isolated database inventory restore. [Evidence](docs/TEST-EVIDENCE.md)
- [ ] Confirm clean-host startup, full P0/P1 journeys, production recovery, off-host recovery, accessibility, performance and CI at the final candidate.
