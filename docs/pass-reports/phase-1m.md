# Phase 1-M · Selective accounts and Migration Center

## Results

**Local account tooling is functional. Synthetic rehearsal passed. Real-data rehearsal is awaiting separate authorization and an approved protected pair. Live connectivity and production cutover remain unapproved and unverified.** No existing website accounts entered the rebuild. The original project, its live infrastructure and the primary development database were untouched by the transfer. No real password, recovery message or historical export was used.

The [engine and mapping](../migration.md) records the exact source, target and historical revisions, fields, credential compatibility, authority, dependencies, retention and integration contracts. The [owner guide](../migration-owner.md) covers startup, operator-only export preparation, disaster recovery, review, conflicts, personal sign-in verification and the remaining owner decisions.

The target baseline was cd5b350. Original release 694f31a7 uses Better Auth 1.7.1, PostgreSQL and Drizzle. The destination uses Better Auth 1.7.32 and independent migrations. The [register](../migration-register.md) covers all 455 tables, 1,099 foreign keys, 188 enforced user references and eight additional possible links from the reviewed release. It is source metadata, with no inference about a live deployment. Only selected identity rows, restricted preference and role data and identifier references are in scope. No other category, data, schema or migration history was imported.

Implementation commit 3242b1d introduced the package and registry, review CLI, job tracking, protected routes, reference adapter, illustrated archivist card, account review, verification and rollback. The report commit is available through `git log -1 -- docs/pass-reports/phase-1m.md`.

## Reconciliation

| Exclusive initial outcome | Identities |
| --- | ---: |
| Eligible and successfully introduced | 6 |
| Conflicting identities or providers | 6 |
| Manual review | 4 |
| Missing identity information | 2 |
| Incompatible credential | 2 |
| Invalid relationship | 1 |
| Total | 21 |

No identity disappeared. The initial run had zero prior imports, 15 holds and zero unexpected changes or final write failures. All four destination-only users, credentials, settings, existing Owner and membership survived. A second import found six unchanged and added zero. The protected review retained 25 historical roles, three privileged reviews and 13 ownership references. One orphan provider and one orphan reference were isolated separately. Overlapping issue counters included one username case collision, two email conflicts, one ID conflict, six provider exceptions, three credential exceptions and two missing-information cases. The CLI prints one anonymous outcome and reason per source identity. Real historical credentials were never tested.

Preserve original stable IDs, capitalization, names, provider identity, dates and verification. The original issuer binding and scoped recovery differ from the rebuild. Source-only display edits need approval. Hold incompatible providers, restrictions and Unicode usernames. Preserve references and private preferences without fetching images. Never elevate legacy testers, Admin or G.O.D. accounts automatically. Retain Player defaults and require owner review of prior authority, Campaign responsibilities and missing recovery access.

## Actual checks

All final commands below exited 0 on the Windows review machine.

- `npm run test:transfer` passed five tests for dependency ordering, future category restrictions, permissions, source drift, denied fields, collisions, credential handling, archived and missing records, two-sided edits and authenticated inspection.
- `npm run transfer -- verify` created separate PostgreSQL source and destination databases and roles in one private cluster. The original adapter created synthetic credentials, including a Unicode password. The encrypted account and reference pair passed integrity checks. An incorrect receipt was refused. Dry run preserved the baseline. Forced interruption left no partial account. Repeated import matched all tables and sequences. A verified pre-import archive restored into a fresh isolated database matched the original state. The protected synthetic review mapping was saved outside Git.
- The same run signed in through Chromium using original test credentials and both identifiers, checked all six imported identities plus a destination-only account, spelling, free membership, dashboard, denied Admin, isolation, logout, restart, private development recovery, password change and session revocation.
- `npm run transfer -- test-center` passed actual Owner navigation, Administrator and ordinary page and API rejection, local encrypted inspection, untrusted file refusal, approved file selection, comparison, individual and bulk selection, deferred conflict review, dry run, confirmation, job progress, interruption, reload, retry, verification and history. A safe rollback returned to the original account count. A subsequent change blocked reversal. Recomparison distinguished source edits, destination edits and simultaneous changes. A reviewed source-only name correction succeeded. The imported test account signed in. All eight viewport widths, a tooltip and the optional walkthrough passed.
- `npm run test:phase1` passed account management, staff restrictions, the seven Owner directory animations, eight viewport sizes, cross-browser checks and restarts. `npm run typecheck`, `npm run lint` and `npm run build` passed.

Earlier failures included an unavailable cross-drive module resolution path, a navigation race during recovery, dependency lookup by display name, a missing display username in the source preview, an intentionally disabled tooltip setting in a fixture and type/lint findings. These were corrected and the affected commands rerun. Tests use a disposable app copy with scoped database and role constants and its own secret. No owner's credentials were requested.

## Local screenshots

[Directory](../../artifacts/phase1m/owner-directory.png), [Center](../../artifacts/phase1m/center.png), [reference connection](../../artifacts/phase1m/connection.png), [conflict](../../artifacts/phase1m/conflict.png), [confirmation](../../artifacts/phase1m/confirmation.png), [verification](../../artifacts/phase1m/verified.png), [incremental review](../../artifacts/phase1m/incremental.png), [tour](../../artifacts/phase1m/center-tour.png), [mobile](../../artifacts/phase1m/center-mobile.png), [synthetic profile](../../artifacts/phase1m/synthetic-profile.png) and [membership](../../artifacts/phase1m/synthetic-player.png). Evidence stays local under ignored artifacts.

## Limits and next decisions

Only the current synthetic worker is authorized. Worker history survives a refresh during that lab. A fresh launch is a new lab. The verified encrypted pair, durable crosswalk, owner confirmation and operator review of any privileged mapping are prerequisites for a later real rehearsal. Live source operation would require a separately authorized read-only export endpoint, authenticated HTTPS configuration and release verification. The operator-side Linux socket export has not been run on a real host. The current CI-sized run does not establish production capacity. No live notification, financial action, deployment or traffic change occurred. Future modules require approved schemas and their own integrity and rollback tests.
