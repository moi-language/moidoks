import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const read = file => readFileSync(file,"utf8");
const {default:types}=await import("../dist/library.js");
assert(!types.some(t=>t.module.includes(".simulation.")));
const runs=JSON.parse(read("examples/runs.json"));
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
      const alphabetical=html.match(/<details class="chapterIndex">(.+?)<\/details>/)[1];
      assert.equal(new Set([...alphabetical.matchAll(/href="([^"]+)"/g)].map(m=>m[1])).size,80);
      assert(html.includes('<a class=catalog href="'+locale+'/reference/#library">'));
      assert(html.includes('<a class="shortcut" href="'+locale+'/book/39/">'));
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
      assert(html.includes("<ol class=steps>"),file);
      assert(html.includes('class="predict"') && html.includes('id="project-task"'),file);
      if(runs[id] && !["75","77","78","80"].includes(id)) assert(html.includes('id="experiment"'),file);
      assert(!html.includes("{ return 1 }"), file+" unexplained exit");
      if(id==="43") {
        assert(html.includes("Result&lt;int, CapacityError&gt;") && html.includes("[41] no nodes available"), file);
      }
      if(id==="32") assert(html.includes("#7 Ana / 101"), file);
      if(id==="35") {
        assert(html.includes("handover: 1 open") && html.includes("handover: 0 open"),file);
        const comment={"pt-br":"Abra dois chamados",en:"Open two tickets",es:"Abre dos incidencias",fr:"Ouvrez deux tickets",de:"Öffne zwei Tickets",ja:"同じボードに2件"};
        assert(html.includes("// "+comment[locale]),file);
      }
      assert((html.match(/<pre data-file=/g)||[]).length>=2,file);
      assert(!/class (ShortWriter|Tick|Fixed) |func (release|fetchStatus|permission|submit|compatible)\(/.test(html),file);
      if(Number(id)<=23) {
        const [module,method]=read("book/"+id+".txt").split("\n")[0].split(" ");
        const {args=[],lines,linuxX64}=runs[id];
        if(linuxX64) {
          assert(html.includes("Linux x86-64 · exit "+linuxX64.status),file);
          assert(html.includes("<samp>"+linuxX64.lines.join("&#10;")+"</samp>"),file);
        }
        assert(html.includes("moil run C"+id+".moi"+args.map(a=>" "+a).join("")),file);
        assert(html.includes("<samp>"+lines.join("&#10;").replaceAll(">","&gt;")+"</samp>"),file);
        assert(html.includes("."+method+"(") && html.includes(module.replaceAll("/",".")),file);
        assert(html.includes('id="api"') && html.includes('id="source"') && html.includes('id="integration"'),file);
        assert(!html.includes('class=challenge'),file);
        continue;
      }
      assert.equal((html.match(/class=challenge/g)||[]).length,3,file);
      if(["64","70","71","72","73","74","75","76","79"].includes(id)){
        if(id==="79") for(const value of ["gh run view 52095519071","contributions.yml","moil build Catalog.moi --wasm","node test.mjs"])
          assert(html.includes(value),file+" "+value);
        if(Number(id)>=70 && Number(id)<=74) assert(html.includes("localPkg publish")&&html.includes('MOIL_REGISTRY='),file);
        continue;
      }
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

assert(read("dist/pt-br/index.html").includes('href="pt-br/guide/"'));
const guide = "dist/pt-br/guide/";
const pages = readdirSync(guide,{recursive:true}).filter(file=>file.endsWith("index.html"));
assert(pages.length>=64);
assert.match(read(guide+"index.html"), /class="path"><li>Programas e variáveis/);
for (const file of pages) {
  const html = read(guide+file);
  for (const [,href] of html.matchAll(/href="([^"]+)"/g)) {
    const url = new URL(href,"https://docs.test/pt-br/guide/"+file);
    if (url.origin!=="https://docs.test") continue;
    const target="dist"+url.pathname+(url.pathname.endsWith("/")?"index.html":"");
    assert(existsSync(target),file+" → "+href);
    if (url.hash && target.startsWith(guide)) assert(read(target).includes('id="'+url.hash.slice(1)+'"'),href);
  }
}
