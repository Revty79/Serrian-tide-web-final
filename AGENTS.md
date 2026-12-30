# Serrian Tide rebuild

Work in this independent project only. The existing Revty79/serrian-tide-website is a read-only behavioral and visual reference. Preserve its code, assets, development work, credentials, databases, deployment configuration and services. Never push this project to that repository or depend on its files at runtime.

## Owner boundaries

- Phase 3 opens personal game libraries to all active Players. Use the [catalog contract](docs/library.md). Preserve private ownership, immutable revisions, pinned assets, storage accounting and explicit access. Never use the owner’s catalog as a fixture.

- Phase 2A ends with [The Commons](docs/community.md) In Development. Keep conversation scopes, author identity, direct participants, private reports, blocks and staff permissions enforced on the server. Use isolated synthetic multiplayer fixtures. Historical transfer, a walkable environment, Campaigns and Sessions require separate approval.
- Phase 1-M permits the isolated synthetic account rehearsal and Owner-only Migration Center. Preserve [the separate worker and source rules](docs/migration.md). Never use the website development database for migration tests. No real account import, live source connection, future category migration, billing or deployment is implied. Treat STActual as read-only too.
- Preserve the approved landing and account interface, real server session checks and logout. Keep the seven ordered cards, large environments, responsive proportions and interactive behavior. The Heavens and The Commons are In Development. Admin requires staff access. The development visibility override grants no access. Never infer access from a badge, visible card, account name or local preference.
- The only development database is `serrian_tide_dev_rebuild`, owned by `serrian_tide_app`. Read [environment settings](docs/environment.md) first. Use the guarded `npm run db:check`, verified `npm run db:backup` and reviewed `npm run db:migrate` only within authorized work. Never connect to production, reset a database, modify owner accounts during tests or import production sessions.
- Preserve the independent secret and private `.env.local`. Keep `.env.example` placeholder-only. Never print credentials, recovery links or full connection strings. Keep the development inbox outside the public app. Never expose raw framework responses or bypass server-side checks.
- Read [account authority and hosting](docs/accounts-and-authority.md) before extending protected routes. Resolve fresh server permissions and scoped resource rights. Keep membership, dedicated licenses, recurring hosting, staff and ownership separate. Never bootstrap a real owner in tests.
- Preserve every production identity and ownership link. Read [migration requirements](docs/data-migration-requirements.md) before any data planning. Do not invent a replacement schema or settle unresolved game rules.

## Implementation and verification

- Read the [roadmap](docs/rebuild-roadmap.md), [architecture](docs/architecture.md), [design standards](docs/design-standards.md) and latest report. Consult the matching Next.js guides in `node_modules/next/dist/docs/` for framework changes.
- Confirm the real route and effective design in the reference. Rebuild only the approved section. Prefer simple shared components, static rendering where appropriate, named design tokens and small client boundaries. Carry over only needed authorized artwork. Avoid unrelated dependencies and future feature shells.
- Every major view and window needs [contextual help](docs/contextual-guidance.md). Include the purpose of unfamiliar controls, reasons for disabled states, a touch path and usable keyboard focus. Preserve scroll access, motion preferences and ordinary-computer performance.
- Maintain art/dashboard/sources/credits.json with its source sheets. Use the offline artwork builder for approved asset changes. Keep the shared playback clock and verify actual frames, keyboard and touch behavior, hidden tabs, tour placement and motion settings. See [Pass 4A](docs/pass-reports/pass-4a.md) for the approved dashboard and verification.
- Verify real browser behavior and compare matched screenshots at the eight standard sizes. Run lint, TypeScript, automated tests and a production build. Inspect console, loaded assets, keyboard interaction and accessibility. Record actual exit codes, failures, corrections, limitations and owner decisions. Keep local evidence under ignored `artifacts/`.
- Keep README and permanent docs current. Add a report under `docs/pass-reports/` per pass. Keep local commits independent, preserve unrelated work and stop for owner review. No deployment or later pass is implied.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
