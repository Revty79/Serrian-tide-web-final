# Pass 4A · Dashboard design finalization

December 29, 2026 · Owner approved **Layout B — Animated Windows** as the permanent design.

[Open the local screenshot gallery](../../artifacts/pass-4a/review.html) · [Watch all seven scenes](../../artifacts/pass-4a/animated-windows.webm) · [Launch instructions](../../README.md)

Sign in to the development app and open [the dashboard](http://127.0.0.1:3100/dashboard) on the port printed by `npm run dev`. The large environments appear immediately. No preference reset is required. All seven entries remain **COMING SOON** in the approved order, from The Heavens through Shop. No destination features, permission grants, authentication changes, migrations, deployment or Pass 5 work were added.

## Changes and preserved dependencies

| Files | Work |
| --- | --- |
| `src/app/dashboard/dashboard.tsx` | Removed Compare, its pressed states, saved selection, environment branch and layout attribute. Retained Dashboard, DestinationCard, Control, Wordmark, Logout, Help, motion controls and the optional invitation. Set intrinsic canvas dimensions to 176 × 96. Grouped dashboard hints. |
| `src/app/dashboard/dashboard.module.css` | Applied the reviewed window rules directly. Removed the compact canvas size, accent glows, comparison styles and obsolete responsive overrides. |
| `src/features/directory/playback.ts` | Removed Layout type, mode changes, alternate drawing coordinates, canvas resizing and forced redraws. Kept one shared clock, staggered idle, actions, pause, visibility checks and cleanup. Late-loading sheets now show frame zero consistently under reduced motion. |
| `src/help/use-hint.tsx` | Joined the dashboard's Floating UI group. Retained the hover timing and independent behavior on pages without a group. |
| `tests/dashboard.mjs` | Replaced switching tests with full-window, obsolete preference, geometry, mixed input, initial reduced motion and expanded tour coverage. Captures go to the new pass directory. |
| `tests/auth.mjs`, `tests/restart.mjs` | Redirected authentication screenshots to this pass and removed the obsolete switcher selector. Retained the check for ungranted production visibility. |
| `AGENTS.md`, `README.md`, `docs/architecture.md`, `docs/contextual-guidance.md`, `docs/design-standards.md`, `docs/rebuild-roadmap.md`, `docs/pass-reports/pass-4.md` | Recorded the owner decision, current behavior, reusable design standards and historical boundary. Added this report. |

**Files removed** — None. The retired code lived inside shared files. No runtime flag, storage lookup or switch remains. An old browser value may still exist unused. The regression test writes the old value deliberately. The account-scoped tour preference remains independent.

**Artwork** — Traced the directory, offline builder and playback code. All seven WebP sheets supply a full backdrop and 32 poses used by Animated Windows. The five credited source sheets, original environments, figures, props, offline builder and Sharp remain necessary. No art or dependency was exclusive to Layout A. Git verified that the artwork, package files, directory configuration, guidance content, reusable tour, authenticated route, logout, server and migrations stayed unchanged from `3cdef15`.

**Authorization** — The [central directory](../../src/features/directory/destinations.ts) retains independent status, visibility, entry and preview decisions. Development displays all seven cards for inspection. The production build retains the empty state until an approved policy grants visibility. The [architecture](../architecture.md) documents future status changes.

## Final screenshots

| Screen | Initial view | Entire directory | Columns |
| --- | --- | --- | ---: |
| 1920 × 1080 | [Viewport](../../artifacts/pass-4a/viewport-1920x1080.png) | [Full page](../../artifacts/pass-4a/dashboard-1920x1080.png) | 4 |
| 1600 × 900 | [Viewport](../../artifacts/pass-4a/viewport-1600x900.png) | [Full page](../../artifacts/pass-4a/dashboard-1600x900.png) | 4 |
| 1366 × 768 | [Viewport](../../artifacts/pass-4a/viewport-1366x768.png) | [Full page](../../artifacts/pass-4a/dashboard-1366x768.png) | 4 |
| 1280 × 720 | [Viewport](../../artifacts/pass-4a/viewport-1280x720.png) | [Full page](../../artifacts/pass-4a/dashboard-1280x720.png) | 4 |
| 1024 × 768 | [Viewport](../../artifacts/pass-4a/viewport-1024x768.png) | [Full page](../../artifacts/pass-4a/dashboard-1024x768.png) | 3 |
| 768 × 1024 | [Viewport](../../artifacts/pass-4a/viewport-768x1024.png) | [Full page](../../artifacts/pass-4a/dashboard-768x1024.png) | 2 |
| 390 × 844 | [Viewport](../../artifacts/pass-4a/viewport-390x844.png) | [Full page](../../artifacts/pass-4a/dashboard-390x844.png) | 1 |
| 360 × 800 | [Viewport](../../artifacts/pass-4a/viewport-360x800.png) | [Full page](../../artifacts/pass-4a/dashboard-360x800.png) | 1 |

[Invitation](../../artifacts/pass-4a/invitation.png) · [Help](../../artifacts/pass-4a/help.png) · [Card help](../../artifacts/pass-4a/card-help.png) · [Coming Soon](../../artifacts/pass-4a/coming-soon.png) · [Desktop tour](../../artifacts/pass-4a/tour-1920.png) · [Laptop tour](../../artifacts/pass-4a/tour-1366.png) · [Tablet tour](../../artifacts/pass-4a/tour-768.png) · [Phone tour](../../artifacts/pass-4a/tour-360.png)

At all eight sizes, Chromium measurements of card positions relative to the grid, dimensions, child geometry, text and sampled computed styles matched the reviewed Layout B before the edit. The top of the grid stayed put at six sizes. Removing the stacked comparison controls moved the grid up 79.25 CSS pixels at 390 and 360. Card spacing stayed unchanged. Short screens retain vertical scrolling. No horizontal overflow, text clipping, sprite misalignment or tour overlap was observed in the passing checks.

## Verification

All final commands below exited 0.

| Command | Result |
| --- | --- |
| `npm run test:directory` | Two tests passed. Order, seven distinct scenes, statuses and independent permissions verified. |
| `npm run test:dashboard` | Chromium, Firefox and WebKit passed all eight sizes. Verified real account greeting, old A preference after refresh, seven windows and badges, order, no duplicate sheet loads on resize, touch, help and status dialogs, keyboard hints, pointer interaction, motion controls, offscreen behavior, logout and protected access. All ten steps passed at 360, 768, 1366 and 1920 including replay, dismissal and focus return. Chromium axe found zero violations. No unexpected browser console or HTTP errors were recorded. |
| `npm run test:auth` | Nine groups passed, including registration, login, Remember Me, recovery, expiry, session security and logout. |
| `npm run test:restart` | Application and Chromium restart checks passed along with production visibility and inbox checks. |
| `npm test` | Production build and 93 public page and account checks passed. |
| `npx playwright test` with `SERRIAN_PREVIEW_PORT=3100` | Nine development checks passed. |
| `npm run lint`, `npm run typecheck`, `npm run build` | All passed on the final code. |
| `npm run db:check` | Read-only checks before and after confirmed serrian_tide_dev_rebuild, login and owner serrian_tide_app, six relations, zero pending changes, one account, one provider and one session. Tests used disposable identities and removed their own fixtures. |

The first dashboard run failed in Firefox. A pointer resting over The Heavens left its hint open while keyboard focus displayed another. The grouped hints now close the previous bubble. A focused Firefox rerun and the final three-engine run both passed with the pointer deliberately over the card. The test also checks the visible hint's ID against the focused control.

The 26.36-second Chromium recording covers all seven actions. Every live canvas matched the expected backdrop and pose in all 224 frame comparisons. All seven returned to idle. Checked the gallery's 16 thumbnails and 24 image links and played the recording. A local-file canvas export failed during recording review. Decoding the same recording through an in-memory video source allowed inspection of the seven action frames.

## Rendering and limits

[Measured in headless Chrome 159 on Windows](../../artifacts/pass-4a/performance.json), GPU disabled, development server, 1600 × 1000. The seven sheets totaled 482,108 encoded bytes and 484,208 transferred bytes. The cold dashboard transferred 4,968,196 bytes including development bundles. Each scene changed 40 times in 5.017 seconds. The sample used 200.436 ms of main-thread task time, including 6.83 ms of script time, with a 7.5 MiB JS heap at the end. No layout recalculations, layout shifts or long tasks were recorded in the sampled intervals. All seven stopped in a hidden tab for 2.402 seconds, advanced 11 frames each in 1.405 seconds on return and stopped during a 1.805-second explicit pause.

These short samples do not measure whole-machine CPU usage or long-term memory. Physical-device and assistive technology testing remain outside this browser run. The full-page PNGs can show the fixed sky ending at the initial viewport edge. The viewport captures show the live background. Review evidence stays local under ignored `artifacts/pass-4a/`. No outstanding dashboard defect was observed in the final checks.

The independent `main` commit follows `3cdef15`. Find it with `git log -1 --oneline --grep="Finalize Pass 4A"`. Work stops here for the owner’s next direction.
