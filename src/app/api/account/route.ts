import { accounts, localOrigin } from "@/server/auth";
import { localInboxEnabled } from "@/server/inbox";
import { allowed } from "@/server/limit";
import type { AccountResult } from "@/app/login/account-service";
import { validate } from "@/app/login/validation";

const invalid = "The username, email or password is incorrect.";
const conflict = "Couldn’t create this account. Try a different username or email, or recover an existing account.";
const unavailable = "Account services are unavailable. Please try again later.";

function reply(body: AccountResult, cookies?: Headers, status = 200) {
  const response = Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
  for (const cookie of cookies?.getSetCookie() ?? []) response.headers.append("Set-Cookie", cookie);
  return response;
}

function failure(message: string, status = 200) {
  return reply({ status: "error", message }, undefined, status);
}
function limited() {
  return failure("Too many attempts. Please wait a few minutes and try again.", 429);
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const bytes = new Uint8Array(8192);
  let offset = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value.length + offset > bytes.length) {
      await reader.cancel();
      return null;
    }
    bytes.set(value, offset);
    offset += value.length;
  }
  try {
    const input: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, offset)));
    return input && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

// Expose only the approved operations. Never return framework response bodies,
// raw errors, cookies in JSON, user metadata, reset tokens or caller redirects.
export async function POST(request: Request) {
  try {
    const { host, origin } = localOrigin();
    const headers = request.headers;
    if (headers.get("origin") !== origin || headers.get("host") !== host ||
        (headers.has("sec-fetch-site") && headers.get("sec-fetch-site") !== "same-origin") ||
        headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      return failure("Please submit from the local account page.", 403);
    }
    const input = await readBody(request);
    if (!input) return failure("Check the submitted fields.", 400);
    const { kind, token } = input;
    const { auth, pool, requireVerification } = accounts();
    const options = { headers, asResponse: true } as const;
    if (kind === "logout") {
      const response = await auth.api.signOut(options);
      if (!response.ok || await auth.api.getSession({ headers, query: { disableRefresh: true } })) {
        return failure("Unable to log out. Please try again.", 503);
      }
      return reply({ status: "signed-out" }, response.headers);
    }
    if (kind === "inspect" || kind === "reset") {
      if (typeof token !== "string" || !/^[a-zA-Z0-9_-]{24}$/.test(token)) return reply({ status: "expired" });
      if (!await allowed(pool, kind, token)) return limited();
      if (kind === "inspect") {
        const { internalAdapter } = await auth.$context;
        const entry = await internalAdapter.findVerificationValue("reset-password:" + token);
        return reply({ status: entry && entry.expiresAt > new Date() ? "valid" : "expired" });
      }
    }
    if (kind !== "create" && kind !== "login" && kind !== "recover" && kind !== "reset") {
      return failure("Unknown account request.", 400);
    }
    const data = new FormData();
    for (const field of ["name", "username", "email", "identifier", "password", "confirmation"]) {
      const value = input[field];
      if (typeof value === "string" && !value.includes("\0")) data.set(field, value);
    }
    if (input.remember === true) data.set("remember", "on");
    const { request: action, errors } = validate(kind, data);
    const first = Object.values(errors)[0];
    if (first) return failure(first);

    if (action.kind === "reset" && typeof token === "string") {
      const response = await auth.api.resetPassword({ ...options, body: { newPassword: action.password, token } });
      if (response.status >= 500) return failure(unavailable, 503);
      return reply({ status: response.ok ? "reset" : "expired" }, response.headers);
    }
    if (action.kind === "recover") {
      if (!localInboxEnabled()) return failure("Recovery delivery is unavailable in this environment.");
      if (!await allowed(pool, "recover", action.email)) return limited();
      const response = await auth.api.requestPasswordReset({ ...options, body: { email: action.email } });
      if (!response.ok) return failure(unavailable, 503);
      return reply({ status: "requested" });
    }
    if (action.kind === "create") {
      if (!await allowed(pool, "create", action.email)) return limited();
      if (requireVerification) return failure("Registration is paused until email verification is available.");
      const { email, name, username, password } = action;
      const body = { email, name, username, displayUsername: username, password, rememberMe: false };
      const response = await auth.api.signUpEmail({ ...options, body });
      if (!response.ok) return failure(response.status >= 500 ? unavailable : conflict);
      return reply({ status: "authenticated" }, response.headers);
    }
    if (action.kind === "login") {
      if (!await allowed(pool, "login", action.identifier)) return limited();
      const blocked=await pool.query(`SELECT FROM member_profile p JOIN "user" u ON p.user_id=u.id
        WHERE (u.username=$1 OR u.email=$1) AND p.status<>'active'`,[action.identifier]);
      if (blocked.rowCount) return failure(invalid);
      const body = { password: action.password, rememberMe: action.remember };
      const response = action.identifier.includes("@")
        ? await auth.api.signInEmail({ ...options, body: { ...body, email: action.identifier } })
        : await auth.api.signInUsername({ ...options, body: { ...body, username: action.identifier } });
      if (!response.ok) return failure(response.status >= 500 ? unavailable : invalid);
      return reply({ status: "authenticated" }, response.headers);
    }
    return reply({ status: "expired" });
  } catch {
    return failure(unavailable, 503);
  }
}
