import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { lookup, parse } from "./search.mjs";
const read = path => readFileSync(path, "utf8");
const wasm = file => new WebAssembly.Instance(new WebAssembly.Module(readFileSync(file))).exports;
const ui = wasm("dist/catalog.wasm");
assert.equal(ui.main(), 0);
assert.equal(ui.view(true, false, 0, 0), 2);
assert.equal(ui.view(true, false, 2, 0), 3);
assert.equal(ui.visibleCount(19, 2), 19);
assert.throws(() => parse("mpkg: invalid index"));
assert.deepEqual(parse(""), []);
const demo = parse("calc 1.9.1\ncalc 1.10.2\nmath.calc 2.0.0\ncalc.more 1.0.0\n");
const result = lookup(ui, demo, "CaLC");
assert.deepEqual(result.map(item => item.name), ["calc", "calc.more", "math.calc"]);
assert.equal(result[0].version, "1.10.2");
assert.equal(lookup(ui, demo, "absent").length, 0);
const records = parse(read("build/packages.txt"));
console.log("mpkg packages:", records.length);
for (const path of ["", "instalacao/", "sintaxe/", "recursos/", "praticas/", "pacotes/", "roadmap/"]) {
  const html = read("dist/" + path + "index.html");
  assert.match(html, /<h1>/);
  assert.doesNotMatch(html, /href="[^"]*\.ya?ml/i);
  for (const link of html.matchAll(/href="([^":]*\/)" /g))
    read("dist/" + link[1] + "index.html");
  for (const match of html.matchAll(/data-file="(\w+\.moi)"><code>([\s\S]*?)<\/code>/g)) {
    const file = "build/" + match[1];
    writeFileSync(file, match[2].replaceAll("&lt;", "<").replaceAll("&gt;", ">") + "\n");
    const output = execFileSync("moil", ["run", file], { encoding: "utf8" });
    if (match[1] === "Main.moi") assert.match(output, /Olá, Moi!/);
  }
}
execFileSync("moil", ["build", "build/Soma.moi", "--wasm", "-o", "dist/soma.wasm"]);
const example = wasm("dist/soma.wasm");
assert.equal(example.somaPares(0), 0);
assert.equal(example.somaPares(6), 12);
assert.equal(example.somaPares(49), 600);
console.log("Docs, examples, package finder and WebAssembly passed");
