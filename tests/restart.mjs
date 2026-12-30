import { chromium } from "@playwright/test";
import { removeFixtures } from "./fixtures.mjs";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, dirname, basename } from "node:path";
import process from "node:process";
import console from "node:console";
import { setTimeout as pause } from "node:timers/promises";

const host = "127.0.0.1";
const probe = createServer();
probe.listen(0, host);
await once(probe, "listening");
const port = probe.address().port;
const origin = "http://" + host + ":" + port;
probe.close();
await once(probe, "close");
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const profile = await mkdtemp(join(tmpdir(), "serrian-qa-"));
const username = "QA_" + randomBytes(7).toString("hex");
const email = username.toLowerCase() + "@example.invalid";
const password = randomBytes(24).toString("base64url");
let server, browser, page, stage;
const errors = [];

async function start() {
  server = spawn(process.execPath, [next, "start", "--hostname", host, "--port", String(port)], {
    windowsHide: true, stdio: "ignore",
  });
  for (let attempt = 0; attempt < 80; attempt++) {
    await pause(200);
    if (server.exitCode !== null) break;
    if (await globalThis.fetch(origin).then(r => r.ok).catch(() => false)) return;
  }
  throw new Error("Local application did not start.");
}

async function stop() {
  if (server && server.exitCode === null && !server.signalCode) {
    const stopped = once(server, "exit");
    server.kill();
    await stopped;
  }
}

async function open() {
  browser = await chromium.launchPersistentContext(profile, {
    baseURL: origin, args: ["--disable-gpu"], reducedMotion: "reduce",
  });
  page = await browser.newPage();
  page.setDefaultTimeout(10000);
  page.on("pageerror", () => errors.push("page"));
  page.on("console", msg => { if (msg.type() === "error") errors.push("console"); });
}
async function welcome() {
  await page.waitForURL(origin + "/dashboard");
  await page.getByText("Welcome, " + username, { exact: true }).waitFor();
  if (await page.locator("main article, [aria-label='Development layout comparison']").count()) {
    throw new Error("Development directory or comparison appeared without a production visibility grant.");
  }
}
async function logout() {
  await page.getByRole("button", { name: "Logout" }).click();
  await page.waitForURL(origin + "/");
}
async function login() {
  await page.goto("/login");
  await page.locator("#account-identifier").fill(username);
  await page.locator("#account-password").fill(password);
  await page.getByRole("checkbox", { name: "Remember Me" }).check();
  await page.locator("#account-password").press("Enter");
  await welcome();
}

try {
  stage = "production-build registration";
  await start();
  await open();
  await page.goto("/login?tab=create");
  for (const [field, value] of Object.entries({ name: "Disposable QA", username, email, password, confirmation: password })) {
    await page.locator("#account-" + field).fill(value);
  }
  await page.locator("#account-confirmation").press("Enter");
  await welcome();
  await logout();
  await login();

  stage = "restart the application on the same loopback port";
  await stop();
  await start();
  await page.reload();
  await welcome();
  console.log("PASS authenticated access after application restart");
  stage = "browser restart";
  await browser.close();
  await open();
  await page.goto("/dashboard");
  await welcome();
  console.log("PASS Remember Me after Chromium restart");

  stage = "fresh sign-in after restart and recovery isolation";
  await logout();
  await login();
  await logout();
  await page.goto("/login?tab=recover");
  await page.locator("#account-email").fill(email);
  await page.locator("#account-email").press("Enter");
  await page.getByText(/unavailable in this environment/).waitFor();
  if (errors.length) throw new Error("Browser errors");
  console.log("PASS pre-restart account signs in, development inbox disabled in production build, no console errors");
} catch (error) {
  console.error("FAILED at", stage, error.name, error.stack?.match(/restart\.mjs:(\d+)/g));
  process.exitCode = 1;
} finally {
  await browser?.close();
  await stop();
  await removeFixtures([username]).catch(() => {
    console.error("Could not clean up disposable accounts.");
    process.exitCode = 1;
  });
  if (dirname(profile) === tmpdir() && basename(profile).startsWith("serrian-qa-")) {
    await rm(profile, { recursive: true, maxRetries: 4 });
  }
}
