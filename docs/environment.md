# Local development settings

Keep credentials exclusively in the ignored root `.env.local`. The tracked `.env.example` contains placeholders. Never use a public environment prefix for private settings. Keep credentials and recovery links out of commands, Git, logs, screenshots and reports.

| Name | Purpose |
| --- | --- |
| DATABASE_URL | Existing private PostgreSQL setting. Only loopback, database `serrian_tide_dev_rebuild` and login and owner `serrian_tide_app` are accepted. Driver URL overrides are rejected. |
| SERRIAN_ENV | Required literal `local-development`. No production configuration is supported. |
| BETTER_AUTH_SECRET | Independent server-only signing secret. This workstation uses 48 random bytes from Node crypto encoded as unpadded base64url. Preserve across restarts. Rotation invalidates signatures. |
| AUTH_REMEMBER_DAYS | Integer from 1 to 365. Default and current setting 30. Sets the fixed remembered lifetime. |
| AUTH_REQUIRE_VERIFICATION | `false` here. Enabling requires verified access and pauses registration pending verification delivery. |
| AUTH_LOCAL_INBOX | `true` here. Also requires Next development mode and the local environment marker. The production bundle cannot enable the file writer. |
| AUTH_HTTPS | Optional. Omit or set false for local HTTP. True requires an HTTPS origin and Secure cookies. TLS must be provided separately. |
| PORT | Optional preferred port. Next sets the actual bound port at startup. The exact trusted origin is derived from it. |

## Fresh workstation

Provision an empty dedicated database with the name and owner above first. In a new checkout only, copy the example to a private file called `.env.local`. Supply the database setting privately in an editor. Replace the nonsecret placeholders using the table. Leave the secret placeholder intact and run the following from PowerShell to replace it once without displaying the result.

```powershell
node -e "const fs=require('node:fs'),file='.env.local',data=fs.readFileSync(file,'utf8'),key='<new-random-secret>'; if(!data.includes('BETTER_AUTH_SECRET='+key))process.exit(1); fs.writeFileSync(file,data.replace(key,require('node:crypto').randomBytes(48).toString('base64url')))"
git check-ignore .env.local
npm run db:check
npm run db:migrate
npm run db:check
```

The read-only check reports the local database, role, owner, permissions, structure and aggregate counts. Four pending Better Auth tables are expected before initial migration. The migration rejects conflicting inherited database settings and production mode, and refuses an unrecognized populated schema. It takes a transaction lock, applies the reviewed SQL once and records its checksum. An unchanged rerun verifies the checksum and Better Auth plan. Keep applied migrations immutable. Review any future migration in a separate authorized pass.

Stop if identity, ownership or schema checks fail. Correct the dedicated development settings before retrying. Never use legacy migrations, external databases, resets or automatic schema writes at startup. See [local review instructions](../README.md) for recovery and tests.

## Existing development installation

Before an authorized upgrade run `npm run db:check` to verify identity and pending SQL, then `npm run db:backup`. Stop on failure. The backup tool uses PostgreSQL 18 under Program Files and writes outside the repository to `%USERPROFILE%\.serrian-tide-web-final\backups`. It checks every public table data entry, decodes the custom archive to NUL and reports size and SHA-256. A readable archive is one check. Rehearse restoration separately before any real cutover. Protect these archives as private account data.

Run `npm run db:migrate` once and repeat `npm run db:check`. Migration 0001 is the existing authentication baseline. 0002 adds the profile, membership, staff and grant foundation. 0003 configures hosting and preserves permanent grants. The ledger rejects altered SQL and unexpected history. 0004 adds The Commons, its initial public rooms and six Administrator permissions. All four are present on the prepared workstation. The owner command is an optional one-time operation documented in [Website Owner setup](accounts-and-authority.md#one-time-website-owner-setup).

## Before launch

Obtain separate authorization. Provision isolated production secrets and infrastructure, a reviewed backup and migration procedure, TLS, explicit production origins, trusted proxy policy, secure cookies and monitored abuse controls. Configure mail delivery, sender protections, verification and recovery operations. Review privacy, retention, log redaction, password policy, session lifetimes, authorization, accessibility and independent security tests. The current database guard accepts local development only.

## Library storage

Migration 0005 adds definitions, grants, dependencies, history and immutable artwork bytes in PostgreSQL. Database archives include the images. The offline dashboard sheets remain tracked. Keep private backups and ignored test recordings outside publication.
