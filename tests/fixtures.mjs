import { readFile, readdir, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { createPool } from "../src/server/database.ts";

// Callers supply only the randomly generated identities from their own run.
// A test never resets the database, deletes by prefix or touches owner mail.
export async function removeFixtures(names) {
  if (!names.length || !names.every(name => /^QA_([a-f0-9]{12}|[a-f0-9]{14})$/.test(name))) {
    throw new Error("Unexpected fixture identity.");
  }
  const pool = createPool(parseEnv(await readFile(".env.local", "utf8")));
  try {
    const { rows } = await pool.query(`
      WITH fixtures AS (
        DELETE FROM "user" WHERE "displayUsername" = ANY($1::text[]) AND name='Disposable QA'
          AND email=username||'@example.invalid' AND NOT "emailVerified"
          AND "createdAt">now()-interval '90 minutes' RETURNING id, email
      ), removed_links AS (
        DELETE FROM verification WHERE value IN (SELECT id FROM fixtures)
      )
      SELECT email FROM fixtures`, [names]);
    if (!rows.length) return;
    const dir = join(homedir(), ".serrian-tide-web-final", "inbox");
    for (const file of await readdir(dir).catch(() => [])) {
      if (!/^\d{13}-[a-f0-9-]{36}\.html$/.test(file)) continue;
      const body = await readFile(join(dir, file), "utf8");
      if (rows.some(row => body.includes("<p>To " + row.email + "</p>"))) await unlink(join(dir, file));
    }
  } finally {
    await pool.end();
  }
}
