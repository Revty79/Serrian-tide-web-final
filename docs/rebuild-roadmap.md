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

## Completed in Pass 3

Registration, username or email login, Remember Me, local password recovery, server sessions and logout passed [Pass 3 verification](pass-reports/pass-3.md). The temporary authenticated destination was replaced in Pass 4.

## Pass 4 · Paused for owner review

Both dashboard variants, all seven Coming Soon scenes, Help and the optional ten-step tour are ready for comparison. See the [verification report](pass-reports/pass-4.md). The owner will review both presentations, artwork and usability. Retain both layouts until that decision. No Pass 5 or destination implementation is authorized.

## Approved continuing requirements

- Preserve production accounts, ownership, credentials where compatible, retained information and associated assets. Follow [data migration requirements](data-migration-requirements.md).
- Keep unrelated work and independent services intact. Never connect the rebuild to the production database. Keep the rebuild's signing secret private and independent.
- Keep the product usable on ordinary hardware and responsive across screen sizes. Use consistent controls, predictable navigation, accessible feedback, meaningful contextual help and reusable assets throughout.
- Accommodate future field guidance, documentation search, walkthroughs and user preferences without scaffolding unrelated systems. Keep each pass independently verifiable.

## Unresolved owner decisions

- Permanent dashboard layout, artwork acceptance, roles and scope of later passes.
- Long-term theme management, account migration and cutover strategy, and which retained records and assets need special handling.
- Publication, deployment and operational arrangements. The rebuild now has its own Git remote.

## Deferred functionality

Authorization design, verification enforcement, external mail, account imports, all seven destination areas, Characters, campaigns, Atlas, Tabletop, combat, payments, full Help Center, additional tours, server-stored preferences and release work are deferred.
