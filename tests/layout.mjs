// Exercise the built files in an isolated browser with no external traffic.
import { chromium } from "playwright-core";
import { strict as assert } from "node:assert";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve, extname } from "node:path";

const base = "https://docs.test/moidoks/";
const types = { ".html": "text/html; charset=utf-8", ".js":"text/javascript", ".mjs": "text/javascript",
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
    const page = await browser.newPage({ locale: "pt-BR", viewport: { width, height: 900 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(6000);
    await page.route("**/*", async route => {
      const url = route.request().url().split("?")[0];
      if (!url.startsWith(base)) return route.abort();
      const path = url.slice(base.length) + (url.endsWith("/") ? "index.html" : "");
      if (!/^[a-z0-9.\/-]+$/.test(path) || path.includes("..")) return route.abort();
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
    await page.locator(".primary").click();
    await page.locator("#api").waitFor();
    assert(page.url().endsWith("/pt-br/book/01/"));
    await page.locator('pre[data-file="API"] .kw').first().waitFor();
    await page.locator("#read").click();
    await page.locator("#star").click();
    await page.locator("#locale").selectOption("ja");
    await page.locator("html[lang=ja] #star[aria-pressed=true]").waitFor();
    await check();
    for (const lang of ["pt-br","en","es","fr","de","ja"]) {
      await page.goto(base+lang+"/book/77/");
      await page.locator("#lab button").nth(1).click();
      await page.locator("#lab button").nth(1).click();
      await page.getByText(/= 2 \/ 12/).waitFor();
      await check();
      await page.goto(base+lang+"/book/80/");
      await page.getByText("progress(2, 3) → 66%",{exact:true}).waitFor();
      await check();
      if (lang === "en") await page.screenshot({ path:"build/layout/reader-"+width+".png" });
    }
    await page.goto(base+"fr/livro/14/#source");
    await page.waitForURL(base+"fr/book/14/#source");
    await page.locator("#api").waitFor();
    await check();
    await page.goto(base+"de/reference/");
    const tree=page.locator("#apiIndex");
    const cli=tree.locator('summary[title="moilang.library.cli"]');
    await cli.waitFor();
    assert(await tree.evaluate(node=>node.scrollHeight===node.clientHeight && node.clientHeight>innerHeight));
    await page.locator(".packageTools button").last().click();
    assert.equal(await tree.locator(".apiType:visible").count(),0);
    await cli.click();
    const args=tree.locator('summary[title="moilang.library.cli.Arguments"]');
    await args.click();
    await tree.locator(".typeIntro:visible + pre").waitFor();
    assert.match(await tree.locator(".typeIntro:visible").innerText(),/Last occurrence wins/);
    await check();
    await page.locator("#apiSearch").fill("no-such-package-xyz");
    assert.equal(await tree.locator("summary:visible").count(),0);
    await page.locator("#apiSearch").fill("strict weak ordering");
    const ordering=tree.locator('.apiType:has(> summary[title="moilang.library.algorithms.ordering.Ordering"])');
    await ordering.locator("summary").click();
    const assets=await page.evaluate(()=>performance.getEntriesByType("resource").map(entry=>entry.name));
    const revision=new URL(assets.find(url=>url.includes("/reader.mjs"))).search;
    assert.match(revision,/^\?v=(?:[a-f0-9]{40}|local)$/);
    for(const file of ["browser.mjs","reader-data.js","library.js","reader.css"])
      assert(assets.some(url=>url.endsWith("/"+file+revision)),file);
    await ordering.locator("pre .call").filter({hasText:"lowerBound"}).waitFor();
    await ordering.locator(".member").filter({hasText:"input remains untouched"}).waitFor();
    for(const theme of ["light","dark"]) {
      await page.locator("#theme").selectOption(theme);
      const colors=await ordering.locator("pre").evaluate(pre=>[".kw",".type",".call"].map(s=>getComputedStyle(pre.querySelector(s)).color));
      assert.equal(new Set(colors).size,3);
      await check();
    }
    await page.locator("#apiSearch").fill("");
    await args.waitFor();
    assert.equal(await ordering.isVisible(),false);
    await page.locator(".packageTools button").first().click();
    await ordering.waitFor();
    await page.locator("#apiSearch").fill("queryBatch");
    await page.locator("#apiIndex .apiType:visible > summary").filter({hasText:"TransactionExecutor"}).click();
    await page.locator("#apiIndex pre:visible").filter({hasText:"queryBatch"}).waitFor();
    await check();
    // Type while the reader data is still loading.
    let resume;
    const ready=new Promise(resolve=>{resume=resolve;});
    await page.route("**/pt-br/reader-data.js?*",async route=>{await ready; await route.fallback();},{times:1});
    await page.goto(base+"pt-br/",{waitUntil:"commit"});
    await page.locator("#find").fill("mpkg");
    resume();
    await check();
    await page.locator("#suggest a").first().click();
    await page.locator("#query").fill("MATH");
    await page.getByText("demo.math", {exact:true}).waitFor();
    await check();
    await page.locator("#query").fill("outro");
    await page.getByText(/Nenhum pacote encontrado/).waitFor();
    for (const article of ["instalacao", "recursos", "praticas", "roadmap"]) {
      await page.goto(base + article + "/");
      await page.locator("#topics").waitFor({state:"attached"});
      await check();
    }
    assert.deepEqual(errors, []);
    console.log("Layout, example and mpkg passed at", width);
    await page.close();
  }
} finally {
  await browser.close();
}
