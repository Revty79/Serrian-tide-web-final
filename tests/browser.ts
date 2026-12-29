import { expect, test as base } from "@playwright/test";

export const sizes = [
  [1920, 1080], [1600, 900], [1366, 768], [1280, 720],
  [1024, 768], [768, 1024], [390, 844], [360, 800],
];

export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.name));
    page.on("console", (message) => {
      if (message.type() === "error") problems.push("Console error");
    });
    page.on("response", (response) => {
      if (response.status() >= 400) problems.push(response.status() + " " + new URL(response.url()).pathname);
    });
    await page.route("**/*", (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const form = request.method() === "POST" && url.pathname === "/api/account";
      if (url.origin !== baseURL || (!form && (request.method() !== "GET" || url.pathname.startsWith("/api/")))) {
        problems.push(request.method() + " " + url.pathname);
        return route.abort();
      }
      return route.continue();
    });
    await use(page);
    expect(problems).toEqual([]);
  },
});
