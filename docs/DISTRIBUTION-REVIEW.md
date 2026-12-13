# Distribution review · Projects · 13 December 2026

**Decision recommended: allow isolated internal evaluation only. Hold public distribution and production rollout.** This review covers the selected local images and private archives. It is not a license grant or an exception to release controls.

## Scope and reproducibility

The coordinator record under review-packages/projects-closure/review includes images.json, image-components.csv, image-review.csv, windows-inventory.json and windows-dependencies.csv. Keep these with the private review archives. Use the full digests in that record. Short identifiers below identify the local images tested.

| Image | Digest prefix | Package rows | Unresolved declarations |
| --- | --- | ---: | ---: |
| API | c59329a627ab | 376 | 51 |
| Migrator | cf2c2c715dde | 179 | 14 |
| Dashboard | 5b3fd13a4973 | 74 | 0 |
| Admin | a67e25e1 | 74 | 0 |
| PostgreSQL | f4016103 | 57 | 5 |
| Valkey | d334c659 | 23 | 0 |
| RustFS | 7b5b9c01 | 37 | 0 |
| AWS CLI | bdd40733 | 178 | 0 |
| Mailpit | 16070aa0 | 70 | 53 |

Trivy 0.77.0, scanner image sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36, database updated 2026-12-13 13:00:50 UTC. Scanned docker save streams offline with vulnerability and license scanners, listing all detected packages. Matched image identifiers against the isolated twelve-service deployment. Several services share an image. The inventory distinguishes image digest, configuration digest, compressed layers and filesystem differences. Exported the merged image files from unstarted containers, hashing notice, license and copyright file candidates. A filename match alone does not establish coverage. Deleted content in lower layers and statically linked code require separate review.

## Runtime exposure

The API contained 104 affected package/advisory pairs covering 59 distinct advisories. Trivy classified 95 medium and 9 low with no fixed package version listed in this database. The other eight images had no reported vulnerability matches. The private CSV includes each installed version, source layer, advisory conditions, reference, scanner status, process observation and control recommendation.

During the successful Compose run, 15 shared objects were observed in the API process. Five flagged packages accounted for 19 matches on mapped libraries. The sample is not a trace of every execution path or evidence that the affected function ran.

- libssl3t64 is in the process handling crypto and protocol work. Review affected algorithms, certificate parsing and peer trust for the actual integrations. Keep certificate checks enabled, restrict outbound destinations and avoid unnecessary trust providers.
- libc6, libgcc-s1 and libstdc++6 support native runtime calls. Check whether the affected character conversions, regular expressions and compiler functionality are reachable. Retain bounded inputs, container isolation and the non-root identity.
- libicu78 supports globalization. Validate locale and text lengths at the trust boundary, including multilingual report inputs.
- The remaining 85 findings did not match that process sample. Renderer subprocesses can load font, XML, PDF and graphics libraries later. Restrict external resources, retain sandboxing and process limits, and verify rendering independently before accepting residual risk. Keep host devices and service sockets isolated. Base utilities and package-manager dependencies should be reviewed at image rebuild even when not part of the HTTP path.

## Redistribution conditions

Of 1,068 image rows, 123 lacked a direct declaration after matching application packages to repository notices and NuGet identifiers to the license inventory. Missing declarations include embedded Go modules and operating system packages. Some have candidate copyright files. Zero license filenames in the RustFS and Valkey exports does not establish permission to redistribute them. Resolve the exact binaries, retain corresponding upstream notices and verify source obligations before shipping images. The Windows and source archives do not include these nine Docker image archives.

Check the shipped Windows component record by archive hash. It joins the two actual .deps.json graphs to packages, runtime asset filenames and bundled notices. The dashboard and admin production lockfile counts represent dependency inputs rather than proof that a bundler included every dependency. Retain MIT attribution, font OFLs including Tajawal, Finbuckle provenance, Playwright and Node notices and the full Hangfire license alternatives. Record the chosen Hangfire terms and applicable source or relinking obligations. Obtain independent licensing and security approval for the precise delivery set. Rescan refreshed layers and retest affected operations before retiring findings.
