# Phase 1 · Accounts, memberships, staff and hosting

## Result and scope

The rebuild retains its landing page, unified account panel, Better Auth identities and approved Animated Windows design. My Account is in the signed-in header. Authorized accounts can enter Admin. The other six main destinations remain Coming Soon. The owner supplement supersedes the earlier seven-World and ordinary permanent slot assumptions. No payment, storefront, content system or external service was activated.

An explicit operator request granted the protected Administrator role to one existing development account. A transaction recorded the local operator decision and a read-only follow-up confirmed the assignment, all 14 supported permissions, unchanged Player membership and no Website Owner designation. No account name grants access in application code. No owner was guessed or assigned. No production data, reference database, existing website accounts or live infrastructure were accessed or changed.

## Preliminary review

- The rebuild began at `1150a18`. The review covered contributor instructions, architecture, environment, design, guidance, earlier reports, current migrations, registration, login, recovery, server sessions, directory and shared controls. Keep the versioned authentication baseline and reusable card renderer.
- Original website `0bca5f67` uses Better Auth, immutable usernames, Drizzle and a multi-row legacy role model with automatic player assignment. Its account administration checks staff authority and writes assignments transactionally. Permanent deletion was excluded. Catalog authorship, canonical status and visibility preferences are distinct. World owner, editor, viewer and review scopes, Campaign creator and player associations and separate character control demonstrate why one account field cannot represent all authority.
- STActual `7344e2a` used a single role, historical World allowances of 3, 6 and 12 plus privileged unlimited access, role-dependent publishing and profile artwork preferences. Its Admin console and profile informed the workflow. The historical limits and automatic privilege assumptions were discarded. Both references were read only.

## Delivered milestones

| Milestone | Implementation and evidence |
| --- | --- |
| 1A | Guarded PostgreSQL changes, independent backups and migrations, active profile and session checks, sign-in timing and retained credentials. |
| 1B | Four configurable plans, source-labeled terms, cancellation, expiration, history and return to Player. |
| 1C | Shared slot calculations and locked writes, recurring hosting, integer storage, manual grants and dedicated licenses. |
| 1D | Protected singleton owner, Administrator, editable custom roles, live permissions, constrained delegation and contextual policy functions. |
| 1E | Profile with portrait preview, replacement and removal, private settings, benefits, other-session revocation, password change, recovery and account-backed preferences. |
| 1F | Six animated staff destinations with paginated inspection, role and plan editors, allowance controls, activity search and real aggregate counts. |
| 1G | Content authority functions, license restrictions and commercial cost categories. Future ownership integration and commercial processing remain separate. |
| 1H | Account-aware invitations, hints, mobile help, keyboard tours, reduced motion, replay, permission-filtered steps and impact review. |
| 1I | Isolated PostgreSQL, real browser, restart, migration, access, concurrency and regression verification below. |
| 1J | Updated README, contributor guidance, architecture, environment, migration requirements, design, help, roadmap, operating guide and report. |

## Database and preservation

The loopback target was `serrian_tide_dev_rebuild` under login and database owner `serrian_tide_app`. The original authentication environment and independent signing secret stayed private. Two `npm run db:backup` runs produced the following protected archives under the local profile's .serrian-tide-web-final/backups directory. Each passed table-data inventory and full archive decoding to NUL. This was not a restore of development data.

| Before | File | Tables | Bytes | SHA-256 |
| --- | --- | ---: | ---: | --- |
| 0002 | rebuild-1798598177633.dump | 6 | 14,121 | 551c9f0d3467067a41f85d333f61c24338bbfe82d2adad1f5cadef926b5fab7b |
| 0003 | rebuild-1798599522542.dump | 15 | 44,206 | 8ad6e27fddbefafe7e9c1f8a8c4cac95ce42e04b5a0972d718c453c498e35225 |

`npm run db:migrate` applied 0002-foundation and 0003-hosting. The former backfilled profiles and free terms and added membership, staff, owner request, exception grant and audit records with constraints and indexes. The latter added prices, storage, products, hosting terms and immutable license bindings without converting existing grants. Unchanged reruns applied nothing. Account identity and credential comparisons were performed privately. The final read-only `npm run db:check` reported 21 relations, verified checksums, zero pending migrations or Better Auth issues, one existing account and its credential provider. Disposable authentication and directory fixtures were removed.

## Decisions and operations

The [operating guide](../accounts-and-authority.md) contains the [full permission matrix](../accounts-and-authority.md#final-permission-matrix), [owner procedure](../accounts-and-authority.md#one-time-website-owner-setup), [membership definitions and calculations](../accounts-and-authority.md#plans-terms-and-hosting), authority limits, commercial distinctions and six integration examples. Player, G.O.D., Creator and Ascendant initially offer 1/0/2 GB, 3/1/10 GB, 7/3/25 GB and unlimited/9/50 GB respectively in Campaign, personal World and storage order. All allow unlimited participation. G.O.D. is $4.99 monthly or $49.99 annually and Creator is $9.99 monthly or $99.99 annually. Player is free. Ascendant is complimentary lifetime by Owner grant. Creator and Ascendant permit publishing review of authorized work.

One additional Campaign, personal World or 5 GB package is $2.99, $4.99 or $0.99 monthly respectively. Prices use USD cents. One GB is a billion bytes. Creator with three storage packages reaches 40 GB. Five permanent purchased editions do not consume a Creator's three personal slots and retain dedicated hosting on downgrade. A shared baseline with private modifications, expense breakdown and the creator cost-recovery objective are future contracts. No annual add-on rates or fixed commission were invented.

## Start and review

```powershell
Set-Location 'D:\Serrian-tide-web-final'
npm run db:check
npm run dev
```

Use the printed loopback URL, normally [port 3100](http://127.0.0.1:3100/). The launcher reuses an active instance or chooses a free port. Sign in, use My Account, then open Admin with an authorized account. Choose User Management, Inspect on another disposable account and review Administrative roles. Administrator may assign existing eligible custom roles. Only the Website Owner can define them or assign Administrator. The Owner setup in Account Settings requires current password confirmation, a live session and `npm run owner:assign` within ten minutes. Use only the intended account and the guide above. This is unnecessary for running tests.

## Local review evidence

[Open the screenshot gallery](../../artifacts/phase1/review.html) on the review workstation. The gallery uses isolated fixtures. Screenshots and diagnostics remain outside Git. Build and run `npm run test:phase1` to regenerate the main collection.

- [Profile](../../artifacts/phase1/profile.png), [settings](../../artifacts/phase1/settings.png), [security](../../artifacts/phase1/security.png), [preferences](../../artifacts/phase1/preferences.png), [membership](../../artifacts/phase1/benefits.png), [hosting and licenses](../../artifacts/phase1/creator-hosting.png)
- [Staff entry](../../artifacts/phase1/staff-dashboard.png), [Admin](../../artifacts/phase1/admin.png), [search](../../artifacts/phase1/users.png), [account detail](../../artifacts/phase1/detail.png), [roles](../../artifacts/phase1/roles.png), [editor](../../artifacts/phase1/role-editor.png), [assigning a role](../../artifacts/phase1/assign-role.png)
- [Membership management](../../artifacts/phase1/plans.png), [allowances](../../artifacts/phase1/allowance-detail.png), [activity](../../artifacts/phase1/activity.png), [overview](../../artifacts/phase1/overview.png), [mobile review](../../artifacts/phase1/mobile-confirm.png), [mobile tour](../../artifacts/phase1/user-tour-360.png)

## Verification

All final runs below exited 0. The eight viewport pairs were 1920×1080, 1600×900, 1366×768, 1280×720, 1024×768, 768×1024, 390×844 and 360×800.

| Command | Observed result |
| --- | --- |
| npm run test:migrations | Fresh and upgraded private PostgreSQL clusters, idempotence, retained user and permanent grant, checksum rejection and restart passed. |
| npm run test:foundation | Eight groups passed. Includes exact bootstrap and repeat refusal, pending restrictions, suspended and disabled states, role combination, removal and retirement, protected targets, self-grant and stale review denial, four revised tiers, complimentary expiry, multiple hosting units on Player, unchanged add-ons across plan changes, separate cancellation and expiry, audited corrections, duplicate rejection and storage reduction. |
| npm run test:directory | Both ordering and access policy tests passed. |
| npm run test:auth | Nine groups passed for guards, registration, concurrent collisions, username and email, rate limits, isolation, recovery, reset, expiry, revocation, Back and logout. No real password was used. |
| npm run test:dashboard | Chromium, Firefox and WebKit passed all sizes, seven scenes, animations, guidance, rejected layout preference, controls and logout. |
| npm test | Production build succeeded. All 93 Playwright cases passed across three engines. |
| $env:SERRIAN_PREVIEW_PORT='3100' followed by npx playwright test | All nine local preview tests passed. |
| npm run test:restart | Application restart, remembered Chromium restart, prior account sign-in, disabled production inbox and console checks passed. |
| npm run test:phase1 | Production bundle on disposable loopback PostgreSQL. All flows below passed. |
| npm run lint, npm run typecheck, npm run build | ESLint with zero warnings, route types, TypeScript and build passed. |

The foundation suite exercised the 2/4 → 3/6 → 5/10 → 2/4 permanent exception example, unlimited hosting, exactly one successful creation in eight competing test attempts, preserved over-limit resources and capacity restoration. It verified integer storage, free Player add-ons, independent expiration, 25 + 15 GB, a fractional complimentary storage grant, physical deduplication, official exemptions, five dedicated purchase fixtures, edition immutability, duplicate rejection, downgrade survival and restart. No synthetic usage was presented as real.

The full Chromium flow exercised registration, request and isolated Owner assignment, profile isolation, invalid artwork, preview, replacement and removal, preferences, session ending and password changes. It inspected all six staff animation cycles, searched a long username, handled no matches, granted and reversed benefits, selected Creator, verified 40 GB and a dedicated license, created and removed a restricted role, denied direct escalation and unauthorized fields, suspended and restored access, edited plan benefits and rates, and checked activity filtering and current totals. It tested Administrator delegation of a custom role and rejection of a protected assignment. The profile, portrait, membership, preferences, effective slots and login were checked after both server and PostgreSQL restarts.

Thirteen account and staff presentations were checked at eight sizes, with mobile keyboard tours, focus return, touch help, tooltip dismissal, confirmation geometry and long strings. Automated axe checks covered the profile, role editor, account detail and Admin directory. Firefox and WebKit also opened membership, Admin and user management at 390×844 with reduced motion. The main flow monitored console errors, runtime errors and failed responses. This was browser automation, not physical device or assistive-technology certification.

## Corrections, limits and next decisions

- Early fixture runs exposed Windows initdb password-input and pg_ctl output-handle issues. The harness now uses a short-lived private file, removes it and waits for its own database processes. Automatic approval review rejected a combined cleanup and migration command as blocked by policy. The early disposable cluster was stopped and its synthetic directory was left under the user Temp folder as serrian-phase1-tu6PaI. The separate guarded migration succeeded. Later fixtures clean up their own directories.
- Corrected invitation persistence during immediate reload, an invalid live-heading role, an internal link lint error, ambiguous form locators, the restored biography selector and a keyboard focus test. Added explicit role guidance when no assignment is available, mobile screenshots and readable UTC confirmations. Final successful runs supersede those failures.
- The source supplement replaces ordinary permanent purchases with recurring terms. Permanent administrative exceptions and dedicated licenses remain independent. The requested local Administrator assignment was the only operator exception to normal Owner delegation. No permanent operator bypass was added.
- Real email delivery, verification transitions, identifier changes, owner transfer, billing, publication, hosting service integration, actual Campaign and World counts, retention, export, archival and modification charging are deferred. Only saved profile artwork is measured. No revenue or invented usage is shown.
- A separate migration rehearsal can build on stable IDs, protected roles and free defaults. See the [preservation checklist](../data-migration-requirements.md). Identity conflicts, credential exceptions, legacy staff and Campaign mapping and retained asset access need review. No import or cutover occurred in Phase 1. Production readiness and owner acceptance remain open.

## Independent Git checkpoints

- `2a3b64f` account schema, versioned migration checks and backup.
- `2ab71d4` authority, context and entitlement services.
- `2641880` revised rates, pooled storage, hosting terms and licenses.
- `34be093` profile, administration, artwork, dashboard and account integration.
- `479a6f2` supplemental controls, role guidance, authorization tests, gallery and integrated browser verification.

The documentation checkpoint follows these commits. Use `git log -1 -- docs/pass-reports/phase-1.md` to retrieve its ID. The dedicated rebuild repository is the only publication target. No release or deployment is included.
