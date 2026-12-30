import console from "node:console";
import process from "node:process";
import { randomBytes } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { chromium } from "@playwright/test";
import { createPool, databaseConfig } from "../src/server/database.ts";
import { removeFixtures } from "./fixtures.mjs";

const local = parseEnv(await readFile(".env.local", "utf8"));
const pool = createPool(local);
const lock = JSON.parse(await readFile(".next/dev/lock", "utf8"));
if (lock.hostname !== "127.0.0.1" || !Number.isInteger(lock.port)) throw new Error("Run npm run dev first.");
const origin = "http://127.0.0.1:" + lock.port;
const inbox = join(homedir(), ".serrian-tide-web-final", "inbox");
const fresh = () => randomBytes(24).toString("base64url");
function account() {
  const username = "QA_" + randomBytes(7).toString("hex");
  const email = username + "@example.invalid";
  const password = fresh();
  return { kind: "create", username, email, name: "Disposable QA", password, confirmation: password };
}
function check(condition) {
  if (!condition) throw new Error("Check failed");
}

const first = account(), second = account(), race = account();
const problems = [];
let stage;
function step(title) {
  if (stage) console.log("PASS", stage);
  stage = title;
}

async function post(body, from = origin) {
  const response = await globalThis.fetch(origin + "/api/account", {
    method: "POST", body: JSON.stringify(body), headers: { origin: from, "content-type": "application/json" },
  });
  const result = await response.json();
  check(Object.keys(result).every((k) => ["message", "status"].includes(k)));
  return { ...result, code: response.status };
}
async function register(page, profile) {
  await page.goto("/login?tab=create");
  for (const field of ["name", "username", "email", "password", "confirmation"]) {
    await page.locator("#account-" + field).fill(profile[field]);
  }
  await page.getByRole("button", { name: "Create Account", exact: true }).click();
  await welcome(page, profile);
}
async function welcome(page, profile) {
  await page.waitForURL(origin + "/dashboard");
  await page.getByText("Welcome, " + profile.username, { exact: true }).waitFor();
  check(await page.locator("main article").count() === 7);
  check(await page.evaluate(() => !globalThis.localStorage.length && !globalThis.sessionStorage.length));
}
async function login(page, identifier, password, remember = false) {
  await page.goto("/login");
  await page.locator("#account-identifier").fill(identifier);
  if (remember) await page.getByRole("checkbox", { name: "Remember Me" }).check();
  await page.locator("#account-password").fill(password);
  await page.locator("#account-password").press("Enter");
}
async function cookie(page, persistent) {
  const result = (await page.context().cookies()).find(c => c.name.endsWith(".session_token"));
  check(result?.httpOnly && result.sameSite === "Lax");
  check(persistent ? Math.abs(result.expires - Date.now()/1000 - Number(local.AUTH_REMEMBER_DAYS)*86400) < 60 : result.expires === -1);
  return result.value;
}
async function logout(page) {
  await page.getByRole("button", { name: "Logout" }).click();
  await page.waitForURL(origin + "/");
  check(!(await page.context().cookies()).some(c => c.name.endsWith(".session_token")));
}
async function requestRecovery(page, email) {
  await page.goto("/login?tab=recover");
  await page.locator("#account-email").fill(email);
  await page.locator("#account-email").press("Enter");
  await page.getByRole("heading", { name: "Check your email" }).waitFor();
  return page.locator("main [role=status]").innerText();
}
async function message(email) {
  for (const file of (await readdir(inbox)).sort().reverse()) {
    if (!/^\d{13}-[0-9a-f-]+\.html$/.test(file)) continue;
    const mail = await readFile(join(inbox, file), "utf8");
    if (!mail.includes("To " + email.toLowerCase() + "</p>")) continue;
    const href = mail.match(/href="([^"]+)"/)?.[1];
    check(href?.startsWith(origin + "/login?tab=recover#reset="));
    return href;
  }
  throw new Error("Missing local message");
}
async function sessionCount(id) {
  return (await pool.query('SELECT id FROM session WHERE "userId"=$1', [id])).rowCount;
}

const browser = await chromium.launch({ args: ["--disable-gpu"] });
async function openPage() {
  const context = await browser.newContext({ baseURL: origin, reducedMotion: "reduce", viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  page.on("pageerror", () => problems.push("page"));
  page.on("console", msg => { if (msg.type() === "error") problems.push("console"); });
  page.on("request", r => {
    if (!r.url().startsWith(origin + "/") || r.url().includes("#reset=")) problems.push("network");
  });
  return page;
}

try {
  step("Database target guard, cross-origin rejection and server validation");
  const config = databaseConfig(local);
  for (const change of [{ ...local, SERRIAN_ENV: "other" }, { ...local, DATABASE_URL: local.DATABASE_URL.replace(config.database, "unexpected") }]) {
    let denied = false;
    try { databaseConfig(change); } catch { denied = true; }
    check(denied);
  }
  check((await post(first, "https://example.invalid")).code === 403);
  for (const fields of [{ username: "x" }, { email: "x" }, { name: "" }, { confirmation: fresh() }, { password: "x", confirmation: "x" }]) {
    check((await post({ ...first, ...fields })).status === "error");
  }
  const page = await openPage();
  await page.goto("/dashboard");
  await page.waitForURL(origin + "/login");
  await page.context().addCookies([{ name: "st-rebuild-" + lock.port + ".session_token", value: fresh(), url: origin }]);
  await page.goto("/dashboard");
  await page.waitForURL(origin + "/login?expired=1");
  await page.context().clearCookies();
  step("Browser registration, persistence, hash, unverified identity and restricted welcome");
  await register(page, first);
  const initial = await cookie(page, false);
  const { rows: [user] } = await pool.query(`SELECT u.id, u.username, u.email, u."emailVerified", u."displayUsername",
    a."providerId", length(a.password)>100 AS hashed,
    s."expiresAt" BETWEEN now()+interval '23 hours' AND now()+interval '25 hours' AS short
    FROM "user" u JOIN account a ON a."userId"=u.id JOIN session s ON s."userId"=u.id
    WHERE u.username=$1`, [first.username.toLowerCase()]);
  check(user.hashed && user.short && !user.emailVerified && user.displayUsername === first.username &&
    user.email === first.email.toLowerCase() && user.providerId === "credential");
  check((await pool.query(`SELECT 1 FROM effective_membership m WHERE m.user_id=$1 AND m.plan='player'
    AND NOT EXISTS(SELECT FROM website_owner WHERE user_id=$1)
    AND NOT EXISTS(SELECT FROM staff_assignment WHERE user_id=$1)`, [user.id])).rowCount === 1);
  for (const dest of ["/dashboard", "/login", "/login?tab=create", "/register"]) {
    await page.goto(dest);
    await welcome(page, first);
  }
  await page.reload();
  await welcome(page, first);
  await page.evaluate(() => globalThis.document.fonts.ready);
  for (const [width, height] of [[1366,768],[360,800]]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: "artifacts/phase1/auth-" + width + ".png" });
  }
  step("Duplicate username, mixed case, duplicate email and simultaneous registration");
  for (const fields of [{ username: first.username }, { username: first.username.toUpperCase() }, { email: first.email.toUpperCase() }]) {
    check((await post({ ...account(), ...fields })).status === "error");
  }
  const results = await Promise.all([post(race), post(race)]);
  check(results.filter(r => r.status === "authenticated").length === 1 && results.filter(r => r.status === "error").length === 1);
  check((await pool.query(`SELECT u.id FROM "user" u JOIN account a ON a."userId"=u.id
    JOIN session s ON s."userId"=u.id WHERE u.username=$1`, [race.username.toLowerCase()])).rowCount === 1);

  step("Logout revokes session, clears cookie and blocks Back and direct access");
  const sibling = await page.context().newPage();
  await sibling.goto(origin + "/dashboard");
  await sibling.getByRole("button", { name: "Logout", disabled: false }).waitFor();
  await page.goto("/dashboard?visit=2");
  await logout(page);
  await sibling.waitForURL(/\/login/, { timeout: 8000 });
  await sibling.close();
  check(await sessionCount(user.id) === 0);
  await page.goBack();
  await page.waitForURL(/\/login/);
  check(!await page.getByText("Welcome,", { exact: false }).count());
  await page.goto("/dashboard");
  await page.waitForURL(origin + "/login");

  step("Generic invalid login and per-identifier throttling");
  const invalidLogin = { kind: "login", identifier: first.username, password: fresh() };
  const wrong = await post(invalidLogin);
  const unknown = { ...invalidLogin, identifier: account().username };
  check(wrong.status === "error" && (await post(unknown)).message === wrong.message);
  for (let i = 0; i < 5; i++) check((await post(unknown)).code === 200);
  check((await post({ ...unknown, identifier: unknown.identifier.toLowerCase() })).code === 429);

  step("Username and email via Enter, Remember Me, new session IDs and account isolation");
  await login(page, " " + first.username.toUpperCase() + " ", first.password, true);
  await welcome(page, first);
  check(initial !== await cookie(page, true));
  const other = await openPage(), emailPage = await openPage();
  await register(other, second);
  await login(emailPage, first.email.toUpperCase(), first.password);
  await welcome(emailPage, first);
  await cookie(emailPage, false);
  await other.reload();
  await welcome(other, second);
  check(await sessionCount(user.id) === 2);
  step("Generic request, private inbox, invalid, expired and superseded recovery links");
  const recovery = await openPage();
  const unknownMessage = await requestRecovery(recovery, account().email);
  check(await requestRecovery(recovery, first.email) === unknownMessage);
  const old = await message(first.email);
  const changed = await pool.query(`UPDATE verification SET "expiresAt"=now()-interval '1 minute'
    WHERE value=$1 AND identifier NOT LIKE 'reset-password:%'`, [user.id]);
  check(changed.rowCount === 1);
  for (const link of [old, origin + "/login?tab=recover#reset=" + fresh().slice(0, 24)]) {
    await recovery.goto(link);
    await recovery.getByText("Invalid or expired link").waitFor();
  }
  await requestRecovery(recovery, first.email);
  const replaced = await message(first.email);
  await requestRecovery(recovery, first.email);
  const valid = await message(first.email);
  check(replaced !== valid);
  await recovery.goto(replaced);
  await recovery.getByText("Invalid or expired link").waitFor();
  step("Single-use password reset, old password rejected, prior sessions revoked");
  await recovery.goto(valid);
  const replacement = fresh();
  await recovery.locator("#account-password").fill(replacement);
  check(!recovery.url().includes("#"));
  for (const button of await recovery.locator("main button[aria-pressed]").all()) {
    await button.click();
    check(await button.innerText() === "Hide" && await button.evaluate(el => el.scrollWidth <= el.clientWidth));
    await button.click();
  }
  await recovery.locator("#account-confirmation").fill(replacement);
  await recovery.locator("#account-confirmation").press("Enter");
  await recovery.getByRole("heading", { name: "Password reset", exact: true }).waitFor();
  check(await sessionCount(user.id) === 0);
  await recovery.getByText("Return to Login").click();
  await recovery.waitForURL(origin + "/login");
  await recovery.goto(valid);
  await recovery.getByText("Invalid or expired link").waitFor();
  check((await post({ kind: "reset", token: valid.split("#reset=")[1], password: replacement, confirmation: replacement })).status === "expired");
  for (const revoked of [page, emailPage]) {
    await revoked.reload();
    await revoked.waitForURL(/\/login/);
    await revoked.getByText(/Your session ended/).waitFor();
  }
  await login(page, first.email, first.password);
  await page.getByText(/password is incorrect/).waitFor();
  await login(page, first.email, replacement);
  await welcome(page, first);
  await other.reload();
  await welcome(other, second);
  await logout(other);
  step("Server session expiry, recovery throttling and console inspection");
  check((await pool.query(`UPDATE session SET "expiresAt"=now()-interval '1 minute' WHERE "userId"=$1`, [user.id])).rowCount === 1);
  await page.reload();
  await page.waitForURL(/\/login/);
  await page.getByText(/Your session ended/).waitFor();
  const throttle = { kind: "recover", email: account().email };
  for (let i = 0; i < 4; i++) check((await post(throttle)).status === "requested");
  check((await post(throttle)).code === 429);
  if (problems.length) console.log("Browser events", problems);
  check(!problems.length);
  console.log("PASS", stage);
} catch (error) {
  const position = error.stack?.match(/auth\.mjs:(\d+)/g);
  console.error("FAILED at", stage, error.name, position, problems);
  process.exitCode = 1;
} finally {
  await browser.close();
  await pool.end();
  await removeFixtures([first.username, second.username, race.username]).catch(() => {
    console.error("Could not clean up disposable accounts.");
    process.exitCode = 1;
  });
}
