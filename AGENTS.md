# Serrian Tide rebuild

Work in this independent project only. The existing Revty79/serrian-tide-website is a read-only behavioral and visual reference. Preserve its code, assets, development work, credentials, databases, deployment configuration and services. Never push this project to that repository or depend on its files at runtime.

## Owner boundaries

- Pass 3 is complete. Development is paused for owner testing and dashboard design. Wait for explicit authorization before further work. A roadmap entry grants no implementation or release authority.
- Preserve the approved landing and account interface. The protected /dashboard route has branding, welcome and logout only. Do not add layouts, roles, gameplay, account imports, verification delivery, external mail or deployment.
- The only development database is `serrian_tide_dev_rebuild`, owned by `serrian_tide_app`. Read [environment settings](docs/environment.md) first. Use the guarded `npm run db:check` and reviewed `npm run db:migrate` only within authorized work. Never connect to production, reset a database, modify owner accounts during tests or import production sessions.
- Preserve the independent secret and private `.env.local`. Keep `.env.example` placeholder-only. Never print credentials, recovery links or full connection strings. Keep the development inbox outside the public app. Never expose raw framework responses or bypass server-side checks.
- Preserve every production identity and ownership link. Read [migration requirements](docs/data-migration-requirements.md) before any data planning. Do not invent a replacement schema or settle unresolved game rules.

## Implementation and verification

- Read the [roadmap](docs/rebuild-roadmap.md), [architecture](docs/architecture.md), [design standards](docs/design-standards.md) and latest report. Consult the matching Next.js guides in `node_modules/next/dist/docs/` for framework changes.
- Confirm the real route and effective design in the reference. Rebuild only the approved section. Prefer simple shared components, static rendering where appropriate, named design tokens and small client boundaries. Carry over only needed authorized artwork. Avoid unrelated dependencies and future feature shells.
- Every major view and window needs contextual help, except the owner's minimal temporary welcome page. Include the purpose of unfamiliar controls, reasons for disabled states, a touch path and usable keyboard focus. Preserve scroll access, motion preferences and ordinary-computer performance.
- Verify real browser behavior and compare matched screenshots at the eight standard sizes. Run lint, TypeScript, automated tests and a production build. Inspect console, loaded assets, keyboard interaction and accessibility. Record actual exit codes, failures, corrections, limitations and owner decisions. Keep local evidence under ignored `artifacts/`.
- Keep README and permanent docs current. Add a report under `docs/pass-reports/` per pass. Keep local commits independent, preserve unrelated work and stop for owner review. No deployment or later pass is implied.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
