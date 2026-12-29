import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export const resetSeconds = 600;

export function localInboxEnabled() {
  return process.env.NODE_ENV === "development" &&
    process.env.SERRIAN_ENV === "local-development" && process.env.AUTH_LOCAL_INBOX === "true";
}

// Private OS profile, outside the project, public assets and application routes.
export async function deliverReset(origin: string, email: string, token: string) {
  if (!localInboxEnabled() || !/^[a-zA-Z0-9_-]{24}$/.test(token)) throw new Error("Recovery unavailable");
  const dir = join(homedir(), ".serrian-tide-web-final", "inbox");
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const now = Date.now();
  for (const name of await readdir(dir)) {
    const match = /^(\d{13})-[a-f0-9-]{36}\.html$/.exec(name);
    if (match && Number(match[1]) < now - resetSeconds * 1000) {
      await unlink(join(dir, name)).catch(() => {});
    }
  }
  const link = origin + "/login?tab=recover#reset=" + encodeURIComponent(token);
  const recipient = email.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  await writeFile(join(dir, now + "-" + randomUUID() + ".html"), `<!doctype html>
<meta charset="utf-8"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Serrian Tide · Local recovery email</title>
<style>body{background:#0a0f1e;color:#e2e8f0;max-width:34rem;margin:10vh auto;padding:2rem;font:18px/1.6 system-ui}a{color:#f5ca73}</style>
<p>Serrian Tide · Local development inbox</p><h1>Reset your password</h1>
<p>To ${recipient}</p>
<p><a href="${link}" rel="noreferrer">Choose a new password</a></p>
<p>This private link works once for ten minutes. If you didn’t request it, ignore this message.</p>`,
    { flag: "wx", mode: 0o600 });
}
