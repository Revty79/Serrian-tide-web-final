# Serrian Tide

Independent Windows rebuild in `D:\Serrian-tide-web-final`. The owner selected **Animated Windows** as the permanent dashboard in Pass 4A. Phase 1 adds account management and a permission-controlled Admin directory. Phase 2A opens **The Commons** as In Development. Phase 3 opens **The Heavens** for all active Players.

## Open the rebuild

With local PostgreSQL running, use PowerShell on the configured workstation.

```powershell
Set-Location 'D:\Serrian-tide-web-final'
npm run dev
```

Open the printed **Local** address, normally [127.0.0.1 on port 3100](http://127.0.0.1:3100/). Keep the same host and port throughout the test. Running the command again locates the existing development server. If the preferred port is busy the launcher chooses a free port and leaves other services running. Ctrl+C in the launching terminal stops your copy. To prefer a different port, set `$env:PORT = '3200'` before starting. Use `Remove-Item Env:PORT` to restore the default.

1. Choose **Enter Your Imagination**. Log in with a local development account or choose **Create Account**. Use a separate password. Original website accounts have not been imported. Registration takes you to the protected dashboard.
2. Log out. Sign in with your username or email. Leave **Remember Me** unchecked for a browser-session cookie and 24-hour server limit. Check it for 30 days by default, including restarts on the same port. Session restoration can keep a browser-session cookie. Always log out on shared devices.
3. Choose **Recover** and submit the account email. In a second terminal in this directory run `npm run inbox`. Open the newest HTML message for that address. Choose **Choose a new password** and complete the form within ten minutes. No external email is sent.
4. Return to Login and try the new password. The previous password and earlier sessions should no longer work. Only the newest message is valid. If you refresh the reset form, reopen the email. If ports change, request another link.

The private local inbox is under `%USERPROFILE%\.serrian-tide-web-final\inbox`. Treat messages like passwords and delete them when finished. Only `npm run dev` delivers mail.

## Explore the dashboard

After sign-in, [the dashboard](http://127.0.0.1:3100/dashboard) opens directly to seven large animated scenes on the development server. Use the port printed at startup if it differs. No layout selection or browser reset is needed.

Hover over a card or press Tab to see its action. Select a closed card to see its status. Staff can enter **Admin** from the fourth card. Choose its question mark for details. The pause button stops the scenes and the sky. With reduced motion enabled, the artwork stays still. **Take a Tour** works any time. Use the arrow keys or the on-screen buttons. Escape exits. Invitation choices follow your account.

## Build game content

Choose **The Heavens → Skills → Create Skill**. Enter a name and choose an attribute for an ordinary skill. Save, then use **Add specialization** to create the next level. Open Races or Creatures and expand **Skills & attacks** to link it. Use **Artwork** to upload an illustration or sprite sheet. See the [library guide](docs/library.md).

Run `npm run test:library` for isolated policy and calculation checks. After a build, `npm run test:heavens` records the browser walkthrough.

## Use The Commons

Choose [The Commons](http://127.0.0.1:3100/commons) for community rooms and private conversations. In **People → Members**, find a member and choose **Add friend**. The other account can accept in **Friends**. Private messaging and presence start as friends-only. Open **Privacy** to change these settings. **Admin → Community Management** uses separate community permissions. See the [member and staff guide](docs/community.md).

Run `npm run test:community` for database and policy tests. After a build run `npm run test:commons` for authenticated browser sessions, mobile layouts, delivery and permission changes. Both create their own disposable PostgreSQL instances.

## Manage an account

- Choose **My Account** next to your username. Open My Profile, Account Settings, Membership & Benefits, Security or Personal Preferences. Compare included slots, recurring hosting, storage, grants and dedicated Worlds. Prices are reference values only.
- **Admin → User Management → Inspect** opens another account. Under **Administrative roles**, choose **Assign role**, select the role, give a reason and choose **Review assignment → Confirm change**. Remove an assignment in the same section. To inspect adjustments, open **Activity Logs**.
- **Administrator** is a protected role. Only the **Website Owner** can grant Administrator, define roles or award Ascendant. Administrators can assign eligible custom roles to other accounts. If none qualify, the page explains why. To create one as Owner, use **Admin → Roles & Permissions → Create role**, select Open Admin and the necessary permissions, then review and confirm.
- To deliberately establish the single Website Owner, follow [the one-time local procedure](docs/accounts-and-authority.md#one-time-website-owner-setup). Skip it for ordinary testing.

The [Phase 1 report](docs/pass-reports/phase-1.md) links to local review screenshots. [Pass 4A](docs/pass-reports/pass-4a.md) records the approved design.

## Practice account migration

[Migration Center](docs/migration-owner.md) is reserved for the Website Owner. The operator can start a private synthetic lab with `npm run transfer -- center`. For fully automated review run `npm run test:transfer`, `npm run transfer -- verify` and `npm run transfer -- test-center`. These use disposable databases and the installed reference checkout for synthetic sign-up. No real import is enabled.

## Install and verify

Use Node.js 24 and npm. Stop this project's servers before a fresh `npm ci` on Windows to avoid locked compiler files. Follow [environment configuration](docs/environment.md) for a new checkout. This workstation already has the private settings and migration.

```powershell
npm run db:check
npx playwright install --only-shell chromium firefox webkit
npm run lint
npm run typecheck
npm run test:directory
npm run test:migrations
npm run test:foundation
npm test
npm run test:phase1
npm run test:restart
```

The migration, foundation and Phase 1 suites use PostgreSQL 18 binaries under Program Files and private temporary loopback clusters. Run `npm run test:phase1` after the build. It boots a separate local server with disposable accounts. Leave the build intact until it exits.

`npm test` builds a local production bundle and uses a separate server on port 3102. Keep that test port free. `npm run test:restart` uses the completed build, a temporary port and its own Chromium profile. For manual production-build inspection run `npm run build` then `npm start`. The preview prefers 3101 and declines recovery delivery. These commands deploy nothing.

With the development server running, use a second terminal for the full local recovery and database tests. Replace 3100 if the actual port differs.

```powershell
npm run test:auth
npm run test:dashboard
$env:SERRIAN_PREVIEW_PORT = '3100'
npx playwright test
Remove-Item Env:SERRIAN_PREVIEW_PORT
```

The authentication, dashboard and restart suites create disposable accounts and remove their own fixtures. Rate counters expire on their normal schedule. `npm run art:dashboard` regenerates the committed sheets offline from art/dashboard when authoring changes are approved. Ordinary startup requires no artwork build.

## Project records

- [Phase 2A results and screenshots](docs/pass-reports/phase-2a.md) and [communication services](docs/community.md)

- [Phase 1-M](docs/pass-reports/phase-1m.md), [engine contracts](docs/migration.md), [owner guide](docs/migration-owner.md) and [migration register](docs/migration-register.md)
- [Phase 1 implementation and verification](docs/pass-reports/phase-1.md) and [account, authority and hosting contracts](docs/accounts-and-authority.md)
- [Pass 4A final dashboard](docs/pass-reports/pass-4a.md), [Pass 4 comparison history](docs/pass-reports/pass-4.md) and [contextual guidance](docs/contextual-guidance.md)
- [Pass 3 report and screenshots](docs/pass-reports/pass-3.md)
- [Pass 2 report](docs/pass-reports/pass-2.md) and [Pass 1 report](docs/pass-reports/pass-1.md)
- [Architecture](docs/architecture.md), [environment](docs/environment.md) and [design standards](docs/design-standards.md)
- [Roadmap](docs/rebuild-roadmap.md) and [account preservation](docs/data-migration-requirements.md)
- [Contributor instructions](AGENTS.md)
