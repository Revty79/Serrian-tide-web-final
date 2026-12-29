# Serrian Tide

This is the independent website rebuild in `D:\Serrian-tide-web-final`. Pass 2 unifies the three account forms. The original website remains separate.

## Open the rebuild

Use Node.js 24 and npm. From PowerShell, run

```powershell
Set-Location 'D:\Serrian-tide-web-final'
npm run dev
```

Open the **Local** URL in the terminal. The default is [127.0.0.1 on port 3100](http://127.0.0.1:3100/). Keep that terminal open while editing. The page updates as you save. Run the command again to find the running server. If something else has taken the port, the launcher asks Windows for a free one. It leaves other servers running. Use Ctrl+C in the launching terminal to stop your copy.

On a fresh checkout run `npm ci` before starting. Stop this project's running servers before reinstalling packages because Windows can lock native compiler files. To prefer another port for the current PowerShell session, set `$env:PORT = '3200'` before launching. Run `Remove-Item Env:PORT` to return to the defaults.

**Enter Your Imagination** opens Login. Use the Create Account and Recover tabs or go straight there from landing Help. Use sample details only. Development simulates outcomes and the production build declines submissions. **Help with this page** explains the options, searches this page's topics and lets you pause the moving background.

## Check the project

```powershell
npx playwright install --only-shell chromium firefox webkit
npm run lint
npm run typecheck
npm test
```

`npm test` builds a fresh production bundle and runs Playwright against an isolated server on loopback port 3102. This port must be free for tests so that they never exercise another app. To inspect a local production build yourself, run `npm run build` and then `npm start`. The preview prefers port 3101 and also falls back to a free port. These commands do not deploy anything.

## Local settings

The landing page, build and tests work without secrets. This workstation has a separate, Git-ignored `.env.local` for the owner's development database. The only setting is server-side `DATABASE_URL`. The allowed database is `serrian_tide_dev_rebuild` with login and owner `serrian_tide_app` on local PostgreSQL. The application has no database client or database calls.

For another workstation use the placeholder in `.env.example` and supply private development settings locally. Keep passwords and connection details out of source control, browser code, screenshots and logs. Never use a production connection. Generate a new, independent authentication secret when authentication is implemented.

## Project records

- [Pass 2 report](docs/pass-reports/pass-2.md) and [account comparison](artifacts/pass-2/comparison.html)
- [Pass 1 report](docs/pass-reports/pass-1.md) and [local visual comparison](artifacts/pass-1/comparison.html) on the review machine
- [Architecture](docs/architecture.md) and [design standards](docs/design-standards.md)
- [Roadmap and open decisions](docs/rebuild-roadmap.md)
- [Account and data preservation](docs/data-migration-requirements.md)
- [Instructions for future contributors](AGENTS.md)
