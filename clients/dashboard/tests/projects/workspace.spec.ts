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

test("Unit report weights items, follows a cross-project blocker and clears revoked access", async ({ page }) => {
  await seedAuthedSession(page, TEST_USER);
  await installShellMocks(page);
  await page.addInitScript(() => localStorage.setItem("GhaylProjects.dashboard.lng", "en-US"));
  const data = {
    initiatives: [{ id: "i", title: "Access", owner: "Lead" }],
    projects: ["Survey", "Build", "Empty"].map(id => ({ id, initiativeId: "i", title: id, owner: "Lead" })),
    items: Array.from({ length: 10 }, (_, index) => ({
      id: String(index), projectId: index ? "Build" : "Survey", title: "Work " + index,
      owner: "Crew", due: "2026-12-13", prerequisite: null, done: index === 0,
    })),
    notes: [],
  };
  let revoked = false;
  let pause = false;
  let resume!: () => void;
  const release = new Promise<void>(resolve => { resume = resolve; });
  await page.route("**/api/v1/identity/permissions", route => route.fulfill({ json: ["Permissions.Projects.Workspace.View"] }));
  await page.route("**/api/v1/projects/units", route => route.fulfill({ json: [{ id: "a", name: "Facilities" }] }));
  await page.route("**/api/v1/projects/workspace*", async route => {
    if (!route.request().url().includes("?unit=a")) {
      return route.fulfill({ json: { revision: 0, data: { initiatives: [], projects: [], items: [], notes: [] } } });
    }
    if (pause) await release;
    if (revoked) return route.fulfill({ status: 403, json: { title: "Denied" } });
    return route.fulfill({ json: { revision: 1, data: { ...data, items: data.items.map((item, i) =>
      i === 0 ? { ...item, done: false, prerequisite: "1" } : { ...item, done: i === 2 }) } } });
  });
  await page.goto("/projects");
  await page.getByLabel("Portfolio access").selectOption("a");
  await expect(page.getByText("1/10 (10%)")).toBeVisible();
  await page.getByText("Initiative report", { exact: true }).click();
  await expect(page.getByText("No work items")).toBeVisible();
  const jump = page.locator("article").getByRole("button", { name: /Work 1/ });
  await jump.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#task-1")).toBeFocused();
  await expect(page.locator("article")).toHaveCount(9);
  let downloads = 0;
  page.on("download", () => downloads++);
  const button = page.getByText("Export filtered report");
  pause = true;
  await button.click();
  await expect(button).toBeDisabled();
  await page.locator('input[type="search"]').fill("absent");
  await expect(page.locator("article")).toHaveCount(0);
  resume();
  await expect(button).toBeEnabled();
  await page.locator('input[type="search"]').clear();
  await expect(page.locator("article")).toHaveCount(9);
  expect(downloads).toBe(0);
  // Same revision with different contents, e.g. following recovery.
  data.items[1].title = "Recovered";
  await button.click();
  await expect(page.locator("#task-1")).toContainText("Recovered");
  expect(downloads).toBe(0);
  revoked = true;
  await button.click();
  await expect(page.getByText(/Could not open the workspace/)).toBeVisible();
  await expect(page.locator("article")).toHaveCount(0);
  expect(downloads).toBe(0);
});
