// Run from a checkout with dashboard Playwright and Chromium installed.
// node scripts/verify-projects-handbook.mjs [path-to-extracted-site-directory]
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const { chromium } = createRequire(new URL("../clients/dashboard/package.json", import.meta.url))("@playwright/test");
const source = fileURLToPath(new URL("../site/", import.meta.url));
const target = process.argv[2] ? resolve(process.argv[2]) : source;
const files = dir => readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).slice(resolve(dir).length + 1)).sort();
const expected = files(source);
assert.deepEqual(files(target), expected, "Handbook files differ from checkout");
for (const name of expected) {
  assert.ok(readFileSync(join(source, name)).equals(readFileSync(join(target, name))), name);
}
console.log(expected.length, "handbook files match");
const queries = {
  ar: ["تقويمات الموارد", "السعة", "محاكاة عبء العمل", "المحافظ المتداخلة", "تصدير الخطة", "assignPortfolio"],
  en: ["resource calendars", "capacity", "workload simulation", "nested portfolios", "export entire plan", "assignPortfolio"],
};

const browser = await chromium.launch();
try {
  for (const [language, terms] of Object.entries(queries)) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, offline: true });
    page.setDefaultTimeout(5000);
    const catalog = JSON.parse(readFileSync(join(target, "docs", "search-" + language + ".json"), "utf8"));
    assert.equal(catalog.length, 9);
    const product = catalog.find(item => item.url === "product/index.html");
    assert.ok(product);
    const home = pathToFileURL(join(target, "docs", language, "index.html"));
    for (const term of terms) {
      const query = term.toLowerCase();
      assert.ok(product.text.toLowerCase().includes(query), term);
      await page.goto(home.href);
      await page.keyboard.press("Control+k");
      await page.locator("#search-input").fill(term);
      const link = page.locator('.search-result[href*="product/index.html"]');
      await link.waitFor();
      await link.press("Enter");
      await page.waitForURL(new URL(product.url, home).href);
      assert.ok((await page.locator(".prose").innerText()).toLowerCase().includes(query), term);
      assert.equal(await page.locator("html").getAttribute("dir"), language === "ar" ? "rtl" : "ltr");
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      console.log(language, term, "PASS");
    }
    await page.close();
  }
} finally {
  await browser.close();
}
