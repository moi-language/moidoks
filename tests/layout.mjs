// Exercise the built files in an isolated browser with no external traffic.
import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve, extname } from "node:path";

const base = "https://docs.test/moidoks/";
const types = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript",
  ".css": "text/css", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".txt": "text/plain" };
const fixture = resolve("build/test-registry");
await mkdir(fixture, {recursive:true});
await writeFile(fixture + "/index", "demo.math 1.0.0 Answer " + "a".repeat(64) + "\n");
const packages = execFileSync("mpkg", ["search"], {
  env: { ...process.env, MOIL_REGISTRY: fixture }, encoding: "utf8",
});
assert.equal(packages.trim(), "demo.math 1.0.0");
await mkdir("build/layout", {recursive:true});
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1366, 768, 375, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(6000);
    await page.route("**/*", async route => {
      const url = route.request().url();
      if (!url.startsWith(base)) return route.abort();
      const path = url.slice(base.length) + (url.endsWith("/") ? "index.html" : "");
      if (!/^[a-z./]+$/.test(path) || path.includes("..")) return route.abort();
      const body = path === "packages.txt" ? packages : await readFile("dist/" + path);
      return route.fulfill({body, contentType:types[extname(path)]});
    });
    const check = async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        "Overflow at " + width + " on " + page.url());
    };
    await page.goto(base);
    await page.locator("#drawing svg").waitFor();
    await check();
    await page.screenshot({ path: "build/layout/home-" + width + ".png" });
    if (width <= 900) await page.locator("#menu").click();
    await page.locator("#topics a[href='sintaxe/']").click();
    await page.getByText("Resultado = 12", {exact:true}).waitFor();
    await check();
    await page.locator("#find").fill("mpkg");
    await page.locator("#suggest a").click();
    await page.locator("#query").fill("MATH");
    await page.getByText("demo.math", {exact:true}).waitFor();
    await check();
    await page.locator("#query").fill("outro");
    await page.getByText(/Nenhum pacote encontrado/).waitFor();
    for (const article of ["instalacao", "recursos", "praticas", "roadmap"]) {
      await page.goto(base + article + "/");
      await check();
    }
    assert.deepEqual(errors, []);
    console.log("Layout, example and mpkg passed at", width);
    await page.close();
  }
} finally {
  await browser.close();
}
