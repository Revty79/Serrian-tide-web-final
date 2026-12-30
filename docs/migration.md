# Migration engine and independent data preservation

See the [owner guide](migration-owner.md), [source table and dependency register](migration-register.md), [baseline identity policy](data-migration-requirements.md) and [Phase 1 authority](accounts-and-authority.md).

## Evidence boundary

The rebuild baseline for this assignment is cd5b3505c44af8fc8efda4a56075804a8bd0f1fa. The original checkout moved from 0bca5f677524139595c3b90c2ac312f43a6450b9 to 694f31a75492fe9c042d954e3ae5304915d30d3c during review. The schema, Drizzle history, authentication configuration and package definition were unchanged between those commits. The register pins the latter release and 0195_campaign_creatures. STActual 7344e2a4f99774d99321c16c5facdd64d6e8c308 supplies historical context only. No legacy dump, live website, external integration or shared database supplied accounts.

The original uses Better Auth 1.7.1 with Drizzle, PostgreSQL, immutable usernames, an automatic player role and a custom recovery-code plugin. The rebuild uses Better Auth 1.7.32 and pg with the same immutable username option. Both accept passwords of length 8 through 128. Synthetic sign-up uses the installed original library, original Drizzle schema and adapter plus a matching registration hook in isolation. It omits mail, callbacks to the original site and recovery-code issuance. Actual sign-in uses the rebuild. Never import provider grants, authentication sessions, cookies, verification or recovery material. A recognizable stored format alone cannot verify an individual's password.

## Field mapping

| Source | Destination and checks |
| --- | --- |
| user.id | Identical text primary key. Keep the source namespace and crosswalk. Any collision stays unresolved. |
| username, display_username | Preserve the canonical username and displayed case separately. Require the rebuild's ASCII 3–30 character rule and exact case-fold match. Missing display case can be reviewed. Unsupported Unicode usernames stay on hold. Unicode passwords remain supported. |
| name | Original display name. Subsequent source-only display name changes require a deliberate preview and confirmation. |
| email, email_verified | Compare case-insensitively. Preserve original spelling in protected history. Normalize for sign-in and preserve the boolean exactly. No verification inference. |
| created_at, updated_at | Map into createdAt and updatedAt using an explicitly confirmed source time zone for timestamps without zones. Preserve account and provider dates. |
| image | Retain a private reference for separate file review. Never load a remote URL or trust bytes as a new profile image. No biography or per-user theme exists in the reviewed identity table. Site appearance settings are global. |
| account.id, user_id, account_id | Preserve provider row ID and stable user relationship. For local credentials the provider account ID must equal the user ID. Refuse orphaned, duplicate or ambiguous records. |
| provider_id, issuer, password | Only the supported local credential issuer and provider with one compatible stored credential qualify. Transfer the stored representation directly through a bound parameter. Preserve issuer for review. Original uniqueness uses issuer and account identity. Destination uniqueness uses provider and account identity plus one credential per user. Unsupported issuers require review. |
| user_catalog_preferences | Preserve six visibility settings and dates privately. Race, creature, skill, derived ability, equipment and inventory preferences have no matching active destination yet. Never overwrite newer dashboard or guidance choices. |
| user_role | Preserve every original role and date. All eligible imports start with Player, no staff rights and no new billing or license records. Keep the Campaign host and participant references separately. |
| Restrictions | No separate suspension flag was found in the reviewed identity schema. Unknown identity columns stop export. Archived or restricted fixtures remain unresolved. Verify any out-of-band holds before authorizing a real rehearsal. |
| user_password_recovery_code, session, verification, provider access and refresh fields | Excluded in the SELECT lists and package. No recovery identifiers, reusable sessions, external provider grants or bearer material are transferred. |

An unrestricted identity may sign into an isolated rehearsal as Player. Legacy G.O.D. and Admin rows are historical obligations to review with the owner. Denying unapproved staff access can temporarily remove legacy capabilities. Automatically translating them would risk unauthorized control, extra hosting and commercial privileges. No historical tester or creator status conveys Ascendant, publishing, ownership or a paid plan. Preserve the separate [current plan and price matrix](accounts-and-authority.md#plans-terms-and-hosting). The import has no commercial write path.

## Modules and source versions

The source-only register reconciles SQL table names with the current Drizzle snapshot. Its foreign-key and unbound actor lists are reference metadata. It is neither a database definition nor a complete logical map of values embedded in documents. No inactive category has an extractor for gameplay payloads. Unbound actors, JSON references and cycles need individual validation when a domain is authorized. Retain archive markers and historical version keys. Review drift with the source tree checked out separately and the following command in the rebuild.

```powershell
node scripts/transfer/register.mjs D:\serrian-tide-website
```

Inspect the resulting diff and approve changes before accepting another release. The account package carries source commit, ordered SQL digest, final source version, batch, format, source zone and capture time. The comparison fingerprints each record with its retained evidence and the corresponding target state. Unseen accounts can qualify for creation. A mapped, identical state skips. Compare source-only edits, destination-only edits and simultaneous changes independently. Only a reviewed source-only name edit with an identical credential and other original fields is eligible. Changes to identity, permissions or credentials stay on hold. A missing or archived source record never instructs deletion.

The category list lives in src/features/transfer/catalog.ts. The framework topologically orders dependencies, rejects missing or cyclic dependencies and resolves prior IDs in transfer.identity_map. Store stable source, domain, old and new keys, batch and both versions within the same transaction as the records. The private history keeps preference, legacy role, provider issuer, original email, artwork reference and relationship evidence. Unresolved identities stay in the original package and review manifest. No links are reassigned.

Add a category only after its destination is verified. Register its stable ID, label, requirements and readiness. Define bounded read projections, classify each row, provide a reversible transform and validator, and implement its own dependency and rollback checks. Reuse the ordered graph, versioned crosswalk, authorization and audit pattern. Test interruption, repeats, drift, reference integrity, blocked reversal and restore before enabling it. Only account execution is wired. A ready destination alone never switches a migration on.

1. Establish verified identity mappings first. Community rooms can later follow the account map when separately authorized, then conversation membership and authorship.
2. Inventory original assets and rights before attaching artwork. Transform approved definitions and dependent equipment after their source catalogs.
3. Resolve Worlds, geography, versions and related assets. NPCs and shops depend on applicable Worlds and definitions. Defer unresolved parents.
4. Campaigns require account, game and applicable World links. Characters follow Campaigns and their catalogs. Convergence and messages scoped to Sessions require their own Session parents.

## External assets

The original operations inventory documents three configurable private roots. Preserve every referenced revision, original, derivative, manifest, digest and ownership record, including archived content. Keep files outside public routes. Account export copies none of these roots.

| Authority | Preservation and later test |
| --- | --- |
| SERRIAN_ASSET_ROOT | Atlas original uploads and retained 1536, 768 and 128 versions. Verify object bytes, usage and attribution with each asset row. |
| SERRIAN_TERRAIN_ROOT | Immutable elevation tiles and refinement history. Verify version bindings and numerical tile integrity. |
| SERRIAN_RASTER_ROOT | Retain manifests, source originals, indexes, numerical and shaded tiles, categorical layers and hard-link relationships within the new copy. |
| Release and database | Keep matching public artwork, sprites, bundled tilesets, sheet metadata, pinned versions, licensed dependencies and database-backed art. Confirm exact asset and license versions before rendering. |
| External or local-only | Preserve URL provenance in the private inventory. Do not fetch untrusted URLs. Browser-only drafts, downloads and source import folders need separate owner-assisted retention. |

## Execution

Use Node 24 and PostgreSQL 18 on the Windows workstation with the existing read-only source checkout and its installed dependencies. These commands start fresh, private PostgreSQL instances on loopback with random credentials. The CLI accepts an alternate original checkout as its final path argument for synthetic tests. No command takes a destination connection string.

| Command after npm run transfer -- | Behavior |
| --- | --- |
| inspect or schema | Initialize a clean target from reviewed rebuild SQL and check the isolated source projection. |
| dry-run, conflicts or plan | Construct and compare a synthetic package. Show aggregate outcomes and, in conflict or plan mode, anonymous references and reasons. Account tables remain unchanged. |
| rehearse, validate, reconcile, retry or rollback | Run an atomic failure, import, validation, repeat and independent restoration. The full safety sequence runs even when requesting just one check. |
| verify | Also start isolated browser authentication, recovery and restart checks. |
| test-center | Exercise actual Owner, Administrator and ordinary accounts against the private worker and browser UI. |
| center | Keep the synthetic worker active for manual Owner testing until stopped. |

The source reader uses a separate restricted role in a repeatable-read, read-only transaction. It rejects privileged roles, unexpected table writes, row security masking and incompatible projections. The rehearsal creates serrian_tide_migration_source and serrian_tide_migration_rehearsal only inside a freshly initialized temporary cluster. Assertions bind operations to the current marker, role, database and loopback address. A new serrian_tide_migration_restored receives the pre-import dump. No DROP DATABASE command, existing database replacement or historical SQL replay exists.

Browser tests launch a temporary copy of the current Next app, substituting only the two allowed database identity constants. They use fresh signing material and a separate profile for development recovery. The real guard and development inbox remain untouched. The CLI compares the full pre-import table and sequence state with the isolated restore. A failed transaction has no partial identity or benefit. Refreshing the Center retrieves the active worker's persisted job history. A new synthetic lab starts fresh. Retention and recovery of real crosswalks must use protected durable storage before real execution.

## Center trust boundaries

Both page and API check Website Owner independently. Eight reserved scopes cover viewing, inspection, preview, conflict review, execution, history, reversal and source configuration. Delegation remains disabled. Execution, configuration, decisions and reversal require a recent sign-in or current password confirmation. Only a bounded same-origin JSON request reaches the service. The server accepts neither SQL nor a client-supplied URL. The worker descriptor lives under the private OS profile during a local rehearsal. It never belongs in Git.

The package path uses an authenticated encrypted pair pinned by an independently checked receipt. The Center accepts only the worker's authorized pair. The reference adapter has its own short-lived key and loopback endpoint. Its one operation projects noncredential identity and role summaries only. Both directions use authenticated encryption with one-time challenges and expiry. It rejects arbitrary field, table, route and operation requests. A later remote adapter must require a pinned HTTPS peer, restricted source service identity, explicit owner approval on both ends, an approved category allowlist, release checks, key rotation and an audited read-only contract. No production endpoint, vendor or permanent database connection exists.

A dry run rechecks the selected IDs and state. Starting requires a reviewed, matching proposal, reason, deliberate phrase and verified archive. One running job is allowed. Progress is separate from the atomic account write. A stop triggers rollback. A failed job stays failed. Verification compares post-write identities and history. Job reversal checks the recorded versions and refuses later activity, roles, grants or dependencies. Only unchanged introduced records or a tracked safe name edit can be reversed. Future domains must add their references to the safety check before activation. No whole-database control is exposed. The worker writes filtered migration events through the Phase 1 audit function to the isolated destination only. Ordinary audit entries never contain exported payloads or credentials.

## Community module boundary

[Phase 2A mapping](community.md#future-communication-transfer) records the future room, participant, message and moderation transforms. The module remains disabled. Preserve the account crosswalk, Campaign and Session dependencies, room visibility and source provenance. New communication references are downstream account dependencies and must prevent an unsafe reversal.

## Library register

The Owner-only Center shows the definition and appearance keys, conversion order and review conditions described in [the library guide](library.md). The readiness helper only reconciles synthetic references. No content transfer or historical extraction is enabled.
