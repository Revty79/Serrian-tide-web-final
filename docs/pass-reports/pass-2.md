# Pass 2 · Unified account access

Owner approved the interface before authorizing Pass 3. The historical preview can be reviewed at this commit with `npm run dev`. Open the printed URL, choose Enter Your Imagination or use the Help shortcuts. Use sample entries only. The [comparison viewer](../../artifacts/pass-2/comparison.html) includes all eight desktop, tablet and phone sizes, plus validation, loading, success and failure views. Local screenshots are ignored by Git.

## Reference review and decisions

Reviewed public Login, Register and Forgot Password pages anonymously and inspected the matching local source in serrian-tide-website at 59408b2a. Login and registration use a Classic glass card, 28rem maximum width, local gradient title and amber pill. Recovery used a distinct blue panel and Profile recovery codes. The requested email-link experience uses the common glass panel throughout. STActual at 7344e2a4 and serriantiderealweb at 0944b510 informed the gold tab selection, Begin your journey, Back to Home and draft behavior. The public landing composition remains unchanged.

The source registration form and Better Auth username plugin require a display name, a separate permanent username of 3–30 ASCII letters, digits, periods or underscores, a valid email address and matching passwords of 8–128 characters. Username comparisons ignore case. Availability belongs on the server.

| View | Desktop | Mobile |
| --- | --- | --- |
| Login | [1366](../../artifacts/pass-2/dev/1366x768-login.png) | [360](../../artifacts/pass-2/dev/360x800-login.png) |
| Create Account | [1366](../../artifacts/pass-2/dev/1366x768-create.png) | [360](../../artifacts/pass-2/dev/360x800-create.png) |
| Recover | [1366](../../artifacts/pass-2/dev/1366x768-recover.png) | [360](../../artifacts/pass-2/dev/360x800-recover.png) |
| Validation | [Create](../../artifacts/pass-2/states/1366x768-create-invalid.png) | [Recovery](../../artifacts/pass-2/states/360x800-recover-invalid.png) |
| Errors | [Login](../../artifacts/pass-2/states/1366x768-login-error.png) | [Expired](../../artifacts/pass-2/states/360x800-expired.png) |

## Implementation and checks

Added account-panel, account-form, fields, account-service, validation and account.module.css under src/app/login. Updated login, register and forgot-password pages. Login uses /login, Create Account and Recover use tab=create or tab=recover. Legacy links redirect. Shared Wordmark, HelpLink, page-help, guides, use-hint and help styles support focus, touch, topics and direct shortcuts. Account drafts exclude passwords. Keyed inputs and pagehide clearing protect the return path. All five Show and Hide controls have dedicated single-line space. The submitAccount boundary is local. Preview requests create no network traffic, emails, saved accounts or sessions. No dependency or artwork changes.

Updated Playwright config, tests/landing.spec.ts, README, AGENTS and project docs. Added tests/browser.ts, account.spec.ts and account.preview.ts. Verified direct links, refresh, history, required fields, mismatch, paste, pending states, keyboard submission, scroll access, tooltips, accessibility and motion. Compared all eight sets visually. Registration scrolls on shorter displays. Fresh reduced-motion Chromium landing captures matched Pass 1 byte for byte at all eight sizes.

- `npm run lint` and `npm run typecheck` passed.
- `npm test` builds the production app and runs Chromium, Firefox and WebKit. All 93 passed in 1.5 minutes, exit 0.
- `$env:SERRIAN_PREVIEW_PORT='3100'` then `npx playwright test` passed 12/12 in development. WebKit also passed four consecutive reset flows. No unexpected console errors in the passing runs. Development Chromium occasionally warned about preloaded CSS and font reuse.
- Earlier runs caught an ambiguous alert locator, submit scroll rounding, Strict Mode clearing a first entry and a hover before hydration. Scoped alert checks, scroll margin, page lifecycle clearing and an explicit interactive marker address them. Physical devices, screen readers and third-party password managers remain untested.
- The original repositories, both databases and the ignored local configuration remained unchanged. No authentication or deployment occurred in this commit. The next pass has separate authority. Find the local commit with `git log -1 --grep="Unify account"`.
