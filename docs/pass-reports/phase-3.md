# Phase 3 • The Heavens

In Development. Owner visual acceptance remains open. [Starting revisions and comparison](phase-3-comparison.md) and [walkthrough and permission interface](../library.md).

## Checkpoints

| Git | Work |
| --- | --- |
| b735a63 | Reference inventory and baseline |
| bb1263a | Directory, catalog, permissions, skills, construction and 0005-library.sql |
| 366f13f | Races, creatures, HP, artwork and rating guidance |
| 953dd8a | Derived constructor, rules, effects and examples |
| 35a006f | Items, linked equipment and weapon validation |
| cc4091d | Browser walkthrough, mapping, documentation, accessibility and retry fixes |

The guarded check verified serrian_tide_dev_rebuild under serrian_tide_app. Private pre-change archive rebuild-1798606453127.dump verified 29 tables. Migration 0005 applied alone. Recheck had zero pending changes, same one development user and one session. No owner content created. Tested sessions and content used disposable PostgreSQL. No live source database or external publication.

## Real runs

All final runs below exited 0 unless an earlier failure is identified.

- npm run db:check, npm run db:backup, npm run test:migrations, npm run db:migrate and npm run db:check. Fresh and upgrade, idempotence, checksum failure and PostgreSQL restart.
- npm run typecheck, npm run lint, npm run build and npm test. 93 browser tests passed across Chromium, Firefox and WebKit.
- npm run test:directory (2), npm run test:library, npm run test:foundation, npm run test:community and npm run test:transfer (6). Includes a separate consumer after restart, 11 levels, duplicate names, cycles, stale revisions, retry, revocation, immutable history, private denial, official work, sprites and item references.
- npm run transfer -- test-center verified isolated synthetic account review, login and reversal. Actual transfer remains disabled.
- npm run test:phase1 and npm run test:commons passed. npm run test:dashboard passed Chromium and Firefox then exited 1 on WebKit link focus. Explicit keyboard focus fixed it. npm run test:dashboard -- webkit passed.
- npm run art:dashboard and npm run test:heavens. Chromium with GPU disabled, eight requested sizes from 1920×1080 down to 360×800, seven idle and focus actions, reduced motion, tour, inline cancel and return, save and reopen after application restart. No unexpected console errors. Serious and critical axe checks passed on directory and equipment. Review [windows](../../artifacts/heavens/windows-1366.png), [skills](../../artifacts/heavens/branch.png), [race](../../artifacts/heavens/race.png), [derived](../../artifacts/heavens/derived.png), [mobile weapon](../../artifacts/heavens/equipment-360.png) and [recording](../../artifacts/heavens/walkthrough.webm). Logs under artifacts/phase1.
- node --experimental-strip-types artifacts/heavens/compare.mjs matched the actual read-only reference functions on 100 CR examples and 50 canonical skill paths. The large form with base CON 40 had 105 HP. STR 39 failed and STR 40 passed the default live requirement.

Earlier test runs exited 1 for an archive mistaken for a copy, a closed post-restart pool, an identical idle sample, an imprecise select locator and an empty sprite layer requesting missing art. Fixed and repeated. Type errors in narrowed form values and lint errors in imported controls were corrected. Visual inspection found missing polygons and a stretched sprite. Regenerated sheets and constrained the preview.

## Scope and limits

The original authenticated editor was reviewed from checked-in source, without signing into its service or running it on existing data. No matched original browser screenshots. The directory uses the same approved motion and visual assets with newly drawn actions. The rebuild uses grouped fields. It does not reproduce every original shortcut or specialized subeditor. The original spell, special ability and derived editors are adapted directly. Some advanced race and creature transformation, power, container, interaction and attack data uses simpler fields. Variant creation snapshots values and pins its parent. Full behavioral equivalence of all permutations, historical art and advanced conditions remains unverified. No real library transfer, live consequences or Campaign execution. Owner review of the visual presentation and these differences is pending.

The Phase 4 dependency is the server-side catalog and immutable revision contract. Its isolated integration tests pass for every required kind. Recheck them against this checkpoint before attaching Worlds.
