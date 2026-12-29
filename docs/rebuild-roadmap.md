# Rebuild roadmap

The owner selects each pass and its scope. These groups record status and requirements without setting a future implementation order.

## Completed in Pass 1

- Independent project, local launch and production build, routes, shared layout, styles, assets, error recovery and browser tests.
- Public landing page with the existing entry path, responsive composition and contextual help.
- Sign-in, registration and recovery notices with working navigation. Account operations remain unavailable.
- Isolated local PostgreSQL configuration and a read-only identity check. No schema or database integration.
- [Verification record](pass-reports/pass-1.md) and matched screen captures for owner review.

## Completed in Pass 2

The owner approved the landing page and unified account interface. See [Pass 2](pass-reports/pass-2.md) for the historical preview boundary.

## Completed in Pass 3 · Development paused

Registration, username or email login, Remember Me, local password recovery, server sessions, logout and the temporary /dashboard welcome page are ready for owner testing. [Pass 3 verification](pass-reports/pass-3.md) records the evidence. Development remains paused until the owner decides on the dashboard and explicitly authorizes further work. No Pass 4 work is scheduled.

## Approved continuing requirements

- Preserve production accounts, ownership, credentials where compatible, retained information and associated assets. Follow [data migration requirements](data-migration-requirements.md).
- Keep unrelated work and independent services intact. Never connect the rebuild to the production database. Keep the rebuild's signing secret private and independent.
- Keep the product usable on ordinary hardware and responsive across screen sizes. Use consistent controls, predictable navigation, accessible feedback, meaningful contextual help and reusable assets throughout.
- Accommodate future field guidance, documentation search, walkthroughs and user preferences without scaffolding unrelated systems. Keep each pass independently verifiable.

## Unresolved owner decisions

- Dashboard design, roles and scope of later passes.
- Long-term theme management, account migration and cutover strategy, and which retained records and assets need special handling.
- Independent remote repository, publication, deployment and operational arrangements.

## Deferred functionality

Authorization design, verification enforcement, external mail, account imports, the actual dashboard, Characters, campaigns, Worlds, Atlas, Convergence, Tabletop, combat, administration, store, payments, full Help Center, tours, persistent preferences and release work are deferred.
