# Account and data preservation

Current production accounts and their retained information must survive the rebuild. The owner will authorize a separate migration pass. This document records preservation requirements and source-level findings. It grants no data access.

## What must survive

| Domain | Required continuity |
| --- | --- |
| Identity | Preserve each user identity, stable ID, username, email address, verification state and ownership relationships. Resolve collisions explicitly without silent merges or reassignment. |
| Credentials | Preserve compatible password credentials and the information required to verify them. Never collect plaintext passwords for migration. Document incompatible cases and obtain approval for a recovery path before cutover. |
| Profiles and access | Retain profiles, roles, memberships, permissions and restrictions. Check that access is neither lost nor broadened. |
| User-created content | Preserve retained content, authorship, ownership, cross-references, history and visibility, including private material. |
| Purchases and entitlements | Reconcile purchases and their account associations, rights and access history without duplicate grants or charges. |
| Associated assets | Preserve files, metadata, ownership, version links, references and private access boundaries alongside database records. |

## Decisions and evidence needed before migration

Inventory approved sources and retention requirements without exposing personal data in reports. Document identity mapping, compatibility, dependencies, unresolved conflicts and who can resolve them. Plan protected backups of records and matching files, isolated restoration rehearsal, validation, cutover, failure handling and rollback. Reconcile counts and links, check representative ownership and access, and account for exceptions before requesting owner acceptance. Never silently discard or replace unresolved data.

## Interface continuity

Preserve the permanent sign-in username, its display capitalization and the separate display name. Existing saved profile recovery codes require an explicit transition plan before replacing them with email recovery.

## Pass 3 compatibility assessment

The original local source at 59408b2a uses Better Auth 1.7.1, Drizzle and PostgreSQL. Reviewed src/lib/auth.ts, src/db/auth-schema.ts, authorization-schema.ts, password-recovery-schema.ts, the recovery service and representative campaign and world references. No production rows, hashes or credentials were accessed.

| Source | Required mapping and review |
| --- | --- |
| user.id, name, username, display_username, image | Preserve text IDs and independent display names. Map display_username to displayUsername. Preserve case for display. Resolve null usernames, invalid formats, capitalization collisions and missing display usernames explicitly before import. The rebuild requires both username fields. |
| email, email_verified | Normalize for comparison and preserve actual verified state as emailVerified. Resolve duplicate or inaccessible addresses through an approved identity check. Never infer verification. |
| created_at, updated_at and expiries | Map snake case to framework camel case. Establish the source time zone before converting timestamps without time zone to timestamptz. Validate original creation dates. |
| account | Preserve provider row IDs, user_id, account_id, provider_id and compatible credential hashes. Source uniqueness uses issuer plus account_id. Target uniqueness uses providerId plus accountId. Inventory issuer collisions first. Preserve issuer provenance in the migration manifest, map distinct issuers to distinct provider IDs where needed and quarantine ambiguous matches. Follow the [Better Auth upgrade guide](https://better-auth.com/docs/guides/1-7-upgrade-guide). Review any provider grants and require reauthorization where needed. |
| user_role and retained content | Preserve every source user and role association for later permission mapping. The legacy player, god and admin list and automatic player assignment do not define new grants. Reconcile campaign creator and archive references, character ownership, world creators, collaboration and invite links, actor history, private assets and purchases by stable ID. Verify both allowed and denied access after mapping. |
| session, verification and profile recovery codes | Exclude active sessions, reset tokens and temporary verifications. Require new sign-in at cutover. Plan owner-approved communication and recovery for legacy code holders, users without reliable email and exceptional identities. |

The original configuration sets no custom password hashing implementation. Both installed releases delegate to Better Auth's Node scrypt implementation. Three synthetic credentials, including Unicode input, verified in both directions using the installed libraries. This supports preserving matching hashes without rehashing them as plaintext. It cannot certify every historical credential. An authorized isolated rehearsal must identify obsolete or unknown formats, duplicate credentials and orphaned provider rows. Preserve disputed records and require identity-verified recovery for incompatible cases. Never request plaintext passwords or silently merge identities. Exclude local test identities from the production migration.

## Pass 1 boundary

The private local configuration targets only `serrian_tide_dev_rebuild` under `serrian_tide_app`. The landing application is independent of PostgreSQL. The authorized verification read only database and role metadata in a read-only transaction and rolled back. No tables, user records, credentials from production, migrations, synchronization, imports or authentication secrets are part of this pass. Keep local secrets out of Git and never expose connection strings.

## Phase 1 target for a separately authorized rehearsal

1. Start from separately approved protected backups in an isolated environment. Verify restore and rollback of the database and matching assets. Inventory the target ledger, local development identities and owner designation. Keep the local test and operator accounts separate from imported identities. An identical email, username or ID is a conflict to review, never an instruction to merge.
2. Rehearse a stable source-to-target crosswalk, including original case, normalized uniqueness, email verification, provider keys and credential format compatibility. Test compatible sign-in with consented fixtures. Seek a decision about unsupported credentials and recovery cases. Exclude sessions, outstanding challenges and bootstrap requests.
3. Ensure each mapped user has exactly one profile and free baseline. Reconcile defaults before restoring distinct approved membership history. A legacy G.O.D. designation may describe a Campaign host. It supplies no evidence of payment. Hold legacy staff and privilege mappings for explicit review. No legacy administrator acquires Website Owner or Administrator through import.
4. Reconcile each creator, owner, collaborator, participant, character controller, private asset and authorized usage right by stable reference. Preserve purchase evidence, license scope, expiry and reversal history independently. Classify any legacy grant with an explicit review record. Never silently convert permanent records into hosting terms or count the same entitlement twice.
5. Compare source and target counts, crosswalk coverage, uniqueness, orphan queries, owner count, effective capacity and access, sampled sign-ins, denials, private visibility, asset availability and rollback evidence. Record the operator, input versions, redacted exceptions, decisions and owner acceptance. Keep ambiguous records quarantined for reconciliation. Future content tables and a verified billing source are still absent.

This is a plan only. No existing website data was imported and no source credentials were accessed for this phase.

## Selective transfer

The [account engine](migration.md) and [Owner guide](migration-owner.md) supersede the tentative full restoration approach for account migration. The typed source register pins the newer original release. Use an independently approved, encrypted account and reference pair. Keep disaster recovery separate. See [synthetic results](pass-reports/phase-1m.md) for outcomes and boundaries.
