import { expect, type Page } from "@playwright/test";
import { test } from "./browser";

async function preview(page: Page, query = "") {
  await page.goto("/login" + query);
  await expect(page.getByText(/Development preview · Use sample details only/)).toBeVisible();
}

const sample = "sample-only";

test("development login shows pending and error without opening a session", async ({ page }) => {
  await preview(page);
  await page.getByLabel("Username or Email").fill("sample@example.com");
  await page.locator("#account-password").fill(sample);
  await page.getByRole("checkbox", { name: "Remember Me" }).check();
  await page.locator("#account-password").press("Enter");
  const button = page.getByRole("button", { name: "Checking…" });
  await expect(button).toBeDisabled();
  await expect(button).toHaveAccessibleDescription(/Please wait/);
  await expect(page.getByRole("main").getByRole("alert")).toContainText("No session was started");
  await expect(page.locator("#account-password")).toHaveValue("");
  await expect(page).toHaveURL("/login");
});

test("creation preview succeeds without creating an account", async ({ page }) => {
  await preview(page, "?tab=create");
  await page.getByLabel("Display Name").fill("Sample Player");
  await page.getByLabel("Username", { exact: true }).fill("sample_1");
  await page.getByLabel("Email Address").fill("sample@example.com");
  await page.locator("#account-password").fill("sample");
  await expect(page.locator("#account-password")).toHaveAccessibleDescription(/2 more needed/);
  await page.locator("#account-password").fill(sample);
  await page.locator("#account-confirmation").fill(sample);
  await page.getByRole("button", { name: "Create Account", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("hasn’t created an account");
  await expect(page.locator("main input")).toHaveCount(0);
  await page.getByRole("button", { name: "Return to Login" }).click();
  await expect(page.locator("#account-password")).toHaveValue("");
});

test("generic request, reset and expired link examples stay local", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await preview(page, "?tab=recover");
  const request = async (email: string) => {
    await page.getByLabel("Email Address").fill(email);
    await page.getByRole("button", { name: "Send Recovery Link" }).click();
    const status = page.getByRole("status");
    await expect(status).toContainText("If an account uses that address");
    await expect(status).toContainText("sends no email");
    return status.innerText();
  };
  const first = await request("one@example.com");
  await page.getByRole("button", { name: "Preview expired link" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Invalid or expired link");
  await page.getByRole("button", { name: "Request a new link" }).click();
  expect(await request("two@example.com")).toBe(first);
  await page.getByRole("button", { name: "Preview reset link" }).click();
  await expect(page).toHaveURL("/login?tab=recover&preview=reset");
  const pass = page.locator("#account-password");
  const confirm = page.locator("#account-confirmation");
  await pass.fill(sample);
  await confirm.fill("mismatch");
  await expect(pass).toHaveValue(sample);
  await expect(confirm).toHaveAccessibleDescription(/do not match/);
  for (const button of await page.locator("main button[aria-pressed]").all()) {
    const width = await button.evaluate((button) => button.clientWidth);
    await button.click();
    await expect(button).toHaveText("Hide");
    await expect(button).toHaveCSS("white-space", "nowrap");
    expect(await button.evaluate((button) => button.clientWidth)).toBe(width);
    await button.click();
  }
  await confirm.fill(sample);
  await expect(confirm).toHaveAccessibleDescription(/Passwords match/);
  await page.getByRole("button", { name: "Reset Password" }).click();
  await expect(page.getByRole("status")).toContainText("Your real password hasn’t changed");
  await page.getByRole("button", { name: "Return to Login" }).click();
  await expect(page).toHaveURL("/login");
  await expect(pass).toHaveValue("");
});

test("switching while pending discards the previous form and its outcome", async ({ page }) => {
  await preview(page, "?tab=recover");
  await page.getByLabel("Email Address").fill("sample@example.com");
  await page.getByRole("button", { name: "Send Recovery Link" }).click();
  await expect(page.getByRole("button", { name: "Checking…" })).toBeDisabled();
  await page.getByRole("tab", { name: "Login" }).click();
  await page.locator("#account-identifier").fill("sample");
  await page.locator("#account-password").fill(sample);
  await page.locator("#account-password").press("Enter");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("No session was started");
  await page.getByRole("tab", { name: "Recover" }).click();
  await expect(page.getByLabel("Email Address")).toHaveValue("sample@example.com");
  await expect(page.getByText("Check your email")).toHaveCount(0);
});
