// Only use a disposable local Acme demo. Creates roles, unit grants and portfolios.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const { chromium, expect } = createRequire(new URL("../clients/dashboard/package.json", import.meta.url))("@playwright/test");
const password = process.env.Seed__DemoPassword;
assert.ok(password, "Provide the local demo password");
const browser = await chromium.launch();
const base = "http://localhost:5177";
const api = "http://127.0.0.1:5098";
const tag = randomUUID().slice(0, 8);
const view = "Permissions.Projects.Workspace.View";
const update = "Permissions.Projects.Workspace.Update";
async function login(name, language, theme) {
  const page = await browser.newPage({ baseURL: base });
  page.setDefaultTimeout(15000);
  await page.addInitScript(({ language, theme }) => {
    localStorage.setItem("GhaylProjects.dashboard.lng", language);
    localStorage.setItem("GhaylProjects.theme", theme);
  }, { language, theme });
  assert.equal((await (await page.request.get("/config.json")).json()).apiBase, api);
  await page.goto("/login");
  await page.locator("#tenant").fill("acme");
  await page.locator("#email").fill(name + "@acme.com");
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => !url.pathname.includes("login"));
  return page;
}
async function call(page, path, body, status = 200, method = body === undefined ? "GET" : "POST") {
  const result = await page.evaluate(async ({ api, path, body, method }) => {
    const token = localStorage.getItem("GhaylProjects.dashboard.accessToken");
    const response = await fetch(api + "/api/v1/" + path, {
      headers: { tenant: "acme", authorization: "Bearer " + token, "content-type": "application/json" },
      method, body: JSON.stringify(body),
    });
    const text = await response.text();
    if (!response.ok && text.includes("Protected ")) throw Error("Unexpected task in error response");
    return { status: response.status, value: response.ok && text ? JSON.parse(text) : null };
  }, { api, path, body, method });
  assert.equal(result.status, status, method + " " + path.split("?")[0] + " HTTP " + result.status);
  return result.value;
}
async function openUnit(page, unit, locale, theme) {
  await page.goto("/projects");
  await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar-OM" ? "rtl" : "ltr");
  await page.locator("main").filter({ has: page.locator("h1") }).last().locator("select").first().selectOption(unit);
  await expect(page.locator("article")).toHaveCount(1);
  await expect(page.locator("article")).toContainText("Protected " + tag);
  assert.equal(await page.locator("html").evaluate(el => el.classList.contains("dark")), theme === "dark");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}
try {
  const admin = await login("admin", "en-US", "light");
  const alice = await login("alice", "ar-OM", "dark");
  const userId = (await call(alice, "identity/profile")).id;
  assert.ok(userId && userId !== (await call(admin, "identity/profile")).id);
  const name = "QA-" + tag;
  const role = await call(admin, "identity/roles", { name, id: "", description: "Projects test contributor" });
  await call(admin, "identity/" + role.id + "/permissions", { roleId: role.id, permissions: [view, update] }, 200, "PUT");
  await call(admin, "identity/users/" + userId + "/roles", { userId, userRoles: [{ roleName: name, enabled: true }] });
  await alice.close();
  const editor = await login("alice", "ar-OM", "dark");
  await editor.setViewportSize({ width: 390, height: 844 });
  const permissions = await call(editor, "identity/permissions");
  assert.ok(permissions.includes(view) && permissions.includes(update) && !permissions.includes("Permissions.Organizations.AccessAll"));
  const typeId = await call(admin, "organizations/types", { name });
  const unit = await call(admin, "organizations/units", { name, typeId, code: tag });
  const org = "organizations/units/" + unit;
  const validFromUtc = new Date(Date.now() - 60000).toISOString();
  const grant = permission => call(admin, org + "/grants", { id: unit, userId, permission, validFromUtc });
  const member = await call(admin, org + "/memberships", { id: unit, userId, validFromUtc, isPrimary: false });
  const viewGrant = await grant(view);
  await grant(update);
  const path = action => "projects/" + action + "?unit=" + unit;
  const read = path("workspace");
  const manage = path("manage");
  const write = path("update");
  const project = async (title, parent, revision) => call(admin, manage, {
    action: parent ? "project" : "initiative", revision, operation: randomUUID(), title, parent, owner: "Owner " + tag, member: userId,
  });
  const goal = (await project("Review " + tag, null, 0)).data.initiatives[0].id;
  const id = (await project("Plan " + tag, goal, 1)).data.projects[0].id;
  const item = { action: "item", revision: 2, operation: randomUUID(), title: "Protected " + tag, id, owner: "Crew " + tag, member: userId, due: "2027-01-01" };
  const task = (await call(editor, write, item)).data.items[0].id;
  await openUnit(admin, unit, "en-US", "light");
  await openUnit(editor, unit, "ar-OM", "dark");
  console.log("Two sessions opened unit, valid assignment saved");
  const adminDark = await login("admin", "en-US", "dark");
  const editorLight = await login("alice", "ar-OM", "light");
  await openUnit(adminDark, unit, "en-US", "dark");
  await openUnit(editorLight, unit, "ar-OM", "light");
  console.log("Four session/locale/theme checks passed");

  const note = revision => ({ action: "health", parent: id, title: "Permit", owner: "atRisk",
    next: "Review", riskOwner: "Delivery", review: "2027-01-01", revision, operation: randomUUID() });
  await call(editor, manage, note(3), 403);
  const samples = { read: [], revise: [], health: [], conflict: [] };
  async function timed(kind, operation) {
    const start = performance.now();
    const result = await operation();
    samples[kind].push(performance.now() - start);
    return result;
  }
  let revision = 3;
  for (let i = 0; i < 20; i++) {
    const risk = i % 2 === 0;
    const edit = { ...item, id: task, action: "revise", operation: randomUUID(), revision, phase: "Phase " + i };
    const [saved, ...reads] = await Promise.all([
      risk ? timed("health", () => call(admin, manage, note(revision))) :
        timed("revise", () => call(editor, write, edit)),
      ...[adminDark, editorLight, risk ? editor : admin].map(page => timed("read", () => call(page, read))),
    ]);
    assert.equal(saved.revision, revision + 1);
    for (const snapshot of reads) {
      assert.ok(snapshot.revision === revision || snapshot.revision === saved.revision);
      assert.equal(snapshot.data.items[0].id, task);
    }
    await timed("conflict", () => call(editor, write, { ...edit, operation: randomUUID() }, 409));
    revision = saved.revision;
  }
  const check = await call(editor, read);
  assert.equal(check.revision, 23);
  assert.equal(check.data.notes.length, 10);
  assert.equal(check.data.items[0].phase, "Phase 19");
  for (const [kind, values] of Object.entries({ ...samples, all: Object.values(samples).flat() })) {
    values.sort((a, b) => a - b);
    const quantile = p => values[Math.ceil(p * values.length) - 1].toFixed(1);
    console.log(kind, values.length, "p50", quantile(0.5), "p95", quantile(0.95), "max", quantile(1));
  }

  async function cleared(page) {
    await expect(page.locator("article")).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText(tag);
    await expect(page.locator('option[value="' + unit + '"]')).toBeDisabled();
  }
  async function refusedExport(page) {
    let downloads = 0;
    page.on("download", () => downloads++);
    const denied = page.waitForResponse(r => r.url().endsWith(read) && r.request().method() === "GET");
    await page.getByRole("button", { name: /تصدير|Export filtered/ }).click();
    assert.equal((await denied).status(), 403);
    await cleared(page);
    assert.equal(downloads, 0);
  }
  await call(admin, org + "/memberships/" + member + "/end", null);
  await call(editor, read, undefined, 403);
  await call(editor, write, item, 403);
  await call(editor, write, { revision, action: "complete", id: task }, 403);
  await call(admin, write, { ...item, revision, operation: randomUUID() }, 422);
  assert.ok(!(await call(editor, "projects/units")).some(u => u.id === unit));
  await refusedExport(editor);
  const rejected = editorLight.waitForResponse(r => r.url().endsWith(write) && r.request().method() === "POST");
  await editorLight.locator("article").getByText("إتمام المهمة").click();
  assert.equal((await rejected).status(), 403);
  await cleared(editorLight);
  console.log("Ended membership with live grants: read, replay, completion, reassignment and export denied");

  await call(admin, org + "/memberships", { id: unit, userId, validFromUtc: new Date().toISOString(), isPrimary: false });
  await openUnit(editorLight, unit, "ar-OM", "light");
  assert.equal((await call(editor, read)).revision, revision);
  await call(admin, org + "/grants/" + viewGrant + "/revoke", null);
  await refusedExport(editorLight);
  await call(editor, write, { revision, action: "complete", id: task }, 403);
  assert.ok(!(await call(editor, "projects/units")).some(u => u.id === unit));
  const final = await call(admin, read);
  assert.equal(final.revision, revision);
  assert.equal(final.data.items[0].done, false);
  console.log("Rejoined member regained access. Revoked View with live membership: denial and isolation passed");
} finally { await browser.close(); }
