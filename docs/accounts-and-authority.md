# Accounts, authority and hosting

See the [Phase 1 report](pass-reports/phase-1.md), [environment](environment.md), [guidance](contextual-guidance.md) and [future migration](data-migration-requirements.md).

## Give another account a role

1. Choose **Admin → User Management**. Find the other account, choose **Inspect** and check the exact username.
2. Under **Administrative roles**, review current and effective permissions. Choose an **Assign role** option, enter a reason, select **Review assignment**, check the account and permissions, then **Confirm change**. Removal is beside the current assignment.
3. If the picker is missing, check for self-assignment, protected accounts, roles already held or no eligible custom roles. An Administrator can delegate eligible custom roles within their own authority. Only the Website Owner grants or removes Administrator, delegates a role with delegation power, or creates and edits roles.
4. As Owner, open **Admin → Roles & Permissions → Create role**. Give it a name and description. For a directory reader select **Open Admin** and **Browse accounts**. Save with a reason, review and confirm. Assign it on the recipient's account. Retirement preserves assignments while stopping permissions. Check the affected account count before editing.

## One-time Website Owner setup

This establishes one permanent operator. No transfer or second owner is supported. Skip this for routine testing. Registration order gives no authority.

1. Sign into the intended existing rebuild account. Check its username, capitalization and email in **My Account → Account Settings**.
2. Open **Local Website Owner setup**, re-enter the current password in the browser and choose **Request local confirmation**. Keep that session open. Never use someone else's request or share the private request ID.
3. Within ten minutes open a private interactive PowerShell terminal on this workstation.

```powershell
Set-Location 'D:\Serrian-tide-web-final'
npm run owner:assign
```

4. At the prompts enter the exact username, the private request ID from the same session, then the displayed confirmation phrase consisting of ASSIGN, one space and the exact username. Cancel with Ctrl+C if anything differs. Keep IDs out of command arguments, screenshots and reports. Never enter a password into this terminal.
5. Refresh Account Settings and check for **Website Owner**. Inspect **Admin → Activity Logs**. If a request expires or the session changes, start a fresh request from the intended account.

The local command checks the database guard, authenticated request, exact username, live session and active profile. A transaction lock and singleton constraint protect assignment. Success records the event and clears pending requests. Further bootstrap is refused. Authority is independent of names, roles and memberships.

## Identity and private data

Better Auth retains the stable ID, credential provider, username, original capitalization, email, verification flag and sessions. A name change leaves ownership links intact. The profile holds biography, portrait, badge choice, status, last successful session issuance, motion, hints, tour preferences and seen directories. An insert trigger initializes a profile and free membership. Existing users were backfilled without credential replacement. Earlier sign-ins without an observed timestamp stay unknown.

| State | Effective behavior |
| --- | --- |
| Active | Valid sessions may enter subject to required verification and each separate permission. |
| Suspended | Sign-in and protected operations stop. Sessions are revoked. Data remains. Restore explicitly. |
| Disabled | Same restrictions, recorded separately for an indefinite hold. No automatic reactivation. |
| Pending | No session admission. A verified identity workflow is required. Ordinary status changes cannot bypass this state. |

Local registration allows unverified email. Verification delivery and username or email changes remain closed. Changing a password or revoking other sessions requires the current password. A password change clears outstanding recovery records and owner requests. Recovery continues via the development inbox. See [OWASP authentication guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html).

Portrait uploads allow 2 MiB and 16 million pixels. The server decodes and checks the claimed PNG, JPEG or WebP format and single-page metadata, rotates, crops and re-encodes to 320 × 320 WebP up to 256 KiB. Only sanitized bytes count toward storage. The fallback uses local official artwork. See [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). The private account view remains separate. The Commons shows display name and username. Biography, sanitized artwork and a profile-enabled badge need explicit public sharing. Public summaries omit internal IDs, email, private notes, sessions, credentials and verification details.

## Final permission matrix

Use the registry in `src/features/members/model.ts`. The Owner has every supported capability. Administrator includes all 20 rows with the limits below. Active custom roles combine by stable key. Each operation requires Open Admin, its own grant and all transitive prerequisites. Membership supplies no staff permissions. Only the Owner changes role definitions, grants Administrator or manages Ascendant. No one can use an administrative form to grant themselves rights, edit the Owner account, transfer ownership or permanently delete accounts.

| Permission | Allows | Additional requirements or limits | Sensitive |
| --- | --- | --- | --- |
| admin.enter | Open Admin | Only granted sections appear | No |
| users.read | Browse names and states | Additional fields checked separately | No |
| users.detail | Inspect identity, dates and verification | users.read | Yes |
| users.email | Read and search email | users.detail | Yes |
| users.manage | Correct display name, change status, revoke sessions | users.detail, eligible targets only | Yes |
| plans.read | Review plans and terms | Account inspection needs users.detail | No |
| plans.assign | Grant or end manual memberships | plans.read and users.detail, Owner controls Ascendant | Yes |
| plans.manage | Edit shared plan definitions and hosting rates | plans.read, Owner controls Ascendant | Yes |
| slots.read | Inspect capacity and entitlements | Account inspection needs users.detail | No |
| slots.manage | Grant or reverse manual allowances, hosting and licenses | slots.read and users.detail, verified purchases protected | Yes |
| roles.read | Review roles and grants | Account inspection needs users.detail | Yes |
| roles.assign | Delegate permitted custom roles | roles.read and users.detail, within existing authority | Yes |
| audit.read | Search activity and open prior and resulting values | Read only | Yes |
| community.rooms | Configure public rooms and posting | No private room editing | Yes |
| community.announce | Post announcements | Restricted announcement rooms | Yes |
| community.moderate | Remove public posts | Protected targets remain protected | Yes |
| community.reports | Review open cases | Reported excerpts only | Yes |
| community.restrict | Mute, restrict and restore | Protected targets remain protected | Yes |
| community.history | Review moderation decisions | Community events only | Yes |
| overview.read | Review aggregate counts and service responsiveness | Recent activity needs audit.read | No |

Each protected request checks the signed session and active profile. `protectedRead` reads authority in a fresh read-only snapshot. `can` checks the registry. Filter fields and search conditions before returning data. Never trust UI visibility or browser role claims. Revocation applies to the next request. A previously authorized document may retain old data until refreshed. See [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

Use same-origin JSON POST to `/api/manage` for changes and `/api/browse` for private searches. The server checks host, origin, content type and size. `manage` locks before rereading the actor, verifies the target and rolls a proposed change back for review. Confirmation reruns checks and compares a digest over actor, target, reason, change and impact. Stale or unauthorized changes cannot commit. Delegates cannot manage another delegator, a protected Administrator, the Owner, themselves or a target with rights they lack. Affected-account counts appear before role, plan or product edits.

`admin_event` stores time, action, actor, subject or reference, reason, prior and resulting state, and outcome. Successful changes commit with their audit record. Recognized failed administrative operations by signed-in actors get a generic failure record after rollback. No editing endpoint exists. Keep private details out of reasons. A local operator event can have no account actor. History is read-only in the app. Database-level tamper protection is outside this implementation.

## Plans, terms and hosting

All four plans allow unlimited Campaign participation. Joining costs no hosting slot. Benefits cover gameplay, authorized characters, community access and eligible products. No character quotas or unfinished destinations are enabled. Use stable IDs in rules and read names, badges, features, prices, availability and allowances from the database.

| Initial plan | Monthly USD | Annual USD | Hosted Campaigns | Personal Worlds | Pool | Publishing eligibility |
| --- | --- | --- | --- | --- | --- | --- |
| Player | Free | Free | 1 | 0 | 2 GB | No |
| G.O.D. | $4.99 | $49.99 | 3 | 1 | 10 GB | No |
| Creator | $9.99 | $99.99 | 7 | 3 | 25 GB | Yes |
| Ascendant | Complimentary lifetime | Owner grant | Unlimited | 9 | 50 GB | Yes |

Ascendant includes standard Creator benefits without staff authority or third-party licenses. Player must stay active with at least one Campaign. Retirement closes new grants while preserving current terms. Changes to benefits and package size affect current eligible accounts. Review impact first.

- `membership_term` keeps the free baseline and at most one open higher term. The effective view selects unclosed terms with inclusive starts and exclusive ends. Returning to Player closes the higher term. Timed complimentary access needs a date. Lifetime terms have no end. Development grants are labeled. Cancellation at period end preserves access until expiry. No renewal or billing runs.
- `hosting_term` adds independent dated units of a configured `hosting_product`. Any plan can have multiple units. One Campaign slot costs $2.99 monthly, one personal World slot $4.99 monthly and 5 GB $0.99 monthly. No annual add-on prices exist. Slots never imply storage. Membership changes leave hosting terms untouched.
- `allowance_grant` keeps permanent exceptions, temporary bonuses and corrections, including grants predating hosting. An authorized reversal records actor, time and reason. Ordinary add-ons belong in hosting. Manual operations cannot claim verified payment or reverse verified commercial grants. Use unique references per entitlement category for idempotence.
- `limits` adds included, recurring, permanent and temporary quantities. Null included means unlimited. Missing usage means tracking awaits integration and new creation fails closed. Finite remaining capacity bottoms out at zero. A Player with two extra Worlds and three extra Campaigns has 2 Worlds and 4 Campaigns. The same extras yield 3 and 6 on G.O.D., 5 and 10 on Creator, then 2 and 4 on Player if still active.
- `storage` uses one pool per owner and integer bytes. One decimal GB equals 1,000,000,000 bytes. Creator with three 5 GB packages has 25 + 15 = 40 GB. Only saved profile artwork is currently measurable. `measure` groups canonical physical keys by responsible account and resource category, skips official assets and rejects conflicting sizes. Extend the inventory for maps, art, sprites, tilesets, Worlds and Campaigns before enabling those writes. Use `checkSpace` with the net byte change in the same locked transaction. Reductions remain possible when over capacity.
- On expiry or downgrade preserve ownership and resources. Block increases beyond capacity, display why and permit recovery when space returns. Future policy must support user selection, retention and export of original creations. Archiving, reactivation, editing, publication rules, export implementation and retention durations need owner approval. No automatic deletion or unlimited indefinite free cloud retention is promised.

## Content and commercial boundaries

Resolve one resource's creator, owner, official and publication flags, scoped collaboration, participation, editing, control, usage, purchase, publishing and redistribution rights from authoritative records. Use `authority` and `eligibleForReview` in `src/features/members/ownership.ts`. Validate the resource type and action at its server boundary. Staff status never implies ownership. A collaborator may lack edit authority. A purchase may permit use without redistribution.

`world_license` binds one active permanent license and dedicated hosting entitlement to a purchaser and specific edition. References are unique. The edition, purchaser and license cannot be silently changed. Use a protected shared original with customer-specific overlays, uploads and permissions. Never convert it to personal capacity. Charging personal modification storage, edition upgrades, distribution terms, reversals and the cost of permanent hosting require owner review. No customer copy or actual World is created.

Rates are integer USD cents parsed and displayed with integer arithmetic. Future billing should preserve independent subscription lines, quantities and periods even on a consolidated bill. Attach verified evidence and idempotent receipts before opening a commercial write path. Manual records must never serve as payment evidence. CommercialReview separates sale price, processing, other transaction expenses, taxes, refunds, creator proceeds and separately approved platform costs. The cost-recovery goal is about 90% or more to creators where practical after disclosed expenses. No fixed commission, provider, payout, tax or payment processing exists.

## Future integration examples

These are contracts for future systems. There are no creation, sale or publishing routes.

| Future action | Required integration |
| --- | --- |
| Create a Campaign | Verify active session and eligibility. Call `withSlot` for campaigns with a real active-host count and insertion on its transaction. Record the owner and Campaign-specific host. A free Player may act as its G.O.D. |
| Create a personal World | Resolve the owner. Count only personal Worlds in `withSlot` for worlds. Check net storage and persist the resource and ownership together. |
| Join a Campaign | Check invitation, admission policy and participation rights for this Campaign. Do not consume a hosting slot. Check character control and live session authority separately. |
| Edit another person's shared World | Require an edit grant on the correct World and revision. Recheck dependencies and storage responsibility. Mere use or a license is insufficient. |
| Publish a creation | Resolve effective publishing eligibility, ownership or authorization, and dependencies. Require redistribution rights through `eligibleForReview` before a separate publishing review. |
| Use a purchased World | Check license scope and `dedicatedHost` for that exact account and edition. Enforce one instance per license transactionally. Keep the baseline shared and protected. Five purchases coexist with three Creator personal Worlds and survive return to Player. |

Resolve session and context again within the critical section. The slot helper serializes an account on its profile row under a shared transaction lock. Count and insert with the same connection. Administrative changes use the matching exclusive lock. A capacity check alone never authorizes a write. Require authoritative counts, storage and ownership checks for each future resource.

## Definition access

All active Players can author personal definitions independently of hosting allowances. The Website Owner or staff with Open Admin and Manage official definitions can maintain official work. Private work needs its own access. A scoped grant can convey view, edit, use or redistribution. Existing staff roles gain no automatic private access. The pooled ledger counts retained personal artwork once per owner and digest, plus the current avatar.
