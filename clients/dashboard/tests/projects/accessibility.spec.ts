import { expect, test } from "@playwright/test";
import axe from "axe-core";
import { seedAuthedSession, TEST_USER } from "../helpers/auth-seed";
import { installShellMocks } from "../helpers/shell-mocks";

for (const locale of ["en-US", "ar-OM"]) {
  for (const theme of ["light", "dark"]) {
    test(`Planning accessibility in ${locale} ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await seedAuthedSession(page, TEST_USER);
      await installShellMocks(page);
      await page.addInitScript(([language, mode]) => {
        localStorage.setItem("GhaylProjects.dashboard.lng", language);
        localStorage.setItem("GhaylProjects.theme", mode);
      }, [locale, theme]);
      const permissions = ["View", "Manage", "Update"].map(p => "Permissions.Projects.Workspace." + p);
      const date = "2026-12-13";
      const load = { resourceId: "r", date, hours: 9, capacity: 8, overloaded: true };
      const data = {
        initiatives: [{ id: "i", title: "Health", portfolioId: "child", owner: "Crew" }],
        projects: [{ id: "p", title: "Access", initiativeId: "i", owner: "Team" }],
        items: [{ id: "t", title: "Survey", projectId: "p", due: date, owner: "Team", resourceId: "r", estimateHours: 9 }],
        portfolios: [{ id: "parent", title: "Capital", owner: "Crew" }, { id: "child", parent: "parent", title: "عيادة", owner: "Team" }],
        rollups: ["parent", "child"].map(portfolioId => ({ portfolioId, total: 1, projects: 1, done: 0, estimateHours: 9 })),
        calendars: [{ id: "r", title: "Clinic", owner: "Team", weekdays: [0, 1, 2, 3, 4], hoursPerDay: 8, daysOff: ["2026-12-15"] }],
        loads: [load], notes: [], measurements: [],
        scenarios: [{ id: "t", title: "Option", owner: "Lead", version: 1, resourceId: "r", estimateHours: 9,
          start: "2026-12-14", due: "2026-12-14", baseRevision: 1, originalDue: date, loads: [{ ...load, date: "2026-12-14" }] }],
      };
      await page.route("**/api/v1/identity/permissions", route => route.fulfill({ json: permissions }));
      await page.route("**/api/v1/projects/units", route => route.fulfill({ json: [] }));
      await page.route("**/api/v1/projects/workspace", route => route.fulfill({ json: { revision: 2, data } }));
      await page.goto("/projects");
      const planning = page.getByTestId("planning");
      await planning.locator(":scope > summary").press("Enter");
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar-OM" ? "rtl" : "ltr");
      expect(await page.locator("html").evaluate(el => el.classList.contains("dark"))).toBe(theme === "dark");
      await expect(planning.getByText(/Over capacity|تجاوز السعة/).first()).toBeVisible();
      await expect(page.getByTestId("portfolios")).toContainText("عيادة");
      await page.getByTestId("scenarios").locator("summary").first().press("Enter");
      await expect(page.getByTestId("scenarios").getByRole("table")).toBeVisible();
      const calendar = page.getByTestId("calendar-form");
      const days = calendar.getByRole("checkbox");
      await expect(days).toHaveCount(7);
      for (const day of await days.all()) await expect(day).toHaveAccessibleName(/\S/);
      await days.first().focus();
      const checked = await days.first().isChecked();
      await page.keyboard.press("Space");
      expect(await days.first().isChecked()).toBe(!checked);
      await page.keyboard.press("Tab");
      await expect(days.nth(1)).toBeFocused();
      await page.keyboard.press("Shift+Tab");
      await expect(days.first()).toBeFocused();
      await page.addScriptTag({ content: axe.source });
      for (const width of [390, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.getByTestId("capacity").getByRole("table").evaluate(el => el.scrollIntoView({ block: "center" }));
        const report = await page.evaluate(async () => {
          const engine = (window as Window & { axe?: typeof axe }).axe;
          if (!engine) throw new Error("axe-core failed to load");
          const result = await engine.run(document, { runOnly: {
            type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
          } });
          return {
            passed: result.passes.length, incomplete: result.incomplete.map(v => v.id),
            violations: result.violations.map(v => [v.id, v.nodes.map(n => [n.html,n.failureSummary])]),
          };
        });
        console.log(locale, theme, width, JSON.stringify(report));
        expect.soft(report.violations).toEqual([]);
        expect.soft(report.incomplete).toEqual([]);
      }
    });
  }
}
