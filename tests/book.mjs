import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const read = file => readFileSync(file,"utf8");
const {default:types}=await import("../dist/library.js");
const ordering=types.find(t=>t.module.endsWith(".ordering.Ordering"));
assert.match(ordering.doc,/Strict weak ordering/);
assert(ordering.members.every(m=>m.doc || m.note));
assert(!ordering.members.some(m=>m.signature.includes("method bound(")));
assert.match(ordering.members.find(m=>m.signature.includes(" sorted(")).doc,/input remains untouched/);
for(const {module,api,header,members,doc} of types) {
  assert(doc.trim(),module);
  assert.equal(api,[header,...members.map(m=>m.signature)].join("\n"),"Cached reader contract");
  for(const {signature,number} of members) {
    assert(number>0 && !signature.includes("private "));
  }
}
for (const locale of ["pt-br","en","es","fr","de","ja"]) {
  for(const path of ["","packages/","reference/","roadmap/", ...Array.from({length:80},(_,i)=>"book/"+String(i+1).padStart(2,"0")+"/")]){
    const file = "dist/"+locale+"/"+path+"index.html";
    const html = read(file);
    assert(html.includes('<html lang="'+(locale==="pt-br"?"pt-BR":locale)+'">'),file);
    assert(!html.includes("undefined"),file);
    assert(!/\bRuntime\.|\bvmSocket|\.runtime\.Runtime\b/.test(html),file);
    assert.equal((html.match(/<h1>/g)||[]).length,1,file);
    if(path==="") {
      const scenarios=[...html.matchAll(/class="scenario" href="([^"]+)#scenario"/g)];
      assert.equal(scenarios.length,22);
      assert.equal(new Set(scenarios.map(([,url])=>url)).size,11);
      assert.deepEqual(scenarios.slice(0,11).map(m=>m[1]),scenarios.slice(11).map(m=>m[1]));
      for(const [,url] of scenarios) assert(read("dist/"+url+"index.html").includes('id="scenario"'),url);
    }
    for(const a of html.matchAll(/(?:href|src)="([^"]+)"/g)){
      const target=a[1].split(/[?#]/)[0];
      if(target.startsWith("https:")||target.startsWith("../")) continue;
      assert(!/\.ya?ml$/.test(target));
      assert(existsSync(resolve("dist",target+(target.endsWith("/")?"index.html":""))),target);
    }
    if(path.startsWith("book/")){
      const id=path.split("/")[1];
      const legacy=read("dist/"+locale+"/livro/"+id+"/index.html");
      assert(legacy.includes("../../book/"+id+"/") && legacy.includes("location.hash"),file);
      assert(!/href="[^"]*\/(livro|referencia|pacotes)\//.test(html),file);
      if(Number(id)<=23) {
        assert(html.includes('id="api"') && html.includes('id="source"') && html.includes('id="integration"'),file);
        assert(!html.includes('class=challenge'),file);
        continue;
      }
      assert.equal((html.match(/class=challenge/g)||[]).length,3,file);
      assert.equal((html.match(/class=pair/g)||[]).length,2,file);
      assert(html.includes("<ol class=steps>") && html.includes('class="terms"'),file);
      if(id==="34") {
        for(const value of ["root.package=shop","pricing/Invoice.moi","package shop.pricing","import shop.pricing.Invoice","moil check Main.moi","moil run Main.moi","<samp>750</samp>"])
          assert(html.includes(value),file+" "+value);
        assert(!html.includes("notes.moi"),file);
      } else assert(html.includes("C"+id+".moi"),file);
    }
  }
}
for (const file of readdirSync("dist",{recursive:true})) assert(!/\.ya?ml$/i.test(file));
const wasm = name => new WebAssembly.Instance(new WebAssembly.Module(readFileSync("dist/"+name+".wasm"))).exports;
assert.equal(wasm("sum").evenSum(5),6);
assert.equal(wasm("position").position(3,4),75);
assert.equal(wasm("progress").progress(2,3),66);
assert.equal(wasm("progress").progress(1,0),-1);
console.log("Six editions, 480 chapters, 138 API guides and 1026 exercise presentations and Wasm labs verified");
