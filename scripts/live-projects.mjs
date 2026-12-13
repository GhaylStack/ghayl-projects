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
    assert.equal((await response).status(), 200);
    await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
  };
  async function add(field, values) {
    const form = page.locator('form:has([name="' + field + '"])').first();
    for (const [name, value] of Object.entries(values)) await form.locator('[name="' + name + '"]').fill(value);
    await write(() => form.getByRole("button", { name: "Add" }).click());
  }
  await add("objective", { title: "Access", objective: "تحسين الوصول", owner: "Planning" });
  await add("parent", { title: "Clinic", owner: "Delivery" });
  await add("due", { title: "Survey", owner: "Team A", due: "2026-12-12" });
  await page.locator('input[name="milestone"]').check();
  await add("due", { title: "Approval", owner: "Team B", due: "2026-12-13" });
  const approval = page.locator("article").filter({ hasText: "Approval" });
  await approval.getByText("Edit task and prerequisite").click();
  await approval.locator('[name="due"]').fill("2026-12-16");
  await write(() => approval.getByRole("button", { name: "Save", exact: true }).click());
  await expect(approval).toContainText("Change in days 3");
  const timeline = page.getByText("Timeline by due date", { exact: true });
  await timeline.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("li").filter({ hasText: "Approval" }).last()).toContainText("Change in days 3");
  await write(() => approval.locator("select").selectOption({ index: 1 }));
  await expect(approval.getByText("Mark complete")).toBeDisabled();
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
  for (const title of ["Survey", "Approval"]) {
    const row = page.locator("article").filter({ has: page.locator("h3").filter({ hasText: title }) });
    await write(() => row.getByText("Mark complete").click());
  }
  await page.evaluate(() => localStorage.setItem("GhaylProjects.dashboard.lng", "ar-OM"));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("h2").filter({ hasText: "معرّض للخطر" })).toBeVisible();
  await expect(page.getByText("Permit pending", { exact: true })).toBeVisible();
  await expect(page.getByText("Permit requested", { exact: true })).toBeVisible();
  await expect(page.getByText("2/2 (100%)").first()).toBeVisible();
  console.log("PASS live bilingual review, reload, filtered export, blocker focus and two attributed risk notes at 100%");
} finally { await browser.close(); }
