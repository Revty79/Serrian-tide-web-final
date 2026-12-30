# Architecture

The independent Next.js App Router application renders the public landing page statically. Account access and the dashboard validate sessions on the server at request time. The build uses local assets and starts no database migrations.

## Responsibilities

| Location | Responsibility |
| --- | --- |
| `src/app/layout.tsx`, `globals.css` | Document language and metadata, local font preload, palette, sky, focus, motion and the shared Help bar |
| `src/app/page.tsx`, `page.module.css` | The landing composition and single account entry link |
| `src/app/login`, `register`, `forgot-password` | Unified account panel, tab URLs and compatibility redirects |
| `src/app/api/account/route.ts` | Narrow POST interface for validated account operations and cookie forwarding |
| `src/server` | Shared Better Auth schema, local database guard, server sessions, rate limits and development inbox |
| `src/app/account`, `src/app/admin`, `src/features/members` | Private settings, administrative directories, management screens, supported permission catalog and contextual authority |
| `src/app/api/manage`, `src/app/api/browse` | Same-origin personal and staff commands and filtered search |
| `src/server/queries.ts`, `authority.ts`, `manage.ts`, `changes.ts`, `hosting.ts` | Fresh session and role checks, projections, transactions, impact review, independent entitlements, storage and audit |
| `src/app/dashboard` | Server session check, authenticated directory, Animated Windows cards, motion controls and logout |
| `src/features/directory` | Destination metadata, presentation policy, guidance and one animation clock |
| `art/dashboard`, `public/dashboard` | Credited offline sources and compiled, browser-ready WebP sheets |
| `scripts/db.mjs`, `migrations` | Guarded schema verification, transaction and versioned SQL |
| `src/app/not-found.tsx`, `error.tsx` | Unknown address recovery and retry for unexpected route failures, without displaying internal exceptions |
| `src/components` | Shared wordmark and notice card |
| `src/help` | Guide content, native dialog, topic filter and reusable hints |
| `public/`, `src/app/favicon.ico` | Independent approved public assets only |
| `scripts/serve.mjs` | Loopback launch, busy-port fallback and detection of a running development instance |
| `tests/landing.spec.ts`, `playwright.config.ts` | Production browser checks including accessibility and request boundaries |

The prototype's full Tailwind configuration and application dependencies would introduce many unrelated styles and services. Global CSS custom properties and locally scoped CSS Modules supply the required subset. Add shared abstractions only when a concrete interface needs them. Keep artwork provenance in pass reports. Never rely on external disks, junctions, the old repository or production services.

## Development and configuration

Use the committed npm lockfile. The launcher binds only to loopback. It checks this workspace's Next dev lock for a live PID and occupied port before starting another dev process. For a busy preferred port, Next gets port zero and the OS selects a free port. The URL printed at startup is authoritative. Verify lock detection and fallback when upgrading Next.js. Tests have a separate fixed origin and refuse to reuse another server.

See [environment settings](environment.md). Server credentials stay in the ignored local environment. Every new PostgreSQL connection checks the authorized database, role, owner, schema and loopback address. Migrations are explicit and never run at application startup.

## Account interface

`AccountPanel` owns history and ordinary drafts. Keyed forms own password inputs, validation and pending status. `Field` and `Remember` supply labels, descriptions and independent visibility controls. No form can submit before hydration. `submitAccount` sends only same-origin JSON. The route accepts bounded bodies, checks origin and host against the bound local port, checks fetch metadata when supplied, rejects cross-site submissions, selects known fields and reruns validation. It never accepts a destination URL. The browser receives limited status information and cookies. Framework endpoints are private.

Registration keeps the display name and original username capitalization while normalizing email and sign-in username to lowercase. Unique constraints resolve races. Better Auth hashes credentials, issues a new signed session cookie, validates the PostgreSQL session and handles revocation. Username and email sign-in address the same user. The server checks the cookie again on protected renders. A signed-in user visiting Login or Create Account goes to /dashboard. Recover remains available. Expired or invalid sessions return to Login. Logout checks revocation, forwards clearing cookies and replaces the document with the landing page. A restored protected page revalidates and browser tabs receive an invalidation signal with no credentials.

Session cookies are HttpOnly, SameSite=Lax, host-only and Secure for HTTPS. The prefix includes the local port. Registration and unchecked Remember Me use the framework's nonpersistent cookie with a 24-hour server lifetime. Browser restoration may retain this cookie. Remembered sessions last the configured number of days, initially 30. Refresh extension and cookie session caching are disabled. A restart on the same origin keeps unexpired sessions with the same database and secret. No credentials or authentication state are saved in web storage. See [Better Auth sessions](https://better-auth.com/docs/concepts/session-management).

Server API calls need their own [rate limiting](https://better-auth.com/docs/concepts/rate-limit). Atomic PostgreSQL counters limit loopback to 90 operations per minute across login, creation, recovery, inspection and reset. Personal password checks allow six per account per minute. Per normalized identifier, login allows six per minute. Registration allows five per email per minute and recovery four per address per 15 minutes. Per link, inspection allows 15 and reset six in ten minutes. Subjects are keyed with HMAC. Forwarding headers do not establish client identity. Expected authentication errors use generic messages.

Only the Next development runtime can deliver a recovery email. Better Auth generates a single-use token and stores its identifier hashed. The mail writer invalidates earlier reset records for the same user. Only password recovery currently uses a bare user ID as its verification value. Revisit that assumption before adding other verification workflows. A link carries its token in the fragment, which the client removes before checking it by POST. The framework rechecks and consumes it during password reset and revokes all previous sessions in the transaction. Links expire after ten minutes. Old local messages are pruned on a later delivery. Follow the [local inbox procedure](../README.md).

## Database and authorization

| Table | Relationship and invariant |
| --- | --- |
| user | Permanent text primary key, display name, unique normalized username and email, display username, unverified default, optional image and timestamps |
| account | Text primary key, user foreign key, unique provider and account pair, one credential per user, password hash and framework provider fields |
| session | Text primary key, unique token, indexed user foreign key, expiry, timestamps and client metadata |
| verification | Text primary key, indexed hashed identifier, subject, timestamps and indexed expiry |
| auth_rate_limit | Keyed attempts and expiry, shared between processes |
| auth_migration | Applied SQL version, checksum and time |

The [PostgreSQL migration planner](https://better-auth.com/docs/adapters/postgresql) generated the core schema from the same username plugin configuration as the runtime. Versioned SQL adds integrity checks, indexes and the two operational tables. Permanent deletion is unavailable. The phase migrations add profile defaults, protected ownership and delegated roles, plan and hosting terms, capacity grants, licensed Worlds and audit history. Authentication establishes an identity. Any staff access requires an explicit grant checked against the live session and account state on the server. See [account, authority and hosting contracts](accounts-and-authority.md) for the schema, permission matrix, assisted owner assignment, calculations and future examples.

## Dashboard directory

`src/features/directory/destinations.ts` is the single source of order, stable ID, title, subtitle, description, help, route, scene, status and future permission reference. The authenticated server page passes a filtered projection to the client. Development review can show all seven cards. A separate decision for each item controls visibility, entry and preview. Admin requires admin.enter. Development can show an inert Staff Only preview to others. The local production bundle omits that preview. Four areas remain Coming Soon. Each of The Heavens and The Commons permits development preview for authenticated active users. Each permitted staff section rechecks its own permission.

For a future authorized release, update only the entry's status to `in-development` or `available` after the target and its server-side access checks exist. Extend the existing decision in page.tsx with the approved per-user policy and assign permission references. A Coming Soon item never gets a link. A preview requires explicit visibility and preview approval. An available item needs visibility and entry approval. Authorized cards use an ordinary link without waiting for animation. Unavailable ones are buttons. The independent help and badge controls are siblings. Keep authorization checks at each future resource.

The owner approved Animated Windows in Pass 4A. The server-rendered markup declares each canvas at 176 × 96 from the first render. The scene fills the card width and retains that aspect ratio. There is no layout flag or stored layout choice. Invitation history is account-backed with a bridge for the old browser marker. Development visibility affects which cards appear and never changes their presentation.

Each WebP stores a 176 × 96 environmental backdrop followed by four rows of eight 96 × 88 transparent frames. The player draws the backdrop and places the pose at (40, 4). The shared 125 ms clock updates visible canvases directly. IntersectionObserver, visibilitychange, the motion setting and explicit pause gate the clock. Action frames 8 through 31 play once and return to staggered idle frames 0 through 7. Reduced motion shows frame zero even when an image finishes loading later. Cleanup removes the clock, observers and event handlers. No React frame state or game runtime is involved.

## Community communication

See [The Commons](community.md) for the real-time service, context policy, history pagination, privacy, moderation and transfer design. The existing account is authoritative. Community Management reuses the permission registry and administration audit trail. A signed-in client uses server-sent events for invalidation, then fetches only its authorized projections. The protected account rehearsal remains independently isolated.

## Help contract

The public guide content lives in `src/help/guides.ts`. Dashboard topics and tour steps live in `src/features/directory/guidance.tsx`. See [contextual guidance](contextual-guidance.md) for the shared dialog, hints and walkthrough contract. Keep content separate from delivery so a future topic index can reuse it.

For links use `HelpLink`. For fields and buttons use `useHint(text)` in a client component, spread its `triggerProps` on the focusable control and render its `description` alongside it. Preserve any existing descriptions and handlers when integrating a new control. For native disabled controls use visible explanatory text, link it with `aria-describedby`, and offer a separate focusable explanation when needed. A disabled element cannot be the sole path to guidance.

## Game definitions

[The Heavens](library.md) uses one authenticated directory and one server-side revision service for all definition kinds. The same service resolves dependencies for external consumers. Original pure calculation code is local to this repository. No original server actions, login or database are used.
