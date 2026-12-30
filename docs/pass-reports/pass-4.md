# Pass 4 · Animated dashboard and destination directory

December 29, 2026 · Historical comparison at commit `3cdef15`

The owner subsequently approved Animated Windows in [Pass 4A](pass-4a.md). The switcher and two-layout instructions below describe this earlier build.

[Open the local comparison](../../artifacts/pass-4/comparison.html). On the configured workstation, run `npm run dev` in `D:\Serrian-tide-web-final`, use the printed Local URL and sign in. The default is [127.0.0.1 on port 3100](http://127.0.0.1:3100/). Repeating the command locates the current server. A busy preferred port selects a free one. Use the printed host and port for the session.

## Review

Choose **A — Illustrations** or **B — Animated Windows** in Dev preview. A is the initial default. The browser stores the comparison preference for that origin. Switching changes the framing in place. Sign-in and the seven scene assets are shared. Hover or use Tab to play a card's action, tap the card for status and use its question mark for context. The optional ten-step tour can be replayed. Help, pause, reduced motion and logout remain available.

| Evidence | A | B |
| --- | --- | --- |
| 1920 × 1080 | [Desktop](../../artifacts/pass-4/A-1920x1080.png) | [Desktop](../../artifacts/pass-4/B-1920x1080.png) |
| 1600 × 900 | [Desktop](../../artifacts/pass-4/A-1600x900.png) | [Desktop](../../artifacts/pass-4/B-1600x900.png) |
| 1366 × 768 | [Laptop](../../artifacts/pass-4/A-1366x768.png) | [Laptop](../../artifacts/pass-4/B-1366x768.png) |
| 1280 × 720 | [Laptop](../../artifacts/pass-4/A-1280x720.png) | [Laptop](../../artifacts/pass-4/B-1280x720.png) |
| 1024 × 768 | [Compact](../../artifacts/pass-4/A-1024x768.png) | [Compact](../../artifacts/pass-4/B-1024x768.png) |
| 768 × 1024 | [Tablet](../../artifacts/pass-4/A-768x1024.png) | [Tablet](../../artifacts/pass-4/B-768x1024.png) |
| 390 × 844 | [Mobile](../../artifacts/pass-4/A-390x844.png) | [Mobile](../../artifacts/pass-4/B-390x844.png) |
| 360 × 800 | [Mobile](../../artifacts/pass-4/A-360x800.png) | [Mobile](../../artifacts/pass-4/B-360x800.png) |
| Tour | [Laptop](../../artifacts/pass-4/tour-A-1366.png) · [Mobile](../../artifacts/pass-4/tour-A-360.png) | [Laptop](../../artifacts/pass-4/tour-B-1366.png) · [Mobile](../../artifacts/pass-4/tour-B-360.png) |
| Actual playback | [27 seconds](../../artifacts/pass-4/layout-A.webm) | [26 seconds](../../artifacts/pass-4/layout-B.webm) |

Also see [invitation](../../artifacts/pass-4/invitation.png), [dashboard Help](../../artifacts/pass-4/help.png), [card guidance](../../artifacts/pass-4/card-help.png) and [Coming Soon](../../artifacts/pass-4/coming-soon.png). The full-page PNGs extend below the viewport where scrolling is needed. The fixed background can end at the original viewport edge in these captures. Both WebM files were played in Chromium. Screenshots, recordings, metrics and logs stay under ignored artifacts/pass-4 on this workstation.

## Reference and implementation

Reviewed the previous three pass records, design and architecture, approved public and account interfaces, server session and logout boundaries, wordmark and help. The original checkout at 21f395ec was inspected read-only. Its src/app/access/page.tsx, access.module.css and src/components/cards.tsx use Choose Your Path, a glass navigation surface and responsive centered grouping. src/features/navigation/access-directory.ts and authenticated-navigation.ts separate destinations from context and roles. The rebuild follows the owner’s seven entries and order, including Shop. No legacy role list or destination features were imported.

The authenticated page in src/app/dashboard/page.tsx still validates the real session before rendering. Dashboard, DestinationCard, Compare and Control in dashboard.tsx share one directory and keep the existing Wordmark, useHint, Logout behavior, palette and background. A uses compact transparent art. B draws an additional environment and divider. The 4 + 3 desktop rows center the final three. At the tested settings 1024 uses three columns, 768 uses two and phones use one.

The configuration in src/features/directory/destinations.ts contains the stable keys, copy, intended routes, artwork, order, status and future permission field. All seven are coming-soon. An approved status change uses in-development or available only after the protected target is implemented. The server must provide a separate visibility decision and the corresponding preview or entry grant. No grants exist today. Development review exposes all seven without any route. Production shows an empty directory until visibility is authorized and omits the comparison controls. [Architecture](../architecture.md) documents the policy and control removal. [Guidance](../contextual-guidance.md) explains the optional invitation, browser preferences, Help and reusable spotlight modal.

## Artwork and playback

Reviewed original src/features/appearances/sprite-preview.tsx, sprite-artwork.ts and the starter and movement sheets. The starter portraits lack the required action poses. Five approved directional sheets from the original movement-v1 collection were copied byte-for-byte and verified against the source manifest. Serrian Tide retains credit. [Source records](../../art/dashboard/sources/credits.json) include filenames, checksums, terms and provenance. All backdrops, props, scene arrangements, the robed G.O.D., official, merchant and action choreography were authored for this dashboard. No external art service or runtime dependency on the old repository is needed.

| Sheet | Bytes | Source and action |
| --- | ---: | --- |
| heavens.webp | 91,252 | Original robed figure and illuminated terrain map. The staff summons the Cinderlight wisp. |
| realms.webp | 62,468 | Caravan warden and fox. The adventurer draws and inspects a sword. |
| worlds.webp | 24,520 | Original terrain, water, forest, birds and cabin. A river extends, trees grow and a settlement appears. |
| admin.webp | 30,462 | Original official, library and candlelit desk. The official reviews, seals and moves a document. |
| commons.webp | 85,982 | Station guard and caravan wardens gather at a fire, turn to talk and raise a mug. |
| convergence.webp | 127,968 | Guard and warden encounter the Smolderbat. The lead adventurer advances, strikes and retreats. |
| shop.webp | 59,456 | Original market, merchant, merchandise and lanterns. A glowing bottle is presented and a coin changes hands. |

The offline Node builder in art/dashboard uses Sharp 0.35.6, already in the Next installation and now pinned for authoring. Run `npm run art:dashboard` to regenerate the seven committed lossless WebP sheets. The browser draws integer-aligned poses with canvas and pixelated display scaling. A single shared 125 ms clock staggers eight idle poses and plays 24 action poses once. Offscreen scenes stop individually. Hidden tabs, explicit pause and reduced motion stop the clock. No per-frame React updates, independent sprite timers, game engine, video playback or image warping drive the cards.

## Measurements

Chrome 159.0.8154.6 on Windows, headless, GPU disabled, loopback development build, 1600 × 1000, all seven cards visible. An isolated temporary browser profile performed a real registration. A cold dashboard navigation after clearing its browser cache transferred 4,969,200 bytes in navigation and resource timing entries, including the existing site assets and development bundles. Seven WebP requests transferred 484,208 bytes including overhead, 482,108 bytes of encoded artwork. Layout comparison caused no additional sheet requests. [Measured samples](../../artifacts/pass-4/performance.json) use Chrome Performance metrics and frame mutations.

| State | Sample | Frame changes per scene | Main-thread task time | Script time | JS heap at end |
| --- | ---: | ---: | ---: | ---: | ---: |
| A idle | 5.007 s | 40 | 190.925 ms | 7.117 ms | 7.5 MiB |
| B idle | 5.001 s | 40 | 214.063 ms | 6.311 ms | 9.5 MiB |
| Another tab active, visibility hidden | 2.402 s | 0 | 0.530 ms | 0 ms | 9.5 MiB |
| Returned to dashboard | 1.415 s | 11 | 57.969 ms | 2.046 ms | 9.5 MiB |
| Paused | 1.802 s | 0 | 0.277 ms | 0 ms | 10.8 MiB |

No layout recalculations during those sampling intervals, unexpected layout shift or long tasks were recorded. An earlier synthetic click counted the deliberate layout change as a 0.067 shift. Actual pointer input in the final capture registered zero cumulative layout shift. These short local samples do not establish whole-machine CPU load, graphics memory, long-term heap growth or performance on other hardware. B uses roughly 50–54% of card height for artwork and needs vertical scrolling on shorter screens. All seven A cards fit at the four tested desktop and laptop sizes.

## Verification and limitations

- `npm run test:auth` passed before replacing the temporary page and after integration. Nine groups covered registration, real login, expiry, Remember Me, revocation, recovery, protected access, browser Back and logout. `npm run test:restart` passed with the final production build and confirmed the development comparison and visibility override were absent.
- `npm run test:directory` passed two tests of configuration and status, visibility and authorization combinations. `npm run test:dashboard` passed in Chromium, Firefox and WebKit. Each engine checked both layouts at all eight viewports, exact content order and badges, geometry, persistence, independent help and unavailable actions, touch, keyboard hints and dismissal, ten tour steps at 360 and 1366, replay, account-specific invitation, reduced motion, pause, offscreen behavior, every animation cycle and logout. The Chromium dashboard axe scan found no violations. No unexpected console or request errors in the passing checks.
- Both recordings additionally measured all 32 live poses for each of seven scenes in each layout. Every rendered frame matched the corresponding independently drawn sheet region and background. Zero mismatches in 448 comparisons. All seven returned to idle. Reviewed actual recorded actions and stills.
- `npm test` built successfully and passed all 93 existing landing and account tests. With SERRIAN_PREVIEW_PORT set to the local dev port, `npx playwright test` passed all nine live development tests. `npm run lint`, `npm run typecheck` and the final `npm run build` exited 0. Dependency lock verification reported zero audit findings.
- The first visual review caught badges close to the art. More top spacing and inset changes resolved it. Early dashboard test failures came from matching hidden hint descriptions alongside a dialog, testing programmatic focus instead of keyboard movement, and checking a previous tooltip before deferred blur finished. The tests now scope to the dialog, use Tab and await one visible hint.
- `npm run db:check` confirmed serrian_tide_dev_rebuild, login and owner serrian_tide_app, six unchanged relations and zero pending changes. Initial and final checks each counted one user and one provider record. Session count changed from one to zero during the work. The cause was not established. Test mutations and cleanup targeted only fresh disposable QA identities. No existing accounts were removed. No migrations, new database objects, password handling changes, modifications to the original website or production database access occurred.
- Physical touch devices, assistive technology and artistic acceptance remain for review. There is no permanent role policy or approved permanent layout. No destination area was implemented. The development comparison remains intact. No deployment or Pass 5 work is authorized.

The independent rebuild commit on main is identifiable with `git log -1 --oneline --grep="Build Pass 4"`. Its parent is f5bc294. See the [README](../../README.md) for launch and test instructions.
