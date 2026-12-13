// Run only on fresh disposable local demo data. Never print credentials or session tokens.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { chromium, expect } = createRequire(new URL("../clients/dashboard/package.json", import.meta.url))("@playwright/test");
const password = process.env.Seed__DemoPassword;
if (!password) throw Error("Set Seed__DemoPassword for the local demo database.");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: "http://localhost:5177" });
  page.setDefaultTimeout(15000);
  await page.goto("/login");
  const config = await (await page.request.get("/config.json")).json();
  assert.equal(config.apiBase, "http://127.0.0.1:5098");
  await page.locator("#tenant").fill("acme");
  await page.locator("#email").fill("admin@acme.com");
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => !url.pathname.includes("login"));
  await page.goto("/projects");
  await expect(page.locator("h1")).toHaveText("Initiatives and projects", { timeout: 15000 });
  const write = async action => {
    const response = page.waitForResponse(r => r.url().includes("/api/v1/projects/") && r.request().method() === "POST");
    await action();
    const result = await response;
    assert.equal(result.status(), 200);
    await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
    return result.json();
  };
  async function submit(form, values) {
    for (const [name, value] of Object.entries(values)) {
      const control = form.locator('[name="' + name + '"]');
      if (await control.evaluate(el => el.tagName === "SELECT")) await control.selectOption(value);
      else await control.fill(value);
    }
    return write(() => form.getByRole("button").click());
  }
  const add = (field, values) => submit(page.locator('form:has([name="' + field + '"])').first(), values);
  const plan = (type, values) => submit(page.getByTestId(type + "-form"), values);
  const openPlan = () => page.getByTestId("planning").locator(":scope > summary").press("Enter");
  await add("objective", { title: "Access", objective: "تحسين الوصول", owner: "Planning" });
  await add("parent", { title: "Clinic", owner: "Delivery" });
  await openPlan();
  const owner = "Planning";
  const region = await plan("portfolio", { title: "Muscat", owner });
  const district = await plan("portfolio", { title: "السيب", owner, parent: region.data.portfolios[0].id });
  await plan("assign", { id: district.data.initiatives[0].id, parent: district.data.portfolios[1].id });
  await page.getByTestId("calendar-form").locator('[name="weekdays"][value="6"]').check();
  const calendar = await plan("calendar", { title: "Clinic team", owner, hoursPerDay: "8", daysOff: "2026-12-14" });
  const estimate = { resourceId: calendar.data.calendars[0].id, estimateHours: "5" };
  await add("milestone", { title: "Survey", owner: "Team A", due: "2026-12-12", ...estimate });
  await page.locator('input[name="milestone"]').check();
  await add("milestone", { title: "Approval", owner: "Team B", due: "2026-12-13", ...estimate });
  const approval = page.locator("article").filter({ hasText: "Approval" });
  await approval.getByText("Edit task and prerequisite").click();
  await approval.locator('[name="due"]').fill("2026-12-16");
  await write(() => approval.getByRole("button", { name: "Save", exact: true }).click());
  await expect(approval).toContainText("Change in days 3");
  const timeline = page.getByText("Timeline by due date", { exact: true });
  await timeline.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("li").filter({ hasText: "Approval" }).last()).toContainText("Change in days 3");
  const committed = await write(() => approval.locator('select[name="prerequisite"]').selectOption({ index: 1 }));
  await expect(approval.getByText("Mark complete")).toBeDisabled();
  const capacity = page.getByTestId("capacity");
  await expect(capacity.locator("tbody tr")).toHaveCount(2);
  await expect(capacity.locator("tbody tr").last().locator("td").first()).toHaveText("2026-12-16");
  assert.deepEqual(committed.data.loads.map(row => [row.date, row.hours, row.capacity, row.overloaded]),
    [["2026-12-12", 5, 8, false], ["2026-12-16", 5, 8, false]]);
  const alternative = { title: "Clinic shift", owner, id: committed.data.items[1].id };
  const clash = await plan("scenario", { ...alternative, start: "2026-12-12", due: "2026-12-12" });
  const clear = await plan("scenario", { ...alternative, start: "2026-12-13", due: "2026-12-13" });
  assert.deepEqual(clear.data.scenarios[0], clash.data.scenarios[0]);
  assert.deepEqual(clear.data.scenarios.map(s => [s.version, s.originalDue, s.loads[0].hours, s.loads[0].overloaded]),
    [[1, "2026-12-16", 10, true], [2, "2026-12-16", 5, false]]);
  for (const key of ["initiatives", "portfolios", "projects", "items", "loads", "rollups"])
    assert.deepEqual(clear.data[key], committed.data[key]);
  const planFile = page.waitForEvent("download");
  await page.getByTestId("export-plan").press("Enter");
  const downloadedPlan = await planFile;
  assert.equal(downloadedPlan.suggestedFilename(), "ghayl-planning.json");
  const snapshot = JSON.parse(await readFile(await downloadedPlan.path(), "utf8"));
  assert.equal(snapshot.revision, clear.revision);
  assert.ok(Number.isFinite(Date.parse(snapshot.exportedAt)));
  for (const key of ["initiatives", "projects", "calendars", "portfolios", "loads", "rollups", "scenarios"])
    assert.deepEqual(snapshot[key], clear.data[key]);
  assert.deepEqual(snapshot.items, clear.data.items.filter(item => item.resourceId));
  const versions = page.getByTestId("scenarios").locator("details");
  await expect(versions).toHaveCount(2);
  await versions.last().locator("summary").press("Enter");
  await expect(versions.last().locator("tbody td").nth(1)).toHaveText("10");
  await expect(versions.last().locator("tbody td").nth(2)).toHaveText("8");
  await expect(page.getByTestId("portfolios").getByText("0/2 (0%)", { exact: true })).toHaveCount(2);
  await page.getByTestId("planning").locator(":scope > summary").press("Enter");
  await page.getByText("Outcome measurements", { exact: true }).click();
  await add("observed", { title: "Wait", unit: "min", baseline: "30", current: "23", target: "15", observed: "2025-12-01" });
  await page.getByRole("button", { name: /^Blocked/ }).click();
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByText("Save status filter").click();
  await page.reload();
  await expect(page.locator("article")).toHaveCount(1);
  const download = page.waitForEvent("download");
  await page.getByText("Export filtered report").click();
  const report = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.deepEqual(report.items.map(i => i.title), ["Approval"]);
  await approval.getByRole("button", { name: /Survey/ }).click();
  await expect(page.locator("article").first()).toBeFocused();
  for (const note of ["Permit requested", "Permit pending"]) {
    await page.locator('[name="health"]').selectOption("atRisk");
    await add("note", { note, next: "Contact council", riskOwner: "Lead", review: "2026-12-16" });
  }
  let completed;
  for (const title of ["Survey", "Approval"]) {
    const row = page.locator("article").filter({ has: page.locator("h3").filter({ hasText: title }) });
    completed = await write(() => row.getByText("Mark complete").click());
  }
  assert.deepEqual(completed.data.loads, []);
  assert.deepEqual(completed.data.scenarios, clear.data.scenarios);
  assert.deepEqual(completed.data.rollups.map(r => [r.done, r.total, r.estimateHours]), [[2, 2, 10], [2, 2, 10]]);
  await page.evaluate(() => localStorage.setItem("GhaylProjects.dashboard.lng", "ar-OM"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("h2").filter({ hasText: "معرّض للخطر" })).toBeVisible();
  await expect(page.getByText("Permit pending", { exact: true })).toBeVisible();
  await expect(page.getByText("Permit requested", { exact: true })).toBeVisible();
  await expect(page.getByText("2/2 (100%)").first()).toBeVisible();
  await openPlan();
  await expect(capacity.locator("h3")).toContainText("Clinic team");
  await expect(page.getByTestId("portfolios").getByText("2/2 (100%)", { exact: true })).toHaveCount(2);
  await expect(versions.locator("summary")).toHaveCount(2);
  await versions.last().locator("summary").press("Enter");
  await expect(versions.last().locator("tbody td").first()).toHaveText("2026-12-12");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  console.log("PASS live bilingual review, capacity, two scenario versions, nested rollups, filtered export, blocker focus and risk notes");
} finally { await browser.close(); }
