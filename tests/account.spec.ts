import { expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { sizes, test } from "./browser";

const routes = [
  ["Login", "/login"],
  ["Create Account", "/login?tab=create"],
  ["Recover", "/login?tab=recover"],
] as const;

async function expectTab(page: Page, name: string) {
  await expect(page.getByRole("tab", { name, selected: true })).toHaveAttribute("tabindex", "0");
  await expect(page.getByRole("tabpanel", { name })).toBeVisible();
  await expect(page.getByRole("tab")).toHaveText(routes.map(([label]) => label));
  await expect(page.locator("main form")).toHaveCount(1);
}

for (const [width, height] of sizes) {
  test(`account layouts and password toggle widths at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/login");
    await page.evaluate(() => document.fonts.ready);
    for (const [name] of routes) {
      await page.getByRole("tab", { name }).click();
      await expectTab(page, name);
      await expect(page.getByRole("tablist")).toBeInViewport({ ratio: 1 });
      const geometry = await page.evaluate(() => {
        const controls = [...document.querySelectorAll<HTMLElement>("main button, main input, aside > a, aside > button")]
          .filter((item) => item.offsetWidth > 0);
        return {
          width: document.documentElement.scrollWidth,
          clipped: controls.some((item) => item.scrollWidth > item.clientWidth + 1 ||
            item.scrollHeight > item.clientHeight + 1 || item.getBoundingClientRect().right > innerWidth),
          overlap: controls.some((item, i) => {
            const a = item.getBoundingClientRect();
            return controls.slice(i + 1).some((other) => {
              const b = other.getBoundingClientRect();
              return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
            });
          }),
        };
      });
      expect(geometry).toEqual({ width, clipped: false, overlap: false });
      for (const button of await page.locator("main button[aria-pressed]").all()) {
        const measure = () => button.evaluate((node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return [range.getClientRects().length, node.clientWidth, node.previousElementSibling!.clientWidth];
        });
        await expect(button).toHaveText("Show");
        const before = await measure();
        expect(before[0]).toBe(1);
        await button.click();
        await expect(button).toHaveText("Hide");
        expect(await measure()).toEqual(before);
        await button.click();
      }
      const submit = page.locator("main button[type=submit]");
      await submit.scrollIntoViewIfNeeded();
      await expect(submit).toBeInViewport({ ratio: 1 });
    }
  });
}

test("landing shortcuts, direct links, refresh and old entry points", async ({ page }) => {
  for (const [name, path] of routes) {
    await page.goto("/");
    await page.getByRole("button", { name: "Help with this page" }).click();
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expectTab(page, name);
    await page.reload();
    await expectTab(page, name);
    await page.getByRole("link", { name: "Back to Home" }).click();
    await expect(page).toHaveURL("/");
  }
  await page.goto("/register");
  await expect(page).toHaveURL("/login?tab=create");
  await page.goto("/forgot-password");
  await expect(page).toHaveURL("/login?tab=recover");
  await page.goto("/login?tab=unknown");
  await expectTab(page, "Login");
});

test("tabs use the keyboard and history without a document reload or shared secrets", async ({ page }) => {
  await page.goto("/login");
  await expectTab(page, "Login");
  const start = await page.evaluate(() => performance.timeOrigin);
  const login = page.getByLabel("Username or Email", { exact: true });
  await login.fill("SamplePlayer");
  await expect(login).toHaveAttribute("autocomplete", "username");
  const password = page.locator("#account-password");
  await expect(password).toHaveAttribute("autocomplete", "current-password");
  await password.fill("sample-only");
  await page.getByRole("button", { name: "Show password" }).click();
  await page.getByRole("checkbox", { name: "Remember Me" }).check();
  await page.getByRole("tab", { name: "Login" }).focus();
  await page.keyboard.press("ArrowRight");
  await expectTab(page, "Create Account");
  await expect(page.getByRole("tab", { name: "Create Account" })).toBeFocused();
  await expect(password).toHaveValue("");
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveAttribute("autocomplete", "new-password");
  await page.getByLabel("Display Name").fill("Sample Player");
  await page.getByLabel("Username", { exact: true }).fill("Name_1");
  await page.getByLabel("Email Address").fill("sample@example.com");
  await password.fill("sample-two");
  await page.locator("#account-confirmation").fill("sample-two");
  await page.getByRole("button", { name: "Show password", exact: true }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(page.locator("#account-confirmation")).toHaveAttribute("type", "password");
  await page.getByRole("tab", { name: "Recover" }).click();
  await expectTab(page, "Recover");
  await expect(page.getByLabel("Email Address")).toHaveValue("");
  await page.getByLabel("Email Address").fill("other@example.com");
  await page.goBack();
  await expectTab(page, "Create Account");
  await expect(page.getByLabel("Display Name")).toHaveValue("Sample Player");
  await expect(page.getByLabel("Username", { exact: true })).toHaveValue("Name_1");
  await expect(page.getByLabel("Email Address")).toHaveValue("sample@example.com");
  await expect(password).toHaveValue("");
  await expect(page.locator("#account-confirmation")).toHaveValue("");
  await page.goForward();
  await expectTab(page, "Recover");
  await expect(page.getByLabel("Email Address")).toHaveValue("other@example.com");
  await page.getByRole("tab", { name: "Recover" }).press("Home");
  await expectTab(page, "Login");
  await expect(login).toHaveValue("SamplePlayer");
  await expect(password).toHaveValue("");
  await expect(page.getByRole("checkbox", { name: "Remember Me" })).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expectTab(page, "Recover");
  await page.keyboard.press("ArrowRight");
  await expectTab(page, "Login");
  await page.keyboard.press("End");
  await expectTab(page, "Recover");
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(start);
});

test("leaving the account page discards a revealed password even on Back", async ({ page }) => {
  await page.goto("/login");
  const password = page.locator("#account-password");
  await password.fill("sample-only");
  await page.getByRole("button", { name: "Show password" }).click();
  await page.getByRole("link", { name: "Back to Home" }).click();
  await expect(page).toHaveURL("/");
  await page.goBack();
  await expectTab(page, "Login");
  await expect(password).toHaveValue("");
  await expect(password).toHaveAttribute("type", "password");
});

test("registration rules, mismatch, paste and validation", async ({ page }) => {
  await page.goto("/login?tab=create");
  const submit = page.getByRole("button", { name: "Create Account", exact: true });
  await submit.click();
  await expect(page.getByLabel("Display Name")).toBeFocused();
  await expect(page.locator('input[aria-invalid="true"]')).toHaveCount(5);
  await page.getByLabel("Display Name").fill("Sample Player");
  const username = page.getByLabel("Username", { exact: true });
  const email = page.getByLabel("Email Address");
  for (const value of ["ab", "a".repeat(31), "bad name", "a-b"]) {
    await username.fill(value);
    await expect(username).toHaveAttribute("aria-invalid", "true");
  }
  await username.fill("A_0.sample");
  await expect(username).toHaveAttribute("aria-invalid", "false");
  await email.fill("broken@");
  await expect(email).toHaveAccessibleDescription(/complete email address/);
  await email.fill("sample+test@example.com");
  const password = page.locator("#account-password");
  const confirmation = page.locator("#account-confirmation");
  await password.fill("1234567");
  await expect(password).toHaveAttribute("aria-invalid", "true");
  await password.fill("a".repeat(129));
  await expect(password).toHaveAttribute("aria-invalid", "true");
  await password.fill("a".repeat(128));
  await expect(password).toHaveAccessibleDescription(/Length requirement met/);
  await password.fill("");
  await page.keyboard.insertText("12345678");
  await confirmation.fill("12345670");
  await expect(confirmation).toHaveAccessibleDescription("Passwords do not match.");
  await expect(confirmation).toHaveAttribute("autocomplete", "new-password");
  await submit.click();
  await expect(confirmation).toBeFocused();
  await confirmation.fill("12345678");
  await expect(confirmation).toHaveAccessibleDescription(/Passwords match/);
  await expect(username).toHaveValue("A_0.sample");
  await page.getByRole("tab", { name: "Login" }).click();
  await page.getByRole("tab", { name: "Create Account" }).click();
  await expect(password).toHaveValue("");
  await expect(confirmation).toHaveValue("");
});

test("login help, required fields, email and keyboard submission without persistence", async ({ page, context }) => {
  await page.goto("/login");
  const hint = page.getByRole("button", { name: "About Remember Me" });
  await hint.hover();
  await expect(page.getByRole("tooltip")).toBeInViewport({ ratio: 1 });
  await page.mouse.move(0, 0);
  await expect(page.getByRole("tooltip")).toBeHidden();
  await page.getByRole("checkbox", { name: "Remember Me" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tooltip")).toContainText("private device");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toBeHidden();
  await page.getByRole("button", { name: "Enter Serrian Tide" }).click();
  const user = page.getByLabel("Username or Email");
  await expect(user).toBeFocused();
  await expect(user).toHaveAccessibleDescription(/Enter your username/);
  await expect(page.locator("#account-password")).toHaveAccessibleDescription(/Enter your password/);
  await user.fill("bad@");
  await expect(user).toHaveAttribute("aria-invalid", "true");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const name = "QA_" + crypto.randomUUID().slice(0, 8);
  for (const value of [name, name + "@example.invalid"]) {
    await user.fill(value);
    await page.getByRole("checkbox", { name: "Remember Me" }).check();
    const pass = page.locator("#account-password");
    await pass.fill("sample-only");
    await pass.press("Enter");
    await expect(page.getByRole("main").getByRole("alert")).toContainText("is incorrect");
    await expect(pass).toHaveValue("");
    await expect(page).toHaveURL("/login");
    expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0]);
    expect(await context.cookies()).toEqual([]);
  }
});

test("recovery validates without resolving an address or accepting preview links in production", async ({ page }) => {
  await page.goto("/login?tab=recover&preview=reset");
  const email = page.getByLabel("Email Address");
  await expect(page.locator("main input[type=password]")).toHaveCount(0);
  await email.press("Enter");
  await expect(email).toHaveAccessibleDescription("Enter your email address.");
  await email.fill("abc@invalid");
  await email.press("Enter");
  await expect(email).toHaveAccessibleDescription(/complete email/);
  await email.fill("sample@example.com");
  await email.press("Enter");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("unavailable in this environment");
  await expect(page.getByText("Check your email")).toHaveCount(0);
});

test("short keyboard viewport allows registration to scroll through confirmation and submit", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 400 });
  await page.goto("/login?tab=create");
  await page.getByLabel("Display Name").fill("Sample");
  await page.getByLabel("Username", { exact: true }).fill("test_name");
  await page.getByLabel("Email Address").fill("sample@example.com");
  await page.locator("#account-password").fill("sample-only");
  await page.locator("#account-confirmation").fill("different");
  await page.getByRole("button", { name: "Create Account", exact: true }).click();
  await expect(page.getByText("Passwords do not match.")).toBeInViewport();
});
