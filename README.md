# Serrian Tide

Independent Windows rebuild in `D:\Serrian-tide-web-final`. Pass 4 adds two dashboard layouts for owner review. All seven destinations are Coming Soon. Development is paused until the owner selects a direction.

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

## Compare the dashboards

Use **Dev preview** on /dashboard in the running development app. **A — Illustrations** is the default. **B — Animated Windows** opens up each scene. Switch as often as you like without signing in again. The choice stays in this browser at this address. Both use the same seven illustrations.

Hover over a card or press Tab to see its action. Select it to see why it’s closed. Choose its question mark for details. The pause button stops the scenes and the sky. With reduced motion enabled, the artwork stays still. **Take a Tour** works any time. Use the arrow keys or the on-screen buttons. Escape exits. The first invitation can be dismissed separately for each account on this device.

Open the [local visual comparison](artifacts/pass-4/comparison.html) on the review workstation for all sixteen screenshots, guidance examples and two short recordings. The production build omits the comparison and has no destination access grants yet.

## Install and verify

Use Node.js 24 and npm. Stop this project's servers before a fresh `npm ci` on Windows to avoid locked compiler files. Follow [environment configuration](docs/environment.md) for a new checkout. This workstation already has the private settings and migration.

```powershell
npm run db:check
npm run db:migrate
npm run db:check
npx playwright install --only-shell chromium firefox webkit
npm run lint
npm run typecheck
npm run test:directory
npm test
npm run test:restart
```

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

- [Pass 4 report and evidence](docs/pass-reports/pass-4.md) and [contextual guidance](docs/contextual-guidance.md)
- [Pass 3 report and screenshots](docs/pass-reports/pass-3.md)
- [Pass 2 report](docs/pass-reports/pass-2.md) and [Pass 1 report](docs/pass-reports/pass-1.md)
- [Architecture](docs/architecture.md), [environment](docs/environment.md) and [design standards](docs/design-standards.md)
- [Roadmap](docs/rebuild-roadmap.md) and [account preservation](docs/data-migration-requirements.md)
- [Contributor instructions](AGENTS.md)
