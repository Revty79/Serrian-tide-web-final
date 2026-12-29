import { expect } from "@playwright/test";
import { test } from "./browser";

test("pending login prevents duplicate submission and clears rejected credentials", async ({ page }) => {
  await page.goto("/login");
  const identifier = "QA_" + crypto.randomUUID().slice(0, 8);
  await page.getByLabel("Username or Email").fill(identifier);
  const password = page.locator("#account-password");
  await password.fill("sample-only");
  let calls = 0;
  let release!: () => void;
  const pause = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/api/account", async route => {
    calls++;
    await pause;
    await route.fallback();
  });
  await password.press("Enter");
  const pending = page.getByRole("button", { name: "Checking…" });
  try {
    await expect(pending).toBeDisabled();
    await expect(pending).toHaveAccessibleDescription(/Please wait/);
    await page.keyboard.press("Enter");
  } finally {
    release();
  }
  await expect(page.getByRole("main").getByRole("alert")).toContainText("is incorrect");
  expect(calls).toBe(1);
  await expect(password).toHaveValue("");
});

test("unknown recovery address gets the generic response without a link", async ({ page }) => {
  await page.goto("/login?tab=recover");
  const email = page.locator("#account-email");
  await email.fill("qa_" + crypto.randomUUID() + "@example.invalid");
  await email.press("Enter");
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(page.getByText(/If an account uses that address/)).toBeVisible();
  await expect(page.locator('a[href*="reset="]')).toHaveCount(0);
});

test("preview parameters grant no reset flow and anonymous visitors stay outside", async ({ page }) => {
  await page.goto("/login?tab=recover&preview=reset");
  await expect(page.getByRole("button", { name: "Send Recovery Link" })).toBeVisible();
  await page.goto("/dashboard?next=https://example.invalid");
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("tab", { name: "Login", selected: true })).toBeVisible();
});
