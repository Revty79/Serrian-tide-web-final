import console from "node:console";
import { readFile } from "node:fs/promises";
import { migration } from "./migrations.mjs";
import process from "node:process";
import { parseEnv } from "node:util";
import { getMigrations } from "better-auth/db/migration";
import { createPool } from "../src/server/database.ts";
import { authSchema } from "../src/server/schema.ts";

const migrate = process.argv[2] === "migrate";

let pool;
try {
  const local = parseEnv(await readFile(".env.local", "utf8"));
  for (const key of ["DATABASE_URL", "SERRIAN_ENV"]) {
    if (process.env[key] && process.env[key] !== local[key]) throw new Error();
  }
  if (process.env.NODE_ENV === "production") throw new Error();
  pool = createPool(local, !migrate);
  const { rows: [info] } = await pool.query(`
    SELECT current_database() AS database, current_user AS role, pg_get_userbyid(datdba) AS owner,
      has_database_privilege(current_database(), 'CONNECT') AND
      has_schema_privilege('public', 'USAGE') AND has_schema_privilege('public','CREATE') AS permitted,
      current_setting('transaction_read_only') AS read_only,
      (SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid
        WHERE n.nspname NOT LIKE 'pg_%' AND n.nspname <> 'information_schema'
          AND c.relkind IN ('r','p','m','v','f','S')) AS relations,
      to_regclass('public.auth_migration') IS NOT NULL AS initialized
    FROM pg_database WHERE datname=current_database()`);
  console.log("Verified local-development on loopback", info);
  if (!info.permitted || (!info.initialized && info.relations !== 0)) throw new Error();

  const client = await pool.connect();
  try {
    const files = await migration(client,migrate);
    console.log(migrate?"Applied":"Pending", files.length ? files : "none. All checksums verified.");
  } finally { client.release(); }
  const plan = await getMigrations(authSchema(pool));
  const outstanding = plan.toBeCreated.length + plan.toBeAdded.length + plan.toBeAddedIndexes.length
    + plan.schemaProblems.length + plan.unsafeChanges.length;
  console.log("Better Auth outstanding schema changes or issues:", outstanding);
  if (info.initialized || migrate) {
    if (outstanding) throw new Error();
    const { rows } = await pool.query(`SELECT
      (SELECT count(*) FROM "user") AS users, (SELECT count(*) FROM account) AS providers,
      (SELECT count(*) FROM session) AS sessions, (SELECT count(*) FROM verification) AS verifications`);
    console.log("Authentication row counts", rows[0]);
  }
} catch {
  console.error("Database check failed. Check local settings, identity, permissions and schema before proceeding.");
  process.exitCode = 1;
} finally {
  await pool?.end();
}
