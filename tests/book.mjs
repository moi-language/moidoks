import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const read = file => readFileSync(file,"utf8");
for (const locale of ["pt-br","en","es","fr","de","ja"]) {
  for(const path of ["","packages/","reference/","roadmap/", ...Array.from({length:80},(_,i)=>"book/"+String(i+1).padStart(2,"0")+"/")]){
    const file = "dist/"+locale+"/"+path+"index.html";
    const html = read(file);
    assert(html.includes('<html lang="'+(locale==="pt-br"?"pt-BR":locale)+'">'),file);
    assert(!html.includes("undefined"),file);
    assert(!/\bRuntime\.|\bvmSocket|\.runtime\.Runtime\b/.test(html),file);
    assert.equal((html.match(/<h1>/g)||[]).length,1,file);
    for(const a of html.matchAll(/(?:href|src)="([^"]+)"/g)){
      const target=a[1];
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
      assert(html.includes("C"+path.split("/")[1]+".moi"),file);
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
