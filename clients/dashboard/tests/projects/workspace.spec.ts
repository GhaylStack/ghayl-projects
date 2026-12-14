import { readFile } from "node:fs/promises";
import { installShellMocks } from "../helpers/shell-mocks";
import { TEST_USER, seedAuthedSession } from "../helpers/auth-seed";
import { expect, test } from "@playwright/test";

// Synthetic session and intercepted API calls. Exercise the real route, translations and role gates.
for (const locale of ["ar-OM", "en-US"]) {
  test(`Trace blockers through multiple projects without exposing unavailable links in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 812 });
    await seedAuthedSession(page, TEST_USER);
    await installShellMocks(page);
    await page.addInitScript(value => localStorage.setItem("GhaylProjects.dashboard.lng", value), locale);
    const item = (id: string, prerequisite: string | null, projectId = "Office", done = false) =>
      ({ id, title: id, projectId, owner: "فريق", due: "2030-02-01", done, prerequisite });
    const data = {
      initiatives: [{ id: "a", title: "Access", owner: "Team" }],
      projects: ["Office", "Clinic"].map(title => ({ id: title, title, owner: "Lead", initiativeId: "a" })),
      items: [item("Small", "Survey"), item("Survey", null), item("Publish", "Review"), item("Review", "Permit"),
        item("License", "Permit"), item("Permit", "Ready", "Clinic"), item("Ready", null, "Clinic", true),
        item("Unavailable", "outside-scope"), item("CycleA", "CycleB"), item("CycleB", "CycleA")],
      notes: [],
    };
    await page.route("**/api/v1/identity/permissions", route => route.fulfill({ json: ["Permissions.Projects.Workspace.View"] }));
    await page.route("**/api/v1/projects/units", route => route.fulfill({ json: [] }));
    await page.route("**/api/v1/projects/workspace", route => route.fulfill({ json: { revision: 3, data } }));
    await page.goto("/projects");
    await page.getByRole("searchbox").fill("Publish");
    const review = page.getByTestId("blockers");
    await review.locator(":scope > summary").press("Enter");
    await expect(review.getByRole("status")).toContainText("(3)");
    await expect(review).not.toContainText("outside-scope");
    const roots = review.locator(":scope > ol > li");
    await expect(roots).toHaveCount(2);
    await expect(roots.first()).toContainText("Permit");
    await expect(roots.last()).toContainText("Survey");
    await roots.first().locator("summary").press("Enter");
    await expect(roots.first().getByRole("listitem")).toHaveCount(3);
    await expect(roots.first()).toContainText("Publish");
    await roots.first().getByRole("button", { name: /Permit/ }).press("Enter");
    await expect(page.locator("#task-Permit")).toBeFocused();
    await expect(page.getByRole("searchbox")).toHaveValue("");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`Gantt dependent dates require a complete approved preview in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedAuthedSession(page, TEST_USER);
    await installShellMocks(page);
    await page.addInitScript(value => localStorage.setItem("GhaylProjects.dashboard.lng", value), locale);
    const data = {
      initiatives: [{ id: "a", title: "Access", owner: "Team" }],
      projects: ["Clinic", "Survey"].map(title => ({ id: title, title, owner: "Lead", initiativeId: "a" })),
      calendars: [{ id: "r", title: "Crew", owner: "Team", hoursPerDay: 8, weekdays: [0, 1, 2, 3, 4], daysOff: [] }],
      items: ["Anchor", "Review", "Publish"].map((title, i, names) => ({
        id: title, title, owner: "Team", projectId: i ? "Survey" : "Clinic", due: "2026-12-17", done: false,
        prerequisite: names[i - 1] ?? null, resourceId: "r", estimateHours: 2,
      })),
      notes: [],
    };
    const moves = ["Review", "Publish"].map((id, index) => ({ id, originalDue: "2026-12-17",
      start: "2026-12-" + (20 + index), due: "2026-12-" + (20 + index) }));
    const writes: unknown[] = [];
    let previews = 0;
    await page.route("**/api/v1/identity/permissions", route => route.fulfill({ json: [
      "Permissions.Projects.Workspace.View", "Permissions.Projects.Workspace.Update",
    ] }));
    await page.route("**/api/v1/projects/units", route => route.fulfill({ json: [] }));
    await page.route("**/api/v1/projects/workspace", route => route.fulfill({ json: { revision: 3, data } }));
    await page.route("**/api/v1/projects/reschedule-preview", route => {
      expect(route.request().postDataJSON()).toEqual({ id: "Anchor", revision: 3 });
      previews++;
      return route.fulfill({ json: previews === 1 ? { problem: "capacity", moves: [] } :
        previews === 2 ? { moves: [moves[0], { ...moves[1], id: "missing" }] } : { moves } });
    });
    let release!: () => void;
    const hold = new Promise<void>(resolve => { release = resolve; });
    await page.route("**/api/v1/projects/update", async route => {
      writes.push(route.request().postDataJSON());
      await hold;
      return route.fulfill({ status: 409, json: { title: "Revision" } });
    });
    await page.goto("/projects");
    const chart = page.getByTestId("gantt");
    await chart.locator("summary").press("Enter");
    await chart.getByRole("button", { name: /^Anchor/ }).press("Enter");
    const preview = chart.getByRole("button", { name: /Preview dependent dates|معاينة مواعيد المهام التابعة/ });
    const approve = chart.getByRole("button", { name: /Approve and save all|اعتماد الكل وحفظه/ });
    await preview.press("Enter");
    await expect(chart.getByRole("alert")).toContainText(/capacity|الطاقة/);
    await expect(approve).toHaveCount(0);
    await preview.press("Enter");
    await expect(chart.getByRole("alert")).toContainText(/unavailable|غير متاحة/);
    await expect(approve).toHaveCount(0);
    await preview.press("Enter");
    await expect(chart.getByRole("listitem")).toHaveCount(2);
    await expect(chart.getByRole("listitem").last()).toContainText("2026-12-21");
    await expect(chart.getByRole("listitem").last()).toContainText("Survey");
    const editor = chart.getByTestId("gantt-editor");
    const due = editor.locator("[name=due]");
    const link = editor.locator("[name=prerequisite]");
    await due.fill("2026-12-18");
    await expect(approve).toHaveCount(0);
    await expect(preview).toHaveCount(0);
    await due.fill("2026-12-17");
    await expect(approve).toHaveCount(0);
    await preview.press("Enter");
    await expect(approve).toBeVisible();
    await link.selectOption("Review");
    await expect(approve).toHaveCount(0);
    await expect(preview).toHaveCount(0);
    await link.selectOption("");
    await expect(approve).toHaveCount(0);
    await preview.press("Enter");
    await chart.getByRole("button", { name: /Discard preview|إلغاء المعاينة/ }).press("Enter");
    await expect(approve).toHaveCount(0);
    expect(writes).toEqual([]);
    await preview.press("Enter");
    await approve.press("Enter");
    try {
      await expect(approve).toBeDisabled();
      await expect(due).toBeDisabled();
      await expect(editor.locator("[name=start]")).toBeDisabled();
      await expect(link).toBeDisabled();
    } finally { release(); }
    await expect(page.getByRole("alert").first()).toContainText(/Another change|تعديل آخر/);
    expect(writes).toEqual([{ revision: 3, operation: expect.any(String), action: "reschedule", id: "Anchor", approvedMoves: moves }]);
  });

  test(`Gantt zoom and Muscat date follow visible tasks in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedAuthedSession(page, TEST_USER);
    await installShellMocks(page);
    await page.addInitScript(value => localStorage.setItem("GhaylProjects.dashboard.lng", value), locale);
    await page.clock.setFixedTime(new Date("2026-12-12T20:00:00Z"));
    const data = {
      initiatives: [{ id: "a", title: "Access", owner: "Team" }],
      projects: [{ id: "b", title: "Clinic", owner: "Lead", initiativeId: "a" }],
      items: ["Past", "Today", "Future"].map((title, index) => ({
        id: String(index + 1), title, owner: "Team", projectId: "b", due: "2026-12-" + (12 + index), done: false,
      })),
      notes: [],
    };
    await page.route("**/api/v1/identity/permissions", route =>
      route.fulfill({ json: ["Permissions.Projects.Workspace.View"] }));
    await page.route("**/api/v1/projects/units", route => route.fulfill({ json: [] }));
    await page.route("**/api/v1/projects/workspace", route => route.fulfill({ json: { revision: 1, data } }));
    await page.goto("/projects");
    const chart = page.getByTestId("gantt");
    await chart.locator("summary").press("Enter");
    const marker = chart.getByTestId("gantt-today");
    await expect(chart.getByRole("status")).toContainText("2026-12-13");
    await expect(marker).toHaveCSS("position", "absolute");
    const viewport = chart.getByRole("region");
    const zoom = chart.getByRole("combobox", { name: /Timeline zoom|تكبير الجدول الزمني/ });
    const width = await viewport.evaluate(box => box.scrollWidth);
    await zoom.press("End");
    await expect(zoom).toHaveValue("4");
    expect(await viewport.evaluate(box => box.scrollWidth)).toBeGreaterThan(width * 2);
    const jump = chart.getByRole("button", { name: /Show today|إظهار اليوم/ });
    await jump.press("Enter");
    await expect(marker).toBeInViewport();
    expect(await viewport.evaluate(box => box.scrollLeft)).toBeGreaterThan(0);
    expect(await page.locator("html").evaluate(root => root.scrollWidth <= innerWidth)).toBe(true);
    const search = page.getByRole("searchbox");
    await search.fill("Future");
    await expect(chart.getByRole("status")).toContainText(/Before the displayed dates|قبل الفترة المعروضة/);
    await expect(marker).toHaveCount(0);
    await expect(jump).toHaveCount(0);
    await search.fill("Past");
    await expect(chart.getByRole("status")).toContainText(/After the displayed dates|بعد الفترة المعروضة/);
    await search.fill("Today");
    await expect(marker).toHaveJSProperty("offsetLeft", await marker.evaluate(el => Math.round(el.parentElement!.clientWidth / 2)));
    await zoom.press("Home");
    await expect(zoom).toHaveValue("1");
    expect(await viewport.evaluate(box => box.scrollWidth)).toBe(width);
  });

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

for (const [locale, theme] of [["en-US", "dark"], ["ar-OM", "light"]]) {
  test(`Planning, versioned simulations and calendar errors in ${locale} ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedAuthedSession(page, TEST_USER);
    await installShellMocks(page);
    await page.addInitScript(([locale, theme]) => {
      localStorage.setItem("GhaylProjects.dashboard.lng", locale);
      localStorage.setItem("GhaylProjects.theme", theme);
    }, [locale, theme]);
    const permissions = ["View", "Manage", "Update"].map(p => "Permissions.Projects.Workspace." + p);
    const load = { resourceId: "r", hours: 9, date: "2026-12-13", capacity: 8, overloaded: true };
    const task = { id: "t", projectId: "p", title: "Survey", due: load.date, owner: "Team", resourceId: "r", estimateHours: 9 };
    const data = {
      initiatives: [{ id: "i", title: "Health", portfolioId: "b", owner: "Crew" }],
      projects: [{ id: "p", title: "Access", initiativeId: "i", owner: "Team" }],
      items: [task, { id: "u", projectId: "p", title: "Approval", prerequisite: "t", owner: "Lead", due: "2026-12-14" }],
      portfolios: [{ id: "a", title: "Capital", owner: "Crew" }, { id: "b", parent: "a", title: "عيادة", owner: "Team" }],
      rollups: ["a", "b"].map(portfolioId => ({ portfolioId, total: 2, projects: 1, done: 0, estimateHours: 9 })),
      calendars: [{ id: "r", title: "Clinic", owner: "Team", weekdays: [0, 1, 2, 3, 4], hoursPerDay: 8, daysOff: ["2026-12-15"] }],
      loads: [load], notes: [], scenarios: [] as object[],
    };
    await page.route("**/api/v1/identity/permissions", route => route.fulfill({ json: permissions }));
    await page.route("**/api/v1/projects/units", route => route.fulfill({ json: [] }));
    const snapshot = () => ({ revision: 1 + data.scenarios.length, data });
    await page.route("**/api/v1/projects/workspace", route => route.fulfill({ json: snapshot() }));
    await page.route("**/api/v1/projects/manage", route => {
      const body = route.request().postDataJSON();
      if (body.action === "calendar") return route.fulfill({ status: 422, json: { title: "Invalid" } });
      expect(body).toMatchObject({ action: "scenario", id: "t", title: "Option A", version: data.scenarios.length + 1,
        start: "2026-12-14", due: "2026-12-14", revision: snapshot().revision });
      data.scenarios.push({ ...body, taskId: body.id, resourceId: "r", actor: "Lead", recorded: "2026-12-13T08:00:00Z",
        estimateHours: 9, baseRevision: body.revision, originalDue: task.due, loads: [{ ...load, date: body.due }] });
      return route.fulfill({ json: snapshot() });
    });
    await page.goto("/projects");
    const planning = page.getByTestId("planning");
    await planning.locator(":scope > summary").press("Enter");
    await expect(page.getByTestId("capacity")).toContainText(/Over capacity|تجاوز السعة/);
    await expect(page.getByTestId("portfolios")).toContainText("0/2 (0%)");
    await expect(page.getByTestId("portfolios")).toContainText("عيادة");
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar-OM" ? "rtl" : "ltr");
    expect(await page.locator("html").evaluate(el => el.classList.contains("dark"))).toBe(theme === "dark");
    const form = page.getByTestId("scenario-form");
    for (const version of [1, 2]) {
      for (const [k, v] of Object.entries({ title: "Option A", owner: "Lead", start: "2026-12-14", due: "2026-12-14" })) {
        await form.locator("[name=" + k + "]").fill(v);
      }
      await form.getByRole("button").click();
      await expect(page.getByTestId("scenarios").locator("summary")).toHaveCount(version);
    }
    await page.reload();
    await planning.locator(":scope > summary").press("Enter");
    const result = page.getByTestId("scenarios").locator("details").first();
    await expect(result.locator("summary")).toContainText(/Version 2|الإصدار 2/);
    await result.locator("summary").press("Enter");
    await expect(result).toContainText(task.due);
    await expect(result).toContainText("2026-12-14");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(result.getByRole("table")).toBeVisible();
    await result.screenshot({ path: "test-results/planning-" + locale + ".png" });
    const download = page.waitForEvent("download");
    await page.getByTestId("export-plan").click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("ghayl-planning.json");
    const exported = JSON.parse(await readFile(await file.path(), "utf8"));
    expect(exported).toMatchObject({ revision: 3, loads: data.loads, rollups: data.rollups, items: [task] });
    expect(exported.scenarios).toHaveLength(2);
    await page.getByText(/Timeline by due date|الجدول الزمني حسب الاستحقاق/).press("Enter");
    await page.getByRole("link", { name: /Survey — Team/ }).press("Enter");
    await expect(page.locator("#task-t")).toBeFocused();
    const calendar = page.getByTestId("calendar-form");
    await calendar.locator("[name=title]").fill("New");
    await calendar.locator("[name=owner]").fill("Lead");
    await calendar.getByRole("button").click();
    await expect(page.getByRole("alert").filter({ hasText: /working days|أيام العمل/ })).toBeFocused();
    await expect(calendar.locator("[name=title]")).toHaveValue("New");
  });
}

for (const locale of ["en-US", "ar-OM"]) {
  test("Keyboard Gantt dates, dependency and joint workload in " + locale, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedAuthedSession(page, TEST_USER);
    await installShellMocks(page);
    await page.addInitScript(l => localStorage.setItem("GhaylProjects.dashboard.lng", l), locale);
    const permissions = ["View", "Manage", "Update"].map(p => "Permissions.Projects.Workspace." + p);
    const tasks = ["Survey", "Permit"].map((title, i) => ({
      title, id: String(i), owner: "Crew", projectId: "p", resourceId: "r", estimateHours: 5, done: false,
      start: i ? "2028-03-02" : "2028-02-28", due: i ? "2028-03-02" : "2028-03-01",
      baseline: i ? "2028-03-02" : "2028-03-01", prerequisite: null, milestone: !!i,
    }));
    const data = {
      initiatives: [{ id: "i", title: "Health", owner: "Crew" }],
      projects: [{ id: "p", title: "Clinic", owner: "Crew", initiativeId: "i" }],
      calendars: [{ id: "r", title: "Clinic team", owner: "Crew", hoursPerDay: 8, weekdays: [0, 1, 2, 3, 4], daysOff: [] }],
      items: tasks, notes: [], scenarios: [] as object[],
    };
    let revision = 0;
    const snapshot = () => ({ revision, data });
    await page.route("**/api/v1/identity/permissions", route => route.fulfill({ json: permissions }));
    await page.route("**/api/v1/projects/units", route => route.fulfill({ json: [] }));
    await page.route("**/api/v1/projects/workspace", route => route.fulfill({ json: snapshot() }));
    await page.route("**/api/v1/projects/update", route => {
      const body = route.request().postDataJSON();
      expect(body.revision).toBe(revision);
      expect(body.operation).toBeTruthy();
      if (body.action === "revise") {
        expect(body).toMatchObject({ id: "1", start: "2028-03-02", due: "2028-03-05", estimateHours: 5, resourceId: "r" });
        tasks[1].due = body.due;
      } else {
        expect(body).toMatchObject({ action: "link", id: "1", prerequisite: "0" });
        tasks[1].prerequisite = body.prerequisite;
      }
      revision++;
      return route.fulfill({ json: snapshot() });
    });
    await page.route("**/api/v1/projects/manage", route => {
      const body = route.request().postDataJSON();
      expect(body).toMatchObject({ action: "scenario", version: 1, revision: 2,
        moves: tasks.map(task => ({ id: task.id, start: "2028-03-05", due: "2028-03-05" })) });
      data.scenarios.push({ ...body, baseRevision: revision++, recorded: "2028-02-01T00:00:00Z", actor: "Lead",
        moves: tasks.map((task, i) => ({ ...body.moves[i], taskId: task.id, taskTitle: task.title,
          resourceId: "r", resourceTitle: "Clinic team", originalResourceTitle: "Clinic team",
          originalDue: task.due, estimateHours: 5 })),
        loads: [{ resourceId: "r", date: "2028-03-05", originalHours: 2.5, hours: 10, capacity: 8, overloaded: true }] });
      return route.fulfill({ json: snapshot() });
    });
    await page.goto("/projects");
    const chart = page.getByTestId("gantt");
    await chart.locator("summary").press("Enter");
    await expect(chart.getByRole("button", { name: /^Survey/ })).toHaveAccessibleName(/2028-03-01 3 /);
    await chart.getByRole("button", { name: /^Permit/ }).press("Enter");
    const editor = page.getByTestId("gantt-editor");
    await editor.locator('[name="due"]').fill("2028-03-05");
    await editor.locator("form").first().locator("button").press("Enter");
    await expect(editor.locator("p")).toContainText("2028-03-05");
    await editor.locator("select").selectOption("0");
    await editor.locator("form").last().locator("button").press("Enter");
    await expect(chart.locator("svg path")).toHaveCount(1);
    await page.getByTestId("planning").locator(":scope > summary").press("Enter");
    const form = page.getByTestId("scenario-form");
    await form.locator('[name="title"]').fill("Both");
    await form.locator('[name="owner"]').fill("Lead");
    await form.locator('button[type="button"]').first().press("Enter");
    await expect(form.locator("fieldset")).toHaveCount(2);
    for (const field of await form.locator('input[type="date"]').all()) await field.fill("2028-03-05");
    await form.locator('button[type="submit"]').press("Enter");
    const snapshotView = page.getByTestId("scenarios").locator("details");
    await snapshotView.locator("summary").press("Enter");
    await expect(snapshotView.locator("tbody")).toContainText(/Over capacity|تجاوز السعة/);
    await expect(snapshotView).toContainText("Survey");
    await expect(snapshotView).toContainText("Permit");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.reload();
    await expect(page.locator("#task-1")).toContainText("Survey");
    await expect(page.locator("#task-1")).toContainText(locale === "ar-OM" ? "فرق الأيام 3" : "Change in days 3");
    expect(revision).toBe(3);
  });
}
