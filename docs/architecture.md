# Architecture

The new site is an independent Next.js App Router application. React server components render the public documents statically. Client code handles the page guide, focus and pointer hints, and unexpected route errors. The build needs no remote fonts, application server, database or pre-existing user session.

## Responsibilities

| Location | Responsibility |
| --- | --- |
| `src/app/layout.tsx`, `globals.css` | Document language and metadata, local font preload, palette, sky, focus, motion and the shared Help bar |
| `src/app/page.tsx`, `page.module.css` | The landing composition and single account entry link |
| `src/app/login`, `register`, `forgot-password` | Unified account panel, tab URLs and compatibility redirects |
| `src/app/not-found.tsx`, `error.tsx` | Unknown address recovery and retry for unexpected route failures, without displaying internal exceptions |
| `src/components` | Shared wordmark and notice card |
| `src/help` | Guide content, native dialog, topic filter and reusable hints |
| `public/`, `src/app/favicon.ico` | Independent approved public assets only |
| `scripts/serve.mjs` | Loopback launch, busy-port fallback and detection of a running development instance |
| `tests/landing.spec.ts`, `playwright.config.ts` | Production browser checks including accessibility and request boundaries |

The prototype's full Tailwind configuration and application dependencies would introduce many unrelated styles and services. Global CSS custom properties and locally scoped CSS Modules supply the required subset. Add shared abstractions only when a concrete interface needs them. Keep artwork provenance in pass reports. Never rely on external disks, junctions, the old repository or production services.

## Development and configuration

Use the committed npm lockfile. The launcher binds only to loopback. It checks this workspace's Next dev lock for a live PID and occupied port before starting another dev process. For a busy preferred port, Next gets port zero and the OS selects a free port. The URL printed at startup is authoritative. Verify lock detection and fallback when upgrading Next.js. Tests have a separate fixed origin and refuse to reuse another server.

Keep server secrets in the ignored local environment. Pass 1 has no public environment variables, database module, authenticated routes or API endpoints. The separately verified local database configuration is reserved for later authorized work. No application or test connects to it. Do not copy private settings into a clean checkout.

## Account interface

`AccountPanel` owns history and ordinary drafts. Keyed forms own password inputs, validation and pending status. `Field` and `Remember` supply labels, descriptions and independent visibility controls. Pass 2 uses a local-only `submitAccount` contract. Authentication will require server validation, a transport for confirmation, real session cookies and verified recovery links. No form can submit before hydration.

## Help contract

Add each route's guide in `src/help/guides.ts`. Give new windows the same context through a native dialog or their own visible help area. Keep descriptions as plain data, separate from presentation, so a future topic index, walkthrough or preference layer can use the same source. Current search only filters the open guide. The modal resets on route changes and the animation pause choice survives navigation within the layout until reload.

For links use `HelpLink`. For fields and buttons use `useHint(text)` in a client component, spread its `triggerProps` on the focusable control and render its `description` alongside it. Preserve any existing descriptions and handlers when integrating a new control. For native disabled controls use visible explanatory text, link it with `aria-describedby`, and offer a separate focusable explanation when needed. A disabled element cannot be the sole path to guidance.
