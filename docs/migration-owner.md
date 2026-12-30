# Migration Center · Owner guide

## Try it safely

Phase 1-M is a local rehearsal with made-up people. Your development accounts and the original website stay separate. The existing Administrator role cannot open Migration Center. Only the deliberately [confirmed Website Owner](accounts-and-authority.md#one-time-website-owner-setup) can use it. The browser tests create their own isolated Owner and require no change to your account.

If no Website Owner has been confirmed, a protected Administrator can follow **Open Website Owner setup** in Admin. Requesting confirmation is the first step. Complete the private local confirmation within ten minutes and refresh Account Settings. The confirmed Owner sees **Open Migration Center** beside the Website Owner badge and the animated card in Admin. The same account can keep its Administrator role.

In D:\Serrian-tide-web-final, run `npm run dev` and keep that terminal open. In a second terminal at the same location run `npm run transfer -- center`. This uses the read-only original checkout, its installed dependencies and local PostgreSQL 18 tools to prepare a private practice database. Wait for the ready message.

1. Open **Admin → Migration Center**. Check the isolated destination label. Choose **Connect Source** to try the local reference connection. **Inspect Source → Compare Records** shows noncredential summaries. A live website is not connected.
2. Choose **Select prepared package** to practice a transfer. The two-file picker also verifies the encrypted account and reference files against this worker's approved pair. Unknown files are rejected. Real exports are locked out of this worker.
3. Choose **Inspect Source**, then **Compare Records**. Review the source date, release, counts, original usernames and target identities. Search, sort or filter the list. Under **Review Conflicts**, open an account and choose whether to defer, skip, preserve the destination or reopen review. Record a short reason without sensitive information.
4. A missing display username can be corrected only to a verified spelling of the same canonical username. An eligible identity association requires independent proof, verified matching records, an explicit destination ID and an unprotected target. It links references only. Leave doubtful identities unresolved. Never replace an existing password to resolve a collision.
5. Choose individual accounts, new accounts, all eligible records or eligible changes. **Review Changes** shows what will happen. **Test Migration** compares the selected records without changing accounts. Review the number left untouched.
6. Give a reason, enter MIGRATE and choose **Start Migration**. If your last sign-in is more than five minutes old, confirm your current password in the browser and repeat the action. Use **Stop migration** to interrupt an active job. Refresh to recover progress from the same running worker. A failed job needs a fresh comparison and test.
7. Under **Migration History**, choose **Verify Results**. Compare again to see unchanged records. For an eligible reversal choose **Review Rollback**, check the job, enter ROLL BACK and choose **Confirm Rollback**. If later changes or new dependencies exist, stop for manual review. Never force a rollback.
8. Keep the second terminal open while reviewing results. Ctrl+C ends that disposable lab. The next launch creates a new one. If the worker crashed, a stale private descriptor can prevent startup. Check for a still-running worker and verify its state before replacing the descriptor. Never copy its contents into chat.

## Before any real transfer

No real package or production connection is authorized. A complete disaster recovery backup is still a separate precaution. Account transfer needs only a selective protected pair. The original operations guides describe Ubuntu, a Docker website managed with serrian-update, PostgreSQL 18 tools and three private file roots. The running installation, mounts, database location and version have not been inspected. Do not assume the checkout matches the live release.

After separate approval, have the operator check the deployed commit, PostgreSQL host, database name, time zone used for historical wall-clock dates, authentication customizations, account holds and latest release ledger. Compare these with the [source register](migration-register.md). A mismatch requires a new review. Keep unrelated files, content and private sites intact. Do not send any existing user's password.

### Preparing the protected account export

These steps are for a future authorized operator. No production command below was executed. Use Node 24 and a verified copy of the independent rebuild tooling on a trusted operator host outside the live application. Run from the rebuild tooling root. Use protected directories outside Git, web roots, cloud sync and shared folders. On Windows restrict the ACL to the operator, SYSTEM and administrators. On Linux use a dedicated operator-owned directory with mode 0700.

1. On the receiving workstation, create an empty private folder and run `npm run transfer -- keys <absolute-private-folder>`. Retain receiver.key privately on the receiving machine. Only receiver.pub goes to the source operator. Compare the printed public fingerprint independently.
2. On the PostgreSQL host use a dedicated nonprivileged serrian_export_reader login with local peer access or a protected PostgreSQL passfile. No password arguments or database URLs. Run `node --experimental-strip-types scripts/transfer/cli.mjs grants` to print the exact column grant list for the database operator to review. It executes no grants. Require only CONNECT, public schema usage and the reviewed columns, no writes, no role escalation or access to tokens. Use an existing authorized reader or obtain separate authorization for provisioning.
3. On the source host create a fresh private export directory. Place receiver.pub and a private source.json there. Its fields are database (confirmed name), port (integer), zone (confirmed PostgreSQL time zone), commit (exact reviewed release), fingerprint (verified public fingerprint) and approved (the exact text SELECTIVE READ ONLY). Confirm the local PostgreSQL socket is in /var/run/postgresql. If the deployment uses another topology, stop and adapt the reviewed transport first. Do not tunnel to a live server from the rebuild.
4. From a clean operator environment run `npm run transfer -- export /absolute/private/export-directory`. The tool selects only reviewed identity, credential, preference and role fields, plus separate identifiers and reference markers. It checks the source schema and access in one read-only snapshot. It writes accounts.jwe and references.jwe into a new export subdirectory. The original website stays unchanged. Capacity or schema exceptions need review. A partial pair has no acceptance.
5. Transfer both encrypted files privately to the designated recipient. Confirm the pair receipt out of band. Keep the decryption key separate. Never put an export in an issue, chat, public share or repository. Designate the exact approved pair and release for a separately authorized real rehearsal. The current synthetic worker deliberately cannot accept that package.

### Disaster recovery is independent

The original repository's docs/operations/environment-portability.md and environment-portability-inventory.md govern disaster recovery. For a separately approved frozen full backup, confirm the installed release and operator profiles, fence all database and file writers and follow the original utility's documented commands from that release. Preserve all three configured private terrain, asset and raster roots with the database and matching source release.

```sh
npm run environment -- inspect --profile /operator/source.json
npm run environment -- backup --profile /operator/source.json --destination /backup/snapshot-new --key-file /operator/recovery.key --operator OWNER_NAME --frozen ALL_APPLICATION_JOB_IMPORT_AND_DIRECT_WRITERS_STOPPED
npm run environment -- verify --profile /operator/source.json --snapshot /backup/snapshot-new
npm run environment -- seal --snapshot /backup/snapshot-new --key-file /operator/recovery.key --out /backup/snapshot-new.stenv
```

For a recovery drill only, use a fenced, new candidate profile and fresh paths. Verify the trust key, expected identity, permissions, available space and absence of running integrations. Substitute the explicitly approved fresh environment and database for NEW_ENV/NEW_DATABASE. Never select the rebuild development database or production.

```sh
npm run environment -- open --archive /backup/snapshot-new.stenv --key-file /operator/recovery.key --destination /backup/opened-new
npm run environment -- verify --profile /operator/candidate.json --snapshot /backup/opened-new
npm run environment -- restore --profile /operator/candidate.json --snapshot /backup/opened-new --key-file /operator/recovery.key --confirm NEW_ENV/NEW_DATABASE
```

Follow the original release's checks and restore receipts before declaring recoverability. This workflow is outside the account transfer. It is not a prerequisite input to Migration Center.

## Owner acceptance later

After approval for an isolated real rehearsal, Cody can verify the exact protected package, prepare a durable separate destination, compare conflicts, preserve the encrypted identity crosswalk and rehearse reversal. Check that every source account has one outcome, no unrelated account changes, and every historical responsibility either maps deliberately or remains held. Review legacy access, ambiguous providers, inaccessible email and the transition for holders of original recovery codes. Those codes are excluded. Keep the original recovery path operating until an identity-verified alternative is approved.

Use the isolated URL supplied at that stage. Personally sign in with your usual username and password and then your email. Check capitalization, profile, permissions and protected data. Log out. Never send the password to Cody. Record only whether the checks passed. Real account acceptance, activation of a real connection, production changes and cutover each remain separate decisions.
