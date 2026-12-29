import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";

const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("response", (response) => {
      if (response.status() >= 400) problems.push(response.status() + " " + response.url());
    });
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.origin !== baseURL || request.method() !== "GET" || url.pathname.startsWith("/api/")) {
        problems.push(request.method() + " " + url.pathname);
      }
    });
    await use(page);
    expect(problems).toEqual([]);
  },
});

const sizes = [
  [1920, 1080], [1600, 900], [1366, 768], [1280, 720],
  [1024, 768], [768, 1024], [390, 844], [360, 800],
];

const entrance = (page: Page) => page.getByRole("link", { name: "Enter Your Imagination" });
const help = (page: Page) => page.getByRole("button", { name: "Help with this page" });

async function loadHome(page: Page) {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole("heading", { name: "SERRIAN TIDE" })).toBeVisible();
  await expect(entrance(page)).toHaveAttribute("href", "/login");
}

for (const [width, height] of sizes) {
  test(`landing fits ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await loadHome(page);
    const result = await page.evaluate(() => {
      const art = getComputedStyle(document.querySelector(".sky")!, "::before");
      const controls = ["aside button", "h1 span", "main a"].map((selector) => {
        const node = document.querySelector<HTMLElement>(selector)!;
        const { left, right, top, bottom } = node.getBoundingClientRect();
        return { left, right, top, bottom, lines: node.getClientRects().length };
      });
      return {
        controls,
        documentSize: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
        circle: [parseFloat(art.width), parseFloat(art.height)],
        animation: art.animationName,
        font: document.fonts.check("60px Evanescent"),
      };
    });
    expect(result.documentSize).toEqual([width, height]);
    expect(result.font).toBe(true);
    expect(result.animation).toBe("none");
    for (const side of result.circle) {
      expect(Math.abs(side - Math.min(width * 0.9, height * 0.9, 1300))).toBeLessThan(1);
    }
    let priorBottom = 0;
    for (const box of result.controls) {
      expect(box.lines).toBe(1);
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(width);
      expect(box.top).toBeGreaterThanOrEqual(priorBottom);
      expect(box.bottom).toBeLessThanOrEqual(height);
      priorBottom = box.bottom;
    }
    await entrance(page).focus();
    await expect(page.getByRole("tooltip")).toBeInViewport({ ratio: 1 });
  });
}

test("loads each local art file and typeface once", async ({ page, request }) => {
  const resources: string[] = [];
  page.on("response", (response) => resources.push(new URL(response.url()).pathname));
  await loadHome(page);
  for (const path of ["/nebula.png", "/alchemy.png", "/evanescent.ttf"]) {
    expect(resources.filter((name) => name === path)).toHaveLength(1);
  }
  const icon = await request.get("/favicon.ico");
  expect(icon.ok()).toBe(true);
  expect(icon.headers()["content-type"]).toContain("image/");
});

test("keyboard focus, searchable page help, Escape and the entrance hint", async ({ page }) => {
  await loadHome(page);
  await page.keyboard.press("Tab");
  await expect(help(page)).toBeFocused();
  await expect(help(page)).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Finding your way" });
  await expect(dialog.getByRole("button", { name: "Close help" })).toBeFocused();
  await page.keyboard.press("Tab");
  const search = dialog.getByRole("searchbox");
  await expect(search).toBeFocused();
  await search.fill("Worlds");
  await expect(dialog.getByRole("heading", { name: "Worlds" })).toBeVisible();
  await search.fill("xyzabc");
  await expect(dialog.getByRole("status")).toContainText("No matching topic");
  await search.clear();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(help(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(entrance(page)).toBeFocused();
  await expect(entrance(page)).toHaveCSS("outline-style", "solid");
  await expect(entrance(page)).toHaveAccessibleDescription(/temporarily unavailable/);
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toBeHidden();
  await expect(entrance(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/login");
  await expect(page.getByRole("heading", { name: "Enter the Realms" })).toBeVisible();
  await help(page).focus();
  for (const name of ["Serrian Tide home", "Forgot your password?", "Create Account", "Return to the beginning"]) {
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name })).toBeFocused();
  }
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/");
});

test("hint stays open while reading it with the pointer", async ({ page }) => {
  await loadHome(page);
  await entrance(page).hover();
  const hint = page.getByRole("tooltip");
  await expect(hint).toBeVisible();
  await hint.hover();
  await expect(hint).toBeVisible();
  await page.mouse.move(1, 1);
  await expect(hint).toBeHidden();
});

test("large text on a narrow screen keeps the entire hint clear of its link", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await loadHome(page);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const hint = page.getByRole("tooltip");
  await expect(hint).toBeInViewport({ ratio: 1 });
  await expect(entrance(page)).toBeInViewport({ ratio: 1 });
  const a = (await entrance(page).boundingBox())!;
  const b = (await hint.boundingBox())!;
  expect(b.y + b.height <= a.y || a.y + a.height <= b.y).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test.describe("touch access", () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } });

  test("help and all account destinations work without hover or credentials", async ({ page }) => {
    await loadHome(page);
    await help(page).tap();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await expect(dialog).toContainText("temporarily unavailable");
    await dialog.getByRole("button", { name: "Close help" }).tap();
    await entrance(page).tap();
    for (const [path, link] of [
      ["/login", "Create Account"], ["/register", "Already have an account? Sign in"],
      ["/login", "Forgot your password?"], ["/forgot-password", "Return to sign in"],
      ["/login", "Return to the beginning"],
    ]) {
      await expect(page).toHaveURL(path);
      await expect(page.getByRole("main")).toContainText("temporarily unavailable");
      await expect(page.locator("main input, main form")).toHaveCount(0);
      await expect(page.getByRole("link", { name: link })).toBeInViewport({ ratio: 1 });
      await page.getByRole("link", { name: link }).tap();
    }
    await expect(page).toHaveURL("/");
  });
});

test("the 120-second circle can be paused and respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await loadHome(page);
  const animation = () => page.locator(".sky").evaluate((element) => {
    const style = getComputedStyle(element, "::before");
    return [style.animationDuration, style.animationPlayState];
  });
  await expect.poll(animation).toEqual(["120s", "running"]);
  await help(page).click();
  await page.getByRole("checkbox", { name: "Pause background animation" }).check();
  await page.getByRole("button", { name: "Close help" }).click();
  await expect.poll(animation).toEqual(["120s", "paused"]);
  await entrance(page).click();
  await expect(page).toHaveURL("/login");
  await expect.poll(animation).toEqual(["120s", "paused"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(animation).toEqual(["0s", "running"]);
});

test("home, open guidance and account notices pass automated accessibility checks", async ({ page }) => {
  await loadHome(page);
  const audit = async () => {
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations).toEqual([]);
  };
  await audit();
  await help(page).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await audit();
  for (const path of ["/login", "/register", "/forgot-password"]) {
    await page.goto(path);
    await audit();
  }
});

base("unknown addresses offer a working route home", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "Return to the beginning" }).click();
  await expect(page).toHaveURL("/");
});
