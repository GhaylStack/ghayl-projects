# Projects release checklist · قائمة تحقق الإصدار

Private draft. No production approval. Count one gate per row below. The [fourteen feature cases](docs/ACCEPTANCE.md) are tracked separately. Older measurements in [test evidence](docs/TEST-EVIDENCE.md) remain historical. The source identity for each run is the revision it actually exercised. Archive and hosted results must be checked against the coordinator manifest for the current head.

- [x] 01 · Local build and tests. Release with warnings as errors, 10 unit, 64 architecture, 35 selected HTTP, dashboard build, lint and [25 browser cases](docs/ENVIRONMENT-ACCEPTANCE.md). Admin code and package inputs unchanged from the previous successful check.
- [x] 02 · Connected journeys. Calendar, capacity, two scenario versions, nested rollups, authorized export, concurrent edits, replay and live grant changes. See [scope and role tests](docs/CLOSURE.md).
- [x] 03 · Upgrade and rollback. Prior 7924d6b Windows archive, populated database, explicit ownership transfer, repeated full migration and grants, preserved operation and writable matched rollback. Reverse schema on populated data remains guarded.
- [x] 04 · Local load. Four concurrent sessions and 1,500 tasks before and after same-host restore. The [local thresholds](docs/CLOSURE.md) do not establish a production capacity guarantee.
- [x] 05 · Private archive verification is recorded per commit in review-packages/windows/local-verification.json. For each replacement bundle require the matching head in the external Windows verification record, archive and per-file hashes, offline handbook search, restricted startup, two migration passes and both API health probes. Without that record this row is open for that bundle.
- [ ] 06 · [Clean Windows installation](docs/ENVIRONMENT-ACCEPTANCE.md). Include packaged client and service operation.
- [ ] 07 · [Clean Linux installation](docs/ENVIRONMENT-ACCEPTANCE.md). Include cold Aspire and Compose startup. A local Docker Desktop run is insufficient.
- [ ] 08 · [Independent host recovery](docs/OFFHOST-RECOVERY.md). Require paired data, files, audit, denial, restart and new write evidence.
- [ ] 09 · [Human accessibility acceptance](docs/ENVIRONMENT-ACCEPTANCE.md). Record the actual reviewer, assistive technology, keyboard and screen reader results for both languages and themes.
- [ ] 10 · [Distribution review](docs/DISTRIBUTION-REVIEW.md). Preserve attribution and reconcile residual image findings, licenses, notices and obligations against final digests.
- [ ] 11 · [Required GitHub Actions](https://github.com/GhaylStack/ghayl-projects/actions) must succeed on the final submitted commit. Confirm runner allocation and every required job.

بقيت ست بوابات خارجية مفتوحة بعد قبول النسخة المحلية السابقة. يعتمد قبول الحزمة الحالية على مطابقة سجل التحقق الخارجي مع الالتزام والبصمة. لا يجيز نجاح الاختبارات المحلية الدمج أو النشر.
