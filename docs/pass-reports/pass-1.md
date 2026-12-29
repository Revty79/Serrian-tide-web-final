# Pass 1 · Project foundation and landing page

December 29, 2026 · Technical verification complete · Owner review pending

Project directory `D:\Serrian-tide-web-final`. Open [the local comparison](../../artifacts/pass-1/comparison.html) on the review machine or launch with `npm run dev` and open the Local URL. See the [README](../../README.md) for installation, fallback ports and local preview instructions.

## Reference review

Before implementation, I inspected the separate Revty79/serrian-tide-website checkout at `e0d56d82ba0b70b09b67ba7fa5a91d03c92bf5fb`, its running local homepage and the anonymous [public landing page](https://serriantide.com/). The original application uses Next.js 16.3.2 App Router, React 19.2.8, TypeScript, Tailwind 4 and CSS Modules. The layout can load saved appearance settings through Drizzle and PostgreSQL. Better Auth, application data and game systems are outside the public landing implementation.

| Original location | Finding |
| --- | --- |
| `src/app/page.tsx` | The actual root has an uppercase text wordmark, an empty paragraph and one “Enter Your Imagination” link to `/login`. No separate public menu, registration button, logo image or visible tagline. |
| `src/app/layout.tsx` and `src/features/appearance/appearance{,-service}.ts` | The layout injects six saved colors and the Help bar. Both rendered sites used Classic, despite a different source fallback. Title “Serrian Tide” and description “Enter your imagination.” |
| `src/app/globals.css` | Evanescent for the title, Arial for interface copy, gradient text and shadow, fixed nebula and dark overlay, slow alchemy rotation and reduced motion. The layout declares Geist variables but the landing typography does not use those faces. |
| `src/components/page-guidance.tsx`, its CSS module and `src/features/guidance/page-help.ts` | Right-side help, named modal and topic filter. The root inherited dashboard instructions. The rebuild gives entrance guidance first and keeps the public role and workspace explanations under existing-site context. |
| `src/app/login/page.tsx`, `register/page.tsx`, `forgot-password/page.tsx` | Gold-on-glass styling, smaller linked wordmark, registration and recovery links after the entrance, and paths back home. No credential collection belongs to this pass. |

The original repository continued independently during this work. Its HEAD advanced to `59408b2a927f1b127276d608401c80dc9bbc872e` at recheck. The inspected landing, appearance, guidance, login, registration and asset paths showed no committed changes between those revisions. I made no writes to the original repository, configuration, databases, deployment files or assets, and did not restart its services.

## New implementation and dependencies

The [structure and responsibilities](../architecture.md) separate static pages and layout in `src/app`, shared UI in `src/components`, guide data and interactions in `src/help`, assets in `public`, the launcher in `scripts` and browser tests in `tests`. CSS Modules and custom properties cover the landing styles without importing the prototype's broader theme and utility system. No database client, historical code, migrations, runtime links to the old checkout or unused font downloads.

| Component | Verified versions |
| --- | --- |
| Local tools | Windows, Node.js 24.18.0, npm 12.2.1 |
| Runtime | Next.js 16.5.3, React and React DOM 19.3.1, Floating UI React 0.27.20 |
| Types | TypeScript 6.0.3, Node types 24.19.5, React types 19.3.4, React DOM types 19.3.0 |
| Lint | ESLint 10.17.0, ESLint JS 10.0.1, Next plugin 16.5.3, React Hooks plugin 7.1.1, typescript-eslint 8.79.0 |
| Browser QA | Playwright Test 1.66.1, axe Playwright 4.14.1, Chromium 161.0.8219.4, Firefox 162.0.1, WebKit 27.2 |

Only four authorized assets were copied. Each matched the public file byte for byte and the corresponding source copy by hash. No required asset was missing.

| File | Size in bytes | Purpose |
| --- | ---: | --- |
| `public/nebula.png` | 1,458,923 | 1408 × 768 background |
| `public/alchemy.png` | 2,066,433 | 1024 × 1024 rotating circle |
| `public/evanescent.ttf` | 36,084 | Preloaded local wordmark font |
| `src/app/favicon.ico` | 25,931 | Original browser icon |

The public entry opens a direct sign-in notice. Create Account and Forgot your password? lead to distinct notices with a working return path. Account operations are explicitly unavailable. Help supports keyboard, pointer, touch, local topic search, native modal focus management, Escape, a pause checkbox and system motion preferences. The reusable hint includes an accessible description even when the bubble is closed. [Design standards](../design-standards.md) cover future fields and disabled controls.

## Matched screenshots and review

I captured and visually compared all eight pairs in Chromium at 1× device scale, reduced motion, the same viewport and no scrolling. This fixes the circle at the same angle. The originals are anonymous public renders and the rebuild captures use the local production build. The [comparison viewer](../../artifacts/pass-1/comparison.html) links each full-size PNG. These local files are intentionally ignored by Git.

| Viewport | Public | Rebuild | Entry contrast at rest / hover |
| --- | --- | --- | --- |
| 1920 × 1080 | [Original](../../artifacts/pass-1/original/1920x1080.png) | [Rebuilt](../../artifacts/pass-1/rebuilt/1920x1080.png) | 8.67 / 7.54 |
| 1600 × 900 | [Original](../../artifacts/pass-1/original/1600x900.png) | [Rebuilt](../../artifacts/pass-1/rebuilt/1600x900.png) | 6.13 / 5.40 |
| 1366 × 768 | [Original](../../artifacts/pass-1/original/1366x768.png) | [Rebuilt](../../artifacts/pass-1/rebuilt/1366x768.png) | 5.85 / 5.21 |
| 1280 × 720 | [Original](../../artifacts/pass-1/original/1280x720.png) | [Rebuilt](../../artifacts/pass-1/rebuilt/1280x720.png) | 6.24 / 5.50 |
| 1024 × 768 | [Original](../../artifacts/pass-1/original/1024x768.png) | [Rebuilt](../../artifacts/pass-1/rebuilt/1024x768.png) | 5.85 / 5.21 |
| 768 × 1024 | [Original](../../artifacts/pass-1/original/768x1024.png) | [Rebuilt](../../artifacts/pass-1/rebuilt/768x1024.png) | 8.57 / 7.49 |
| 390 × 844 | [Original](../../artifacts/pass-1/original/390x844.png) | [Rebuilt](../../artifacts/pass-1/rebuilt/390x844.png) | 8.46 / 7.36 |
| 360 × 800 | [Original](../../artifacts/pass-1/original/360x800.png) | [Rebuilt](../../artifacts/pass-1/rebuilt/360x800.png) | 8.11 / 7.14 |

The entry position matched in every pair. The wordmark differed by at most 0.016 CSS pixels horizontally on phones. The sky crop, circle, title scale and Help placement looked consistent. Small rasterization differences remain near the Help text and title. The original full-height main below the bar caused 55px of extra document height. The rebuild preserves the visual center and removes the extra scroll at these sizes.

The clearest change is darker glass under the gold label. With the original styling, bright highlights reduced sampled contrast to about 2 to 1. I measured the final gold against the brightest pixel in the area behind the label with the text temporarily transparent, at rest and hover. The values above are sample ratios to 1 for this stationary artwork phase. They do not certify every animated frame or artistic logo pixel. Also reviewed [keyboard hint](../../artifacts/pass-1/rebuilt/tooltip.png), [Help](../../artifacts/pass-1/rebuilt/help.png), [account notice](../../artifacts/pass-1/rebuilt/login.png), forced colors and enlarged text.

## Verification

| Check | Actual result |
| --- | --- |
| `npm install`, `npm ls --all`, `npm audit` | Passed. Dependency tree valid and audit reported zero vulnerabilities. |
| Clean `npm ci --no-fund --prefer-offline` | Passed in an isolated source copy inside the new project, with its own dependencies and no local environment file. Lint, typecheck and build also passed there. |
| `npm run dev` and `npm start` | Both served the landing page and working Help. Occupied 3100 produced free ports 50187 and 50203 respectively. Repeated dev launch reported the existing dev URL. All three returned HTTP 200 in Chromium. |
| `npm run lint` and `npm run typecheck` | Both exited 0 with zero lint warnings. Next type generation and strict TypeScript passed. |
| `npm run build` | Exited 0. Static landing, account notices and not-found route. No deployment. |
| `npm test` | Fresh production build and 48 of 48 Playwright tests passed in 36.2 seconds, exit 0. Sixteen per engine across Chromium, Firefox and WebKit. |
| Browser checks | Eight sizes per engine, no document overflow or overlapping controls, expected local assets, keyboard traversal, hover, touch emulation, focus and Escape, motion pause and reduced motion, notice navigation, 404 recovery and 320 × 568 with doubled text. No unexpected console or HTTP errors on the tested public routes. |
| Accessibility | axe reported no violations on home, open Help or any of the three notices in each engine. Manual image review and keyboard testing supplement automation. Physical phones, screen readers and a full accessibility audit remain unverified. |
| Development database | PostgreSQL 18 client, local endpoint, read-only session and transaction, identity and owner metadata only, rollback. Database `serrian_tide_dev_rebuild`, current user and owner `serrian_tide_app`. No tables, migrations, record reads or writes. |
| Independence | No remote runtime requests in the landing checks. Git ignores `.env.local`, the example is a placeholder, and a literal-credential check of 61 compiled files found no matches. |

Earlier attempts are recorded to distinguish them from the final checks. The bundled lint preset's peer dependencies conflicted with ESLint 10 and the ESLint 9 alternative was deprecated. The final direct plugins pass dependency resolution. An initial lint error around Floating UI refs was corrected by destructuring the callback refs. A first browser run passed 44 of 45. WebKit skipped the entry link on Tab. Explicit normal tab order fixed that behavior and the extended 45-test run passed. An extra text enlargement probe exposed a clipped hint. After spacing and positioning changes the expanded 48-test suite passed. Local logs are in `artifacts/pass-1/`.

An in-place clean install hit a Windows compiler file lock while a separately launched VS Code server was running. Restoring the packages succeeded with a cleanup warning for the locked old binary under ignored `node_modules`. The server stayed running and passed a browser recheck. The separate clean-install run above succeeded without that conflict.

## Performance and stop

Five fresh Chromium contexts at 1366 × 768 on loopback with GPU disabled and ordinary motion enabled gave median first contentful paint of 60 ms and largest contentful paint of 92 ms. There were no recorded layout shifts or long tasks in the short samples. Animation callbacks ran around 60 per second over 1.6 seconds per sample. Rendered frame rates on other hardware and remote network performance remain unmeasured. Transfer was 3,718,821 bytes including 159,460 encoded JavaScript bytes. The two original PNGs dominate first-load cost. Each loaded once. The font is local and preloaded.

This is an independent local Git repository on `main` with no remote. The initial commit is identifiable with `git log -1 --oneline` at handoff. No push, production database connection, deployment, authentication secret or Pass 2 work occurred. [Migration requirements](../data-migration-requirements.md) and the [roadmap](../rebuild-roadmap.md) record the owner decisions still open.
