import { installShellMocks } from "../helpers/shell-mocks";
import { TEST_USER, seedAuthedSession } from "../helpers/auth-seed";
import { expect, test } from "@playwright/test";

// Synthetic session and intercepted API calls. Exercise the real route, translations and role gates.
for (const locale of ["ar-OM", "en-US"]) {
  test(`Projects view-only workspace in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const permissions = ["Permissions.Projects.Workspace.View"];
    await seedAuthedSession(page, TEST_USER);
    await installShellMocks(page);
    await page.addInitScript(locale => {
      localStorage.setItem("GhaylProjects.dashboard.lng", locale);
      localStorage.setItem("GhaylProjects.theme", locale === "ar-OM" ? "dark" : "light");
    }, locale);
    await page.clock.setFixedTime(new Date("2026-12-12T21:00:00Z"));
    const data = {
      initiatives: [{ id: "a", title: "Access", owner: "Team" }],
      projects: [{ id: "b", title: "Muscat clinic", owner: "Lead", initiativeId: "a" }],
      items: [
        { id: "c", projectId: "b", title: "Survey", owner: "A", due: "2026-12-12", prerequisite: null, done: false },
        { id: "d", projectId: "b", title: "Approve", owner: "B", due: "2026-12-13", prerequisite: "c", done: false },
      ],
      notes: [],
    };
    await page.route("**/api/v*/**", async route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith("/identity/permissions")) return route.fulfill({ json: permissions });
      if (path.endsWith("/projects/units")) return route.fulfill({ json: [] });
      if (path.endsWith("/projects/workspace")) return route.fulfill({ json: { revision: 1, data } });
      return route.fallback();
    });
    await page.goto("/projects");
    await expect(page.getByRole("heading", { level: 1, name: locale === "ar-OM" ? "المبادرات والمشاريع" : "Initiatives and projects" })).toBeVisible();
    await expect(page.locator("article")).toHaveCount(2);
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar-OM" ? "rtl" : "ltr");
    await expect(page.locator("article").first()).toContainText(/Overdue|متأخرة/);
    await expect(page.locator("article").last()).not.toContainText(/Overdue|متأخرة/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await page.locator("html").evaluate(el => el.classList.contains("dark"))).toBe(locale === "ar-OM");
    await page.screenshot({ path: "test-results/projects-" + locale + ".png", fullPage: true });
    await page.getByRole("button", { name: /Blocked|متوقفة/ }).click();
    await expect(page.locator("article")).toHaveCount(1);
    await expect(page.locator("article")).toContainText("Approve");
    await expect(page.locator("article")).toContainText("Survey");
    await expect(page.locator("input[name=title]")).toHaveCount(0);
  });
}
