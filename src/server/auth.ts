import "server-only";
import { betterAuth } from "better-auth";
import { headers } from "next/headers";
import { createPool } from "./database";
import { deliverReset, localInboxEnabled, resetSeconds } from "./inbox";
import { authSchema } from "./schema";
import { principal } from "./authority";

export function localOrigin() {
  // Next sets PORT to the actual bound port, including the busy-port fallback.
  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Missing local port");
  const protocol = process.env.AUTH_HTTPS === "true" ? "https" : "http";
  return new URL(protocol + "://127.0.0.1:" + port);
}

function configure() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const days = Number(process.env.AUTH_REMEMBER_DAYS ?? 30);
  const verification = process.env.AUTH_REQUIRE_VERIFICATION ?? "false";
  if (!secret || !/^[A-Za-z0-9_-]{43,}$/.test(secret) || !Number.isInteger(days) ||
      days < 1 || days > 365 || !["true", "false"].includes(verification)) {
    throw new Error("Check private account settings.");
  }
  const { origin, protocol, port } = localOrigin();
  const pool = createPool(process.env);
  const requireVerification = verification === "true";
  const prefix = "st-rebuild-" + port;
  const auth = betterAuth({
    ...authSchema(pool),
    appName: "Serrian Tide",
    baseURL: origin,
    secret,
    trustedOrigins: [origin],
    advanced: {
      useSecureCookies: protocol === "https:",
      cookiePrefix: prefix,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
      ipAddress: { disableIpTracking: true },
    },
    session: { expiresIn: days * 86400, disableSessionRefresh: true, cookieCache: { enabled: false } },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification: requireVerification,
      resetPasswordTokenExpiresIn: resetSeconds,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: localInboxEnabled() ? async ({ user, token }) => {
        // Only reset records use a bare user ID as their value in this schema.
        await pool.query(`DELETE FROM verification WHERE value=$1 AND id <> (
          SELECT id FROM verification WHERE value=$1 ORDER BY "createdAt" DESC, id DESC LIMIT 1
        )`, [user.id]);
        await deliverReset(origin, user.email, token);
      } : undefined,
    },
  });
  return { auth, pool, prefix, requireVerification };
}

let configured: ReturnType<typeof configure> | undefined;
export function accounts() {
  return configured ??= configure();
}

export async function currentAccount() {
  const request = await headers();
  const { auth, prefix, pool, requireVerification } = accounts();
  if (!request.get("cookie")?.includes(prefix + ".session_token=")) return { user: null, expired: false };
  const session = await auth.api.getSession({ headers: request, query: { disableRefresh: true } })
    .catch(() => { throw new Error("Session verification unavailable."); });
  const actor = session && await principal(pool,session.user.id,session.session.id,requireVerification);
  if (!session || !actor) return { user:null, expired:true };
  return { user:session.user, expired:false, actor, sessionId:session.session.id };
}
