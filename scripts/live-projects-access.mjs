// Disposable Acme demo only. Requires the Vite dashboard and a freshly seeded local database.
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { chromium, expect } = createRequire(new URL("../clients/dashboard/package.json", import.meta.url))("@playwright/test");
const { PROJECTS_DISPOSABLE, PROJECTS_ORIGIN: origin, PROJECTS_API: api, Seed__DemoPassword: password } = process.env;
assert.equal(PROJECTS_DISPOSABLE, "yes");
assert.ok(password);
for (const value of [origin, api]) assert.match(value, /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/);
const browser = await chromium.launch();
const login = async email => {
  const page = await browser.newPage({ baseURL: origin });
  page.setDefaultTimeout(20000);
  const config = await (await page.request.get("/config.json")).json();
  assert.equal(config.apiBase, api);
  assert.equal(config.demoMode, true);
  await page.goto("/login?culture=en-US");
  await page.locator("#tenant").fill("acme");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(u => u.origin === origin && !u.pathname.includes("login"));
  return page;
};
const request = (page, path, body, method = body === undefined ? "GET" : "POST", status = 200) =>
  page.evaluate(async ({ path, method, body, status }) => {
    const { apiFetch } = await import("/src/lib/api-client.ts");
    try {
      const result = await apiFetch("/api/v1/" + path, { method, body: JSON.stringify(body) });
      if (status !== 200) throw Error("unexpected success");
      return result;
    } catch (error) {
      if (error.status !== status) throw Error(method + " " + path + " expected " + status + " got " + error.status);
    }
  }, { path, method, body, status });
try {
  const admin = await login("admin@acme.com");
  const identity = (route, body, method) => request(admin, "identity/" + route, body, method);
  const org = (route, body) => request(admin, "organizations/" + route, body, "POST");
  const actor = (await identity("profile")).id;
  const initial = await login("alice@acme.com");
  const userId = (await request(initial, "identity/profile")).id;
  assert.ok(userId && actor && actor !== userId);
  await initial.context().close();
  const name = "Projects-" + randomUUID().slice(0, 8);
  const role = await identity("roles", { id: "", name, description: "Disposable Projects review" });
  const permissions = ["View", "Update"].map(key => "Permissions.Projects.Workspace." + key);
  await identity(role.id + "/permissions", { roleId: role.id, permissions }, "PUT");
  await identity("users/" + userId + "/roles", { userId, userRoles: [{ roleName: name, enabled: true }] });
  const typeId = await org("types", { name });
  const unit = await org("units", { name, typeId, code: randomUUID().replaceAll("-", "") });
  const base = "units/" + unit + "/";
  const member = () => ({ id: unit, userId, validFromUtc: new Date().toISOString() });
  const membership = await org(base + "memberships", member());
  const grant = permission => org(base + "grants", { ...member(), permission });
  const view = await grant(permissions[0]);
  const update = await grant(permissions[1]);
  const editor = await login("alice@acme.com");
  const route = key => "projects/" + key + "?unit=" + unit;
  let state = await request(admin, route("workspace"));
  const post = async (endpoint, command, status = 200, page = admin) => {
    const result = await request(page, route(endpoint), { revision: state.revision, operation: randomUUID(), ...command }, "POST", status);
    if (status === 200) {
      assert.equal(result.revision, state.revision + 1);
      state = result;
    }
  };
  const owner = "Planning";
  await post("manage", { action: "initiative", title: "تحسين الوصول", objective: "Reduce waiting", owner, member: userId });
  const parent = state.data.initiatives[0].id;
  for (const title of ["Survey", "Delivery", "Empty"])
    await post("manage", { action: "project", title, owner, parent, member: userId });
  const [first, second] = state.data.projects;
  const item = { action: "item", owner: "Crew", due: "2026-12-13", phase: "Review", member: userId };
  await post("update", { ...item, id: first.id, title: "Survey A", start: "2026-12-14" }, 422);
  await post("update", { ...item, id: first.id, title: "Survey A", due: "2026-12-12", owner: "Surveyor" }, 200, editor);
  for (let i = 1; i <= 9; i++) await post("update", { ...item, id: second.id, title: "Permit " + i });
  const [a, b, c, d] = state.data.items;
  const link = (id, prerequisite, status) => post("update", { action: "link", id, prerequisite }, status);
  const finish = (id, status, page) => post("update", { action: "complete", id }, status, page);
  await link(b.id, a.id);
  await link(c.id, b.id);
  await link(a.id, a.id, 422);
  await link(a.id, c.id, 422);
  await finish(b.id, 422);
  const competing = await Promise.allSettled([admin, editor].map(page =>
    request(page, route("update"), { action: "start", revision: state.revision, operation: randomUUID(), id: a.id })));
  const winner = competing.find(result => result.status === "fulfilled");
  assert.equal(winner?.value.revision, state.revision + 1);
  assert.match(competing.find(result => result.status === "rejected")?.reason.message, /got 409/);
  state = winner.value;
  await link(a.id, d.id, 422);
  assert.deepEqual(await request(editor, route("workspace")), state);
  const note = { action: "health", parent: second.id, owner: "atRisk", title: "Permit pending",
    riskOwner: "Lead", review: "2026-12-16", next: "Contact council" };
  await post("manage", note, 403, editor);
  await post("manage", { ...note, title: "Permit requested" });
  const retry = { ...note, revision: state.revision, operation: randomUUID() };
  const results = await Promise.all([1, 2].map(() => request(admin, route("manage"), retry)));
  assert.deepEqual(results[0], results[1]);
  state = results[0];
  assert.equal(state.data.notes.length, 2);
  assert.ok(state.data.notes.every(n => n.author === actor && Date.parse(n.recorded)));
  const measure = { action: "measure", parent, title: "Wait", owner: "min", baseline: 30, current: 24, target: 15, observed: "2025-12-01" };
  await post("manage", measure);
  await post("manage", { ...measure, owner: "hours", observed: "2025-12-02" }, 422);
  const observations = state.data.measurements;
  const open = async page => {
    await page.goto("/projects?culture=en-US");
    await page.getByLabel("Portfolio access").selectOption(unit);
    await expect(page.getByText(/تحسين الوصول.*Reduce waiting/)).toBeVisible();
    await expect(page.locator("h2").filter({ hasText: "No report yet" })).toBeVisible();
    await page.locator("section select").first().selectOption(second.id);
  };
  await editor.clock.setFixedTime(new Date("2026-12-12T21:00:00Z"));
  await open(editor);
  await expect(editor.locator("#task-" + b.id)).toContainText("Blocked");
  await expect(editor.locator("#task-" + b.id)).not.toContainText("Overdue");
  await editor.getByRole("button", { name: /^Blocked/ }).click();
  await expect(editor.locator("article")).toHaveCount(2);
  await editor.getByText("Save status filter").click();
  const jump = editor.locator("article").getByRole("button", { name: /Survey A.*Surveyor/ });
  await jump.focus();
  await editor.keyboard.press("Enter");
  await expect(editor.locator("#task-" + a.id)).toBeFocused();
  await expect(editor.locator("#task-" + a.id)).toContainText("Overdue");
  await org(base + "grants/" + update + "/revoke");
  await finish(a.id, 403, editor);
  await open(editor);
  await expect(editor.locator("article")).toHaveCount(2);
  const exportButton = editor.getByText("Export filtered report");
  const download = editor.waitForEvent("download");
  await exportButton.click();
  const report = JSON.parse(await readFile(await (await download).path(), "utf8"));
  assert.deepEqual(report.items, [b, c].map(i => state.data.items.find(row => row.id === i.id)));
  assert.ok(Date.parse(report.exportedAt));
  assert.equal(report.revision, state.revision);
  let deniedDownloads = 0;
  editor.on("download", () => deniedDownloads++);
  const denied = async () => {
    await exportButton.click();
    await expect(editor.locator("article")).toHaveCount(0);
    await expect(editor.getByText(/Surveyor|Permit pending|تحسين الوصول/)).toHaveCount(0);
    await request(editor, route("workspace"), undefined, "GET", 403);
    await finish(b.id, 403, editor);
    assert.equal(deniedDownloads, 0);
  };
  await grant(permissions[1]);
  await org(base + "memberships/" + membership + "/end");
  await denied();
  await org(base + "memberships", member());
  await open(editor);
  await expect(editor.locator("article")).toHaveCount(2);
  await org(base + "grants/" + view + "/revoke");
  await denied();
  await finish(b.id, 422);
  await finish(a.id);
  await open(admin);
  await expect(admin.getByText("1/10 (10%)")).toBeVisible();
  await admin.getByText("Initiative report", { exact: true }).click();
  await expect(admin.getByText("No work items")).toBeVisible();
  for (const row of state.data.items.slice(1)) await finish(row.id);
  assert.deepEqual(state.data.measurements, observations);
  assert.deepEqual((await request(admin, route("manage"), retry)), state);
  for (const locale of ["en-US", "ar-OM"]) for (const theme of ["light", "dark"]) {
    await admin.setViewportSize({ width: theme === "dark" ? 390 : 1440, height: 844 });
    await admin.evaluate(({ locale, theme }) => {
      localStorage.setItem("GhaylProjects.theme", theme);
      localStorage.setItem("GhaylProjects.dashboard.lng", locale);
    }, { locale, theme });
    await admin.goto("/projects?culture=" + locale);
    await admin.locator("select").filter({ has: admin.locator('option[value="' + unit + '"]') }).selectOption(unit);
    await admin.locator("section select").first().selectOption(second.id);
    await expect(admin.locator("html")).toHaveAttribute("dir", locale === "ar-OM" ? "rtl" : "ltr");
    assert.equal(await admin.locator("html").evaluate(el => el.classList.contains("dark")), theme === "dark");
    await expect(admin.getByText("10/10 (100%)").first()).toBeVisible();
    await expect(admin.locator("article").filter({ hasText: /Overdue|Blocked|متأخرة|متوقفة/ })).toHaveCount(0);
    await expect(admin.locator("h2").filter({ hasText: /At risk|معرّض للخطر/ })).toBeVisible();
    for (const title of ["Permit pending", "Permit requested"]) await expect(admin.getByText(title, { exact: true })).toBeVisible();
    assert.ok(await admin.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  console.log("PASS live unit membership, grant changes, export, cross-project chain, health, outcomes and four locale/theme combinations");
} finally { await browser.close(); }
