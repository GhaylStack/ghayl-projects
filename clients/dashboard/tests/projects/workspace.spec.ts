import { expect, test } from "@playwright/test";

// Synthetic session and intercepted API calls. Exercise the real route, translations and role gates.
for (const locale of ["ar-OM", "en-US"]) {
  test(`Projects view-only workspace in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const permissions = ["Permissions.Projects.Workspace.View"];
    await page.addInitScript(({ locale, permissions }) => {
      const token = btoa(JSON.stringify({ sub: "viewer", tenant: "acme", exp: Math.floor(Date.now() / 1000) + 3600 }));
      const prefix = "GhaylProjects.dashboard.";
      localStorage.setItem(prefix + "accessToken", "e30." + token + ".mock");
      localStorage.setItem(prefix + "tenant", "acme");
      localStorage.setItem(prefix + "permissions", JSON.stringify(permissions));
      localStorage.setItem(prefix + "lng", locale);
    }, { locale, permissions });
    const data = {
      initiatives: [{ id: "a", title: "Access", owner: "Team" }],
      projects: [{ id: "b", title: "Muscat clinic", owner: "Lead", initiativeId: "a" }],
      items: [
        { id: "c", projectId: "b", title: "Survey", owner: "A", due: "2026-12-12", prerequisite: null, done: false },
        { id: "d", projectId: "b", title: "Approve", owner: "B", due: "2026-12-13", prerequisite: "c", done: false },
      ],
      notes: [],
    };
    await page.route("**/api/**", async route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith("/identity/permissions")) return route.fulfill({ json: permissions });
      if (path.endsWith("/projects/workspace")) return route.fulfill({ json: { revision: 1, data } });
      return route.fulfill({ status: 204 });
    });
    await page.goto("/projects");
    await expect(page.getByRole("heading", { level: 1, name: locale === "ar-OM" ? "المبادرات والمشاريع" : "Initiatives and projects" })).toBeVisible();
    await expect(page.locator("article")).toHaveCount(2);
    await page.getByRole("button", { name: /Blocked|متوقفة/ }).click();
    await expect(page.locator("article")).toHaveCount(1);
    await expect(page.locator("article")).toContainText("Approve");
    await expect(page.locator("article")).toContainText("Survey");
    await expect(page.locator("input[name=title]")).toHaveCount(0);
  });
}
