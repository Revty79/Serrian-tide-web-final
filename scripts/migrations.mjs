import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { URL } from "node:url";

export const files = ["0001-auth.sql","0002-foundation.sql","0003-hosting.sql","0004-commons.sql","0005-library.sql"];
export async function migration(client, apply) {
  const done = [];
  await client.query(apply ? "BEGIN" : "BEGIN READ ONLY");
  try {
    if (apply) await client.query("SELECT pg_advisory_xact_lock(70137201)");
    const initialized = (await client.query("SELECT to_regclass('public.auth_migration') IS NOT NULL AS present")).rows[0].present;
    if (!initialized && (await client.query("SELECT 1 FROM pg_class WHERE relnamespace='public'::regnamespace LIMIT 1")).rowCount) throw Error();
    const history = initialized ? (await client.query("SELECT version,checksum FROM auth_migration ORDER BY version")).rows : [];
    if (history.length>files.length) throw Error();
    for (const [index,file] of files.entries()) {
      const sql = (await readFile(new URL("../migrations/"+file, import.meta.url),"utf8")).replaceAll("\r\n","\n");
      const digest = createHash("sha256").update(sql).digest("hex");
      if (history[index]) {
        if (history[index].version!==file || history[index].checksum!==digest) throw Error();
      } else {
        done.push(file);
        if (apply) {
          await client.query(sql);
          await client.query("INSERT INTO auth_migration(version,checksum) VALUES($1,$2)",[file,digest]);
        }
      }
    }
    if (apply || !done.length) {
      const {rows:[r]} = await client.query(`SELECT
        (SELECT count(*) FROM "user")=(SELECT count(*) FROM member_profile) AND
        (SELECT count(*) FROM "user")=(SELECT count(*) FROM membership_term WHERE source='free') AND
        (SELECT count(*) FROM membership_plan WHERE id IN ('god','creator','player','ascendant'))=4 AND
        (SELECT count(*) FROM staff_role WHERE protected)=1 AND
        (SELECT count(*) FROM hosting_product)=3 AND
        (SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind='r' AND relname LIKE 'community_%')=11 AND
        (SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind='r' AND relname LIKE 'library_%')=5 AND
        (SELECT count(*) FROM pg_trigger WHERE tgname IN ('admit_session','member_defaults') AND tgenabled='O')=2 AS intact`);
      if (!r.intact) throw Error();
    }
    await client.query("COMMIT");
    return done;
  } catch {
    await client.query("ROLLBACK");
    throw Error("Migration history or schema check failed.");
  }
}
