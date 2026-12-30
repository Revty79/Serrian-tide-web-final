# Phase 2A · The Commons

**In Development for owner review.** The fifth dashboard card now opens The Commons for active local members. Admin retains its own authorization. Five other destinations remain Coming Soon. No production access, historical import, content implementation, deployment or Phase 2B work occurred.

## Local review

1. In the rebuild directory run `npm run dev`. Open the exact printed local address, typically [the dashboard on port 3100](http://127.0.0.1:3100/dashboard). A busy preferred port is handled by the launcher. Use the same address in separate browser profiles for different members. The workstation remains loopback-only.
2. Sign in and choose **The Commons**. Post in General, switch rooms, try **Take a Tour** and open **People → Privacy**. A second local member can accept a friend request and open a private thread. Real posts made in the development site persist.
3. Choose **Admin → Community Management** with an authorized role. Inspect the current grants, room order, Announcements and reporting workflow. For narrow delegation use a role with **Open Admin** plus the needed community grant. The [member and staff guide](../community.md) includes the role matrix, service boundaries and future dependencies.
4. The separate **Migration Center** still requires a deliberately [confirmed Website Owner](../accounts-and-authority.md#one-time-website-owner-setup). See the [rehearsal guide](../migration-owner.md). This page handles synthetic identity rehearsal only. Community transfer remains disabled.

## Review and design decisions

Reviewed the rebuild's Better Auth flow, profile and authority services, session suspension, user inspection, audit and permission registry, migrations, dashboard, artwork, help, account tours and operating records. The original source reference was 694f31a75492fe9c042d954e3ae5304915d30d3c. No original files or services were changed.

- Reviewed the reference `app/commons/page.tsx`, `app/chat/chat-workspace.tsx` and `db/chat-schema.ts` under src. The workspace separated homes but cleared its single draft while changing rooms. Preserve a draft per conversation for this tab. Keep unsent private text out of local storage.
- Reviewed `features/chat/chat-service.ts`, `chat-home.ts`, `chat-action.ts`, `chat-interface.ts`, `chat-live-events.ts`, `chat-live-connection.tsx` and `scoped-chat-service.ts`, the Convergence communication page and chat service tests. Retained the concepts of explicit room scope, server authorization, chronological cursors, database invalidation, repeat-safe sends and soft deletion. Replaced the legacy slug routing and inherited roles with stable independent identities, existing rebuild permissions and a single active stream per page.
- Added persistent public and direct conversations, replies, history search, notices, profiles, friendship, privacy and blocks. Active members can use The Commons regardless of plan. New accounts start with friends-only presence and direct messages, open friend requests and opt-in sharing of personal profile details. Original artwork, dashboard clock, help, first-visit preferences and guided tour are reused. The Community Management card adds an animated noticeboard.
- Versioned migration `0004-commons.sql` adds 11 tables and a symmetric block view. The protected Administrator role gains six supported community permissions. Membership, assignments, owner protection and earlier audit history remain intact. No custom role was promoted. A local verified private PostgreSQL archive of 18 existing tables was created before the upgrade. The authenticated user, provider, session and verification counts stayed 1, 1, 1 and 0 across the change. Post-upgrade checks found zero pending changes.
- Staff can configure public rooms, publish announcements, review reports, remove public messages and restore restricted accounts. General user inspection shows current restrictions only with the relevant separate permission. Private reports retain one excerpt and a reason. Audit entries contain no excerpt. The [technical guide](../community.md#technical-contracts) covers transactions, presence, deduplication, identity and context boundaries. The [future transfer map](../community.md#future-communication-transfer) covers room membership, messages, timestamps, deletion, moderation and dependency order. Future Campaign, Session, location and character presentation work remains separate.

## Verification

All final commands below exited 0. Browser and database tests used disposable identities. The multiplayer suite runs an independent local production bundle against a disposable PostgreSQL cluster. All migration rehearsals used isolated synthetic data.

| Command | Observed result |
| --- | --- |
| `npm run db:check`, `npm run db:backup`, `npm run db:migrate`, `npm run db:check` | Local identity, archive contents and checksums verified. Only 0004 was pending and applied. No Better Auth changes. |
| `npm run test:migrations` | Clean install and upgrade passed, including repeated application, checksum rejection, preservation and database restart. |
| `npm run test:community` | Parent scope, read and write boundaries, concurrent sends, crossed requests, notifications, rate limits, expiry, redaction, privacy, case isolation and persistence passed. |
| `npm run test:commons` | Four simultaneous members, two-tab presence, lost response retry, intervention, live revocation, keyboard and mobile actions, all eight sizes, desktop and mobile axe, browser console and cross-engine delivery passed. |
| `npm run test:foundation`, `npm run test:directory` | Account authority, hosting, entitlements, concurrent limits, revocations, owner protection, directory and preview policy passed. |
| `npm run test:phase1` | Account and role management, invitation preferences, eight staff animations, browser engines, responsive layouts, tours, suspension, forced logout and restarts passed. |
| `npm run test:dashboard`, `npm run art:dashboard` | Chromium, Firefox and WebKit passed all seven scenes, actions, reduced motion, tours and saved preference rejection. The new noticeboard was the only added sheet. |
| `npm run test:auth`, `npm run test:restart` | Session, account, recovery, logout and restart checks passed. |
| `npm run test:transfer`, `npm run transfer -- verify`, `npm run transfer -- test-center` | Five unit checks passed. Six of 21 synthetic identities entered the isolated lab, 15 remained held and four destination-only accounts survived. A retry found six unchanged. Login, restoration, owner-only inspection, cancellation, decisions, incremental comparison and guarded rollback passed. |
| `npm run typecheck`, `npm run lint`, `npm run build`, `npm test` | Type checking, lint and production build succeeded. All 93 browser tests passed. |
| `npx playwright test` with SERRIAN_PREVIEW_PORT set to 3100 | Nine development checks passed. |

### Multiplayer evidence

Four Chromium contexts joined General. A 41-row synthetic history exercised older pages and literal search. Switching away and back preserved a draft. An inactive room gained an unread count. A reply followed its edited source, and removal left a marker. Dropping the HTTP response after a successful insert then pressing Retry produced exactly one stored row. Offline and online browser transitions recovered the missed post exactly once.

A second tab closed without taking its account offline. A friend observed Away, Invisible as Offline, and Online. The test created a private pair, reloaded, muted and hid it, and reopened after a new message. Neither another member nor the Owner could read or post to it. Reporting exposed only one line. Blocking prevented interaction and hid shared-room messages. Unblocking restored public visibility.

The Owner created and reordered a room, changed its name and posting rule, archived and restored the same UUID, and posted an announcement. A private report was reviewed, a reported public post removed, a member muted and restored, and audit rows checked. A limited moderator received only the single permitted Admin card, failed to open unrelated records and could not restrict the Owner. Revocation removed the active page and denied another request. Suspension ended access. Firefox and WebKit sent live messages to Chromium.

Earlier runs exposed a missing component during route assembly, link and lint issues, selectors that confused reply text with originals or changed after confirmation, heading order, a pause frame reset and a resize scroll issue. The route now builds and the site responds. Button widths accommodate Search and Find. The gallery and final checks use the corrected implementation.

## Performance and decisions

- One shared database listener per active route instance, transaction invalidations, 125 ms burst coalescing, one 20-second presence heartbeat per tab, inactive room counts and at most 30 displayed messages per page. Frame playback stops for hidden or off-screen artwork. Ordinary local use was exercised. No production capacity or latency claim is implied.
- The current service orders community writes with a shared ordering lock. Directory counts, literal text search and full friend lists can cost more as history grows. Measure representative volumes and tune before a broader launch. Long-lived connection limits, multi-instance deployment, abuse operations, retention and staff escalation need review. The server uses plain text and restricted projections. No end-to-end encryption is implied.
- Review the initial room names and policies, default privacy, moderation limits, history retention, owner-only operations and future import policy. Drafts survive room changes within a tab. Reloading intentionally clears unsent text. No external notifications, uploads, voice, movement, new game systems or real transfers were enabled.

## Local evidence

[Open the full screenshot gallery](../../artifacts/commons/review.html) · [Desktop](../../artifacts/commons/commons-1920.png) · [Laptop](../../artifacts/commons/commons-1366.png) · [Tablet](../../artifacts/commons/commons-768.png) · [Phone](../../artifacts/commons/commons-360.png) · [Direct](../../artifacts/commons/direct.png) · [Mobile navigation](../../artifacts/commons/mobile-rooms.png) · [Privacy](../../artifacts/commons/mobile-privacy.png) · [Community Management](../../artifacts/commons/staff.png) · [Delegated moderator](../../artifacts/commons/delegated.png). Evidence is ignored locally and regenerated by the browser suite.

## Git

The baseline was 8148f04. Implementation and verification are in 39a3d746. Use `git log -1 -- docs/pass-reports/phase-2a.md` for the report checkpoint. Only the independent rebuild repository is used.
