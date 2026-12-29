# Account and data preservation

Current production accounts and their retained information must survive the rebuild. The owner will authorize a separate planning and implementation pass. This document sets preservation requirements only. It defines no database schema and grants no data access.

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

## Pass 1 boundary

The private local configuration targets only `serrian_tide_dev_rebuild` under `serrian_tide_app`. The landing application is independent of PostgreSQL. The authorized verification read only database and role metadata in a read-only transaction and rolled back. No tables, user records, credentials from production, migrations, synchronization, imports or authentication secrets are part of this pass. Keep local secrets out of Git and never expose connection strings.
