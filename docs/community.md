# The Commons · Phase 2A

**In Development** for signed-in members of the dedicated local rebuild. All active plans can participate. The dashboard remains Animated Windows. Return to it from the top of the conversation. The six starter rooms are rows in the rebuild database. Their names and order can change.

## Member guide

- Select **The Commons**. Chat opens in the first active room. Choose **Rooms** to switch conversations, **Chat** to focus, and **People** to find someone. On wide screens Rooms and People toggle their side panels. On phones each opens a full panel. A refresh keeps the selected room when it is still accessible.
- Send with Enter or **Send**. Shift+Enter inserts a line break. Use your device emoji picker or the smile button. Mention a username with @ followed by the exact username and a space. Each conversation keeps its own unsent draft until you leave or reload. A delivery error keeps the text and offers Retry. Keep the text unchanged to reuse the same send ID.
- A number by a room shows unread messages. Open the latest messages at the bottom to mark the room read. Load older pages or search the current conversation. **Jump to latest** leaves the historical view. Times use UTC. The three dots beside each message give the actions available to you. A removed message leaves a marker. Edits and removals preserve a private record.
- Under **People → Members**, search by username or display name. Choose the name to see its public summary, start a message or ask to be friends. **Friends** lists incoming, sent and accepted requests. Requests sent in both directions form one friendship. Membership in a Campaign or access to a character never follows from friendship.
- **Privacy** starts with friend-only presence and messages, open friend requests, optional notices on and no published biography, portrait or badge. Sharing a badge also requires the profile badge switch. Edit profile data in **My Account**. Friends can see Online, Away and Do Not Disturb when connected. Invisible and Offline appear offline. Do Not Disturb suppresses optional notices. Leaving the last live tab takes you offline.
- **Mute** silences notices for one conversation. **Hide** removes it from your list until a new message or a deliberate reopen. **Block** ends friendship, closes direct access, suppresses requests and hides messages in both directions. Review blocks under Privacy. Removing a block leaves friendships closed. Use **Report** on the message before blocking to submit an excerpt. Report a member from their profile.
- **Notices** links back to the relevant message or friends. Mark one or all read. Moderation decisions always arrive. Nothing goes to email or browser push.

## Staff guide

Open **Admin → Community Management**. The staff card uses the same dashboard playback and a new animated noticeboard. The Owner may create a custom role with **Open Admin** plus selected Community permissions. Assign it from **User Management → Inspect → Administrative roles**, review the account, enter a reason, review and confirm. Paid plans confer no authority. Administrator includes all six community grants. No grant gives Migration Center access.

| Permission | Use |
| --- | --- |
| community.rooms | Add or edit public rooms. Lower order numbers appear first. Choose Members, Announcers, Moderators or Closed. Archive to keep history visible and read-only. Clear the checkbox to restore. |
| community.announce | Select a restricted announcement room and post from its usual composer. |
| community.moderate | Use Moderate on a public message or remove a reported public message if you can also review reports. Never removes another person's private messages. |
| community.reports | Review up to 50 pending cases in arrival order. A message report supplies the submitted excerpt. Decide separately whether to act. Record the outcome, give a reason and confirm. Another reviewer must handle your own cases. |
| community.restrict | Mute for 15 minutes, an hour or a day, restrict until restored, or restore early. Members keep reading and safety controls. Inspect current restrictions with separate User Management detail permission. |
| community.history | Page through administrative decisions, reasons and outcomes. General audit history remains separately gated. |

Check the exact member and keep private details out of public reasons. The Website Owner, your own account and accounts beyond your authority are protected from staff removals and restrictions. Report review exposes neither a private conversation link nor adjacent messages. Staff decisions and generic denials use `admin_event`. Case notes and single-message evidence stay in the case record. The site never renders raw message HTML.

## Technical contracts

- `0004-commons.sql` adds 11 tables, a view for symmetric blocks, indexes, six seed rooms and one audited extension of the existing protected role. Existing identity, membership, role assignments, profile, session and audit rows stay intact. Social preferences are optional. No automatic social rows are inserted when a user is created.
- `src/server/community` uses the existing signed session, active profile, fresh permissions and server-derived actor. Same-origin JSON POST requests to `/api/community` are capped at 12 KiB. Reads use one repeatable-read snapshot. Writes take the shared staff lock and a short Commons ordering lock for access checks, pair creation, request deduplication, ordering and commit. Permission changes use the existing exclusive staff lock. Each message has a server sequence, author, stable room UUID and unique per-author request UUID. Five messages per three seconds, 30 per minute, 1,000 UTF-16 code units per message, ten mentions and ten reports per ten minutes bound the main writing paths.
- `community_room` separates global, direct, campaign and session contexts. Direct pairs use database text ordering and a unique constraint. Server queries apply account eligibility, both block directions and participant checks before reading the directory, thread, reply, report or profile. `community_reader` holds monotonic read positions, mute and hide. An indexed descending keyset fetches 31 rows to display a chronological 30 with a continuation. Search uses a literal case-insensitive substring within that room. Revisions keep previous text. No public API exposes those records. Unread counts exclude self, removed text and blocked authors.
- `/api/community/live` uses one shared PostgreSQL LISTEN connection per active route instance, transaction-bound NOTIFY and one EventSource per page. The browser receives only generic invalidations, readiness, expiry or heartbeat signals. Direct changes reach participants. Public changes invalidate directories. The browser coalesces bursts, ignores superseded reads, reloads on readiness and visibility changes, and reconnects with jitter and exponential delays up to about 20 seconds. The database is authoritative. Missed messages survive offline and are paged like other history.
- A tab lease references a real session. Heartbeats every 20 seconds recheck admission. Disconnect removes a lease and a 55-second expiry covers abrupt loss. Queries exclude expired leases and sessions even before cleanup. Reading the latest visible page advances the position. Search and older pages keep unread counts intact. Other rooms send counts, without histories. The tavern uses the 125 ms visible-only dashboard clock, account and device motion settings, and pause.
- `community_notice` stores recipients, typed causes, message references and generic moderation text. Extend the type registry, authorization check, preference policy and navigation resolver together for future invitation, Campaign, Session or marketplace notices. No delivery jobs are present.

## Future contexts and preservation

The `scoped` policy accepts server-derived participation, parent identity and separate posting rights. Only Commons global and direct rooms are exposed today. A future Campaign service must resolve owner or membership rights on every read, post and subscription, then use the same room, message, notice and cursor services from Campaigns and Convergence. Session rooms must attach to their actual retained Session and be preserved with it. Add enforced parent references once those records exist. Never use friendship, account payment or browser claims for admission.

A public presentation currently resolves the account plus the approved default seal or opt-in sanitized portrait. The appearance union can later resolve licensed character or cosmetic artwork after authorization. Keep the stable underlying account for privacy, reporting, moderation and attribution. A future shared location could reuse presence and scoped messages after the owner defines location access, gathering and movement policy. No private sheets, proximity engine, walkable scene or character creation is present.

### Future communication transfer

Use the [account crosswalk and module safeguards](migration.md). The Community module remains disabled. Rehearse an authorized versioned selection, compare immutable references and source revisions, quarantine conflicts, review checksums and outcomes, validate target authorization with denied readers, and test repeat, incremental change, interruption and reversal before activation.

| Reviewed source | Required preservation and transformation |
| --- | --- |
| chat_room.id, slug, name, scope, is_archived, created_at, updated_at | Map source namespace plus numeric ID to a stable target UUID. Retain slug aliases, original times, scope and archive state. Compare seed rooms explicitly. Names alone cannot establish identity. |
| chat_room.campaign_id | Hold until that Campaign has an approved mapping and active access rules. The reviewed enum has no Session value. Inventory separate Session provenance and require mapped parents before creating any Session association. |
| chat_room_member.room_id, user_id, joined_at | Resolve both links and preserve join history and historical access. Direct rooms require exactly two distinct mapped participants. Hold duplicates, missing members and disputed visibility. Never widen access to global. |
| chat_message.id, room_id, author_user_id, client_request_id | Keep a durable message crosswalk, exact author and request provenance. Assign target sequence IDs in verified chronological order with source ID tie breaks. Map opaque request strings to namespaced UUIDs. Reconcile or hold any overlap with newer messages. |
| content, created_at, status, deleted_at, deleted_by_user_id, deletion_reason | Preserve original text, verified time zone and timestamps, lifecycle, moderator mapping and private reason. Keep deleted text redacted. Preserve historical decision evidence separately from current administrative actions. Resolve missing actors and invalid states before release. |

Check message and member counts per scope, source IDs, joins, orphans, duplicate requests, deletions, direct visibility and unchanged source versions. Freeze a final delta after authorization. Preserve unsupported source facts and externally referenced assets in the protected register. A later change or new reference blocks automatic reversal. No historical records were imported.
