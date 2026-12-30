import "server-only";
import { createHmac } from "node:crypto";
import type { Pool } from "pg";

const limits = {
  confirm: [6, 60],
  login: [6, 60],
  create: [5, 60],
  recover: [4, 900],
  reset: [6, 600],
  inspect: [15, 600],
} as const;

// Server API calls do not pass through Better Auth's HTTP middleware.
// Limit across restarts and workers, without retaining addresses or tokens.
export async function allowed(pool: Pool, action: keyof typeof limits, subject: string) {
  const [maximum, seconds] = limits[action];
  const digest = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
    .update(action + ":" + subject.toLowerCase()).digest("hex");
  // Only loopback is trusted. Ignore client-supplied forwarding headers.
  for (const [key, max, ttl] of [["loopback", 90, 60], [digest, maximum, seconds]] as const) {
    const result = await pool.query(`
      INSERT INTO auth_rate_limit AS r (bucket,attempts,expires_at)
      VALUES ($1,1,now()+$2 * interval '1 second')
      ON CONFLICT (bucket) DO UPDATE SET
        attempts = CASE WHEN r.expires_at <= now() THEN 1 ELSE r.attempts + 1 END,
        expires_at = CASE WHEN r.expires_at <= now() THEN EXCLUDED.expires_at ELSE r.expires_at END
      WHERE r.attempts < $3 OR r.expires_at <= now()
      RETURNING attempts`, [key, ttl, max]);
    if (!result.rowCount) return false;
    if (key === "loopback" && result.rows[0].attempts === 1) {
      await pool.query("DELETE FROM auth_rate_limit WHERE expires_at <= now()");
    }
  }
  return true;
}
