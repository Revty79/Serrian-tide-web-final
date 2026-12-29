# Serrian Tide rebuild

Work in this independent project only. The existing Revty79/serrian-tide-website is a read-only behavioral and visual reference. Preserve its code, assets, development work, credentials, databases, deployment configuration and services. Never push this project to that repository or depend on its files at runtime.

## Owner boundaries

- Pass 1 stops at the verified landing page and foundation. The owner reviews the result and authorizes subsequent passes. A roadmap entry grants no implementation or release authority.
- Keep authentication, account writes, schemas, migrations, data imports, private systems, payments and deployment out of this pass. Entry points lead to explicit temporary notices. Never simulate a user or a successful account action.
- The dedicated local database is `serrian_tide_dev_rebuild`, owned by `serrian_tide_app`. The only authorized database operation in Pass 1 is a read-only identity check. Never connect this build to production. Keep `.env.local` private and `.env.example` placeholder-only. Never display passwords or connection strings. Create a separate auth secret in the future authentication pass.
- Preserve every production identity and ownership link. Read [migration requirements](docs/data-migration-requirements.md) before any data planning. Do not invent a replacement schema or settle unresolved game rules.

## Implementation and verification

- Read the [roadmap](docs/rebuild-roadmap.md), [architecture](docs/architecture.md), [design standards](docs/design-standards.md) and latest report. Consult the matching Next.js guides in `node_modules/next/dist/docs/` for framework changes.
- Confirm the real route and effective design in the reference. Rebuild only the approved section. Prefer simple shared components, static rendering where appropriate, named design tokens and small client boundaries. Carry over only needed authorized artwork. Avoid unrelated dependencies and future feature shells.
- Every major view and window needs contextual help. Include the purpose of unfamiliar controls, reasons for disabled states, a touch path and usable keyboard focus. Preserve scroll access, motion preferences and ordinary-computer performance.
- Verify real browser behavior and compare matched screenshots at the eight standard sizes. Run lint, TypeScript, automated tests and a production build. Inspect console, loaded assets, keyboard interaction and accessibility. Record actual exit codes, failures, corrections, limitations and owner decisions. Keep local evidence under ignored `artifacts/`.
- Keep README and permanent docs current. Add a report under `docs/pass-reports/` per pass. Keep local commits independent, preserve unrelated work and stop for owner review. No deployment or later pass is implied.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
