# Pass 3 · Functional authentication

December 29, 2026 · Technical checks complete · Paused for owner testing

Run `npm run dev` in `D:\Serrian-tide-web-final` and open the printed Local URL. The [README](../../README.md) includes the full PowerShell procedure. The current workstation already has the guarded database and independent signing secret. Pass 2 is preserved in local commit `6331b74`. Find this implementation with `git log -1 --oneline --grep="Implement Pass 3"` on the independent main branch. No remote is configured. No push or deployment occurred.

## What changed

The approved landing page still opens the unified account interface. The preview banner and simulated success, failure and recovery paths are gone. The tabs, brand, artwork, type, gold controls, keyboard navigation, Help and single-line Show and Hide controls remain. The original display name field is retained separately from the permanent username.

Registration validates and persists a new account, leaves email unverified, starts a browser session and opens /dashboard. Logging in by either username or email accesses the same identity. Username rules remain 3–30 ASCII letters, digits, periods or underscores. Passwords require 8–128 characters and matching confirmation on creation and reset. The server normalizes identifiers, rate limits attempts and forwards only approved results and cookie headers. Stable IDs, database uniqueness and provider relationships protect against duplicate accounts.

The temporary protected page shows only the existing brand, a welcome containing the username and Logout. No roles, elevated defaults, campaign access, actual dashboard, other systems or later pass were added. [Architecture](../architecture.md) documents the server boundary, session checks, request controls and separation of future scoped permissions.

## Evidence on the review machine

| View | Desktop | Phone viewport |
| --- | --- | --- |
| Authenticated access | [1366 × 768](../../artifacts/pass-3/welcome-1366.png) | [360 × 800](../../artifacts/pass-3/welcome-360.png) |
| Login | [Desktop](../../artifacts/pass-3/forms/1366x768-login.png) | [Mobile](../../artifacts/pass-3/forms/360x800-login.png) |
| Create Account | [Desktop](../../artifacts/pass-3/forms/1366x768-create.png) | [Mobile](../../artifacts/pass-3/forms/360x800-create.png) |
| Recover | [Desktop](../../artifacts/pass-3/forms/1366x768-recover.png) | [Mobile](../../artifacts/pass-3/forms/360x800-recover.png) |

All three tabs were captured at the eight standard sizes under ignored artifacts/pass-3/forms. Only disposable identities appear in welcome captures. Authentication traces and automatic failure screenshots are off to protect credentials.

## Database and configuration

Read-only preflight confirmed loopback PostgreSQL, database `serrian_tide_dev_rebuild`, login and owner `serrian_tide_app`, public schema usage and creation rights, connection permission and zero user relations. The existing database setting was preserved. A new 48-byte random signing secret was generated in the ignored local environment. No original website settings or secrets were copied into the application.

The migration planner identified four missing core tables. The reviewed file 0001-auth.sql creates user, account, session and verification, plus auth_rate_limit and auth_migration for throttling and version integrity. The first guarded run committed successfully. Subsequent runs verified the checksum, made no changes and reported zero outstanding framework changes. The final read-only check found six relations, zero users, provider records, sessions and verifications. The 21 initial disposable identities from probes and repeated runs were reconciled by exact QA signatures. Subsequent runs remove only their generated accounts, sessions, links and matching inbox files. Owner accounts were untouched. Throttle entries expire normally.

See [environment configuration](../environment.md) for setup, safeguards, variables and production requirements. The original repository at 59408b2a was used read-only. No production database connection, account import, production record access, original website change, deployment or external email occurred.

## Owner verification

1. Create a separate test account, refresh the welcome page and log out. Back and direct /dashboard entry should require sign-in. Try username and email in turn.
2. Unchecked Remember Me and registration use a browser-session cookie with a fixed 24-hour server limit. Browser restoration can retain the cookie. Remembered sessions last 30 days by default on the same origin. Sign out on shared devices.
3. In development submit Recover. Run `npm run inbox` in another project terminal. Open the newest HTML message for that address and select **Choose a new password**. The local link lasts ten minutes, is single-use and is superseded by a newer request. The email stays in the local Windows profile. Keep it private.
4. Reset the password and return to Login. Previously signed-in sessions lose access. A fresh sign-in should accept only the new password. On refresh, reopen the original message if still valid.

## Verification results

| Command or check | Result |
| --- | --- |
| npm install with exact versions, npm ls --all, npm audit | Passed. Better Auth 1.7.32, pg 8.23.1, server-only 0.0.1, @types/pg 8.23.1. Zero audit findings at verification. |
| npm run db:check and npm run db:migrate | Clean apply and no-op reruns passed. Mismatched configuration refused before creating a connection. |
| npm run lint and npm run typecheck | Exit 0 with zero lint warnings. Next route generation and strict TypeScript passed. |
| npm test | Exit 0. Next.js 16.5.3 production build succeeded. All 93 browser tests passed in 1.3 minutes across Chromium, Firefox and WebKit. |
| SERRIAN_PREVIEW_PORT set to 3100, then npx playwright test | Exit 0. Nine live development checks passed across the same engines including pending submission, generic recovery and rejection of preview URLs. |
| npm run test:auth | Exit 0. Nine groups passed against the running dev server and database using Chromium and direct same-origin requests. |
| npm run test:restart | Exit 0. Restarted a dedicated local production-build process on the same port. Existing session survived. Restarted a separate Chromium profile, verified Remember Me, signed in again using the earlier account, then verified development mail delivery was disabled. The owner's live dev server stayed running. |
| Console, network, Git and bundle checks | No unexpected browser errors in passing tests. Checked 18 production and 124 development static files, the dev log and eight verification logs for configured credential literals and complete recovery links. No matches. Git ignores .env.local. |

Database-backed coverage included server validation and confirmation, case-insensitive conflicts, simultaneous duplicate creation with one user, one provider and one session, wrong password and unknown identity parity, Enter submission, throttling, cookie properties, invalid cookies, expiration, logout, second-tab invalidation, Back and direct route protection. Two accounts stayed isolated and had no role or admin fields. Local email retrieval, invalid, superseded, expired and replayed links, old and new passwords and revocation of previous sessions were verified. Regression checks included the eight screen sizes, touch emulation, tooltips, keyboard history and automated accessibility checks.

Earlier checks exposed a logout broadcast racing its own navigation, a same-document recovery link that did not remount the form and a restart attempt using the prior build. The logout sender now uses the listening channel, new recovery fragments reload the form, and restart verification used the rebuilt application. Test corrections scoped the welcome controls to the page and created an explicit multi-page browser context. Earlier type and lint errors were resolved. The final checks above exited successfully.

## Changed files

- Added src/server/{auth,database,inbox,limit,schema}.ts, src/app/api/account/route.ts, src/app/dashboard/{page,logout}.tsx, migrations/0001-auth.sql and scripts/{db,inbox}.mjs.
- Updated src/app/login/{account-form,account-panel,page}.tsx, account-service.ts, validation.ts and account.module.css, plus src/help/guides.ts and page-help.tsx.
- Updated package.json, package-lock.json, .env.example and playwright.config.ts. The private .env.local remains untracked.
- Added tests/{auth,fixtures,restart}.mjs. Updated tests/account.preview.ts, account.spec.ts, browser.ts and landing.spec.ts.
- Updated README.md, AGENTS.md, docs/architecture.md, data-migration-requirements.md and rebuild-roadmap.md. Added docs/environment.md and this report.

## Limitations and stop

[Migration findings](../data-migration-requirements.md) include preservation of IDs, credentials, original dates, authorization and ownership. Synthetic hash tests passed in both directions between the installed Better Auth releases. Historical data compatibility still requires authorized rehearsal, including issuer mapping and identity conflicts. Original profile recovery codes need an owner-approved transition.

Verification is local. Physical devices, screen readers, third-party password managers, HTTPS deployment, external mail, production migration and a security audit remain unverified. Email verification enforcement is off. No production services were configured. The owner will test authentication and decide on the actual dashboard design. Development stops here.
