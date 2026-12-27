import {apiGuide,renderGuide,redirects,writeIndex} from "./api.mjs";
// Host adapter: validate records, escape markup, capture real program output
// and stage the variable-length inputs for the Moi page generator.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import assert from "node:assert/strict";
const read = file => readFileSync(file, "utf8").replaceAll("\r", "").trim();
const put = (path, text) => writeFileSync(path, text);
const lines = (path, fields) => put(path, fields.join("\n") + "\n");
const dir = path => mkdirSync(path, {recursive:true});
const revision = process.env.GITHUB_SHA || "local";
assert(/^(?:[a-f0-9]{40}|local)$/.test(revision));
const locales = ["pt-br","en","es","fr","de","ja"];
const names = ["Português","English","Español","Français","Deutsch","日本語"];
const rows = read("translations/ui.txt").split("\n").map(line => line.split("|"));
const pad = i => String(i).padStart(2,"0");
const ids = Array.from({length:80}, (_,i) => pad(i+1));
const escape = s => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll("\n","&#10;");
const inline = s => escape(s.trim()).replace(/`([^`]+)`/g,"<code>$1</code>");
const source = file => escape(read(file));
const run = (file, args = []) => execFileSync("moil", ["run",file,...args], {encoding:"utf8",timeout:60000}).replaceAll("\r","").trim();
const negative = spawnSync("moil", ["check","examples/errors/Missing.moi"],{encoding:"utf8"});
assert.equal(negative.status !== 0 && /MOISL4012/.test(negative.stdout + negative.stderr), true);
run("examples/errors/Fixed.moi");
const glossary = read("translations/terms.txt").split("\n").map(line=>line.split("|"));
for (const term of glossary) assert(term.length===7 && term.every(t=>t.trim()),term[0]);
const cli = read("projects/Progress.moi").replace("// @progress",read("examples/C80.moi").split("func main")[0].split("package lesson")[1].trim());
put("build/Progress.moi",cli);
assert.equal(run("build/Progress.moi",["done","done","todo"]),"66%");
assert.equal(run("examples/C68.moi",["a","ab","ax","b"]),"2");
writeIndex();
const expected = {
  Endpoint:"443", Transport:"2 rejected", Backlog:"5", Report:"sales.csv", Cookies:"lang=pt\ntheme=dark", Columns:"Ana\nLisboa", Shipping:"1350",
  Export:"name,city", Snapshot:"18\n25", Prices:"2", Batches:"3\n3\n4", Invoice:"1000", Release:"1.5"
};
const scenarios = read("translations/scenarios.txt").split("\n").map(line=>{
  const [key,...labels] = line.split("|");
  const [first,group,id,name] = key.split(" ");
  const file = name+".moi";
  const args = name==="Report" ? ["--report","sales.csv"] : [];
  assert(labels.length===6 && labels.every(Boolean) && ids.includes(id),key);
  const output = run("examples/"+file,args);
  assert.equal(output,expected[name],file);
  return {first,group,id,labels,file,code:source("examples/"+file),output:escape(output),args};
});
function invoiceProject() {
  const root="examples/C34/";
  const files=["moislang.properties","pricing/Invoice.moi","Main.moi"];
  const tree="C34/\n├── moislang.properties\n├── Main.moi\n└── pricing/\n    └── Invoice.moi";
  const block=(name,text)=>'<pre data-file="'+name+'"><code>'+escape(text)+'</code></pre>';
  const code=block("C34/",tree)+files.map(name=>block(name,read(root+name))).join("");
  const args={cwd:root,encoding:"utf8",timeout:60000};
  execFileSync("moil",["check","Main.moi"],args);
  const output=execFileSync("moil",["run","Main.moi"],args).trim();
  assert.equal(output,"750");
  return {code,output,searchText:files.map(name=>read(root+name)).join("\n")};
}

const lessons = ids.map(id => {
  const file = "book/" + id + ".txt";
  const table = read(file).split("\n").map(line => line.split("|"));
  if (Number(id)<=23) return apiGuide(id,table);
  assert.equal(table.length,10,file);
  table.forEach((row,i) => {
    assert.equal(row.length,6,file + " row " + i);
    for (const text of row) {
      const parts = text.split("~");
      assert.equal(parts.length, i < 5 ? 1 : i < 7 ? 2 : 3,file+" row "+i+": "+text);
      assert(parts.every(p=>p.trim()),file);
    }
  });
  if(id==="34") return {id,table,...invoiceProject()};
  const path = "examples/C" + id + ".moi";
  console.log("Checking",path);
  const output = run(path);
  return {id,table,code:source(path),output:escape(output) || "exit 0"};
});

const diagram = n => {
  if ([3,7,75,76,77].includes(n)) return ["Main.moi","moil build",n===77?"main.wasm":n===75?"app":"main.mlbc",n===77?"WebAssembly":n===75?"OS":"VM"];
  if ([4,8,69,70,71,72,73,74].includes(n)) return ["mpkg add","Registry","index",".moipkg","mpkg check"];
  if ([36,37,38,39,40,41,42].includes(n)) return ["stack · main","ref","heap · object","field"];
  if (n===20) return ["f(3)","f(2)","f(1)","f(2)","f(3)"];
  if ([22,24,49,50,51,52].includes(n)) return ["[1, 2, 3]","filter > 1","[2, 3]","× 2","[4, 6]"];
  if ([58,59].includes(n)) return ["main","A + B","join","main"];
  return [];
};
const diag = '<pre data-file="Missing.moi"><code>'+source("examples/errors/Missing.moi")+'</code></pre><samp>MOISL4012 · type does not satisfy declared contract</samp>';
const fix = '<pre data-file="Fixed.moi"><code>'+source("examples/errors/Fixed.moi")+'</code></pre>';
for (const [col, lang] of locales.entries()) {
  const u = Object.fromEntries(rows.map(r=> {
    assert(r.length===7 && r[col+1],r[0]);
    return [r[0],r[col+1]];
  }));
  const build = "build/" + lang + "/";
  const dist = "dist/" + lang + "/";
  const path = part => lang + "/" + part;
  const href = id => path("book/" + id + "/");
  const title = id => inline(lessons[Number(id)-1].table[0][col]);
  for (const part of ["","packages","roadmap","reference"]) dir(dist+part);
  dir(build);
  lines(build+"ui", rows.map(r=>r[col+1]));
  lines(build+"titles", [u.title,...ids.map(title)]);
  lines(build+"paths", [path(""), ...ids.map(href)]);
  const link = (url,label) => '<a href="'+url+'">'+label+'</a>';
  const groups = Array(81).fill("-");
  const demos = {};
  for(const {first,group,id,labels,file,code,output,args} of scenarios) {
    assert(u[group] && (first==="-" || groups[first]==="-") && !demos[id],group);
    const label = inline(labels[col]);
    if(first!=="-") groups[first] = '<summary>'+u[group]+'</summary><a class="scenario" href="'+href(id)+'#scenario">'+label+'</a>';
    demos[id] = '<h2 id="scenario">'+label+'</h2><pre data-file="'+file+'"><code>'+code+'</code></pre>'+
      '<pre data-file="Terminal"><code>'+["moil run",file,...args].join(" ")+'</code></pre><samp>'+output+'</samp>';
  }
  lines(build+"groups",groups);
  const alphabetical=ids.slice().sort((a,b)=>title(a).localeCompare(title(b),lang));
  put(build+"indexes",'<details class="chapterIndex"><summary>'+u.alphabetical+'</summary>'+
    alphabetical.map(id=>link(href(id),title(id)+" · "+id)).join("")+"</details>");
  put(build+"ownership",(lang==="pt-br" ? '<a class="catalog" href="pt-br/guide/">Aprenda Moi · 35 capítulos →</a>' : "")+'<details><summary>'+u.ownership+'</summary>'+
    ["38","39","40"].map(id=>'<a class="shortcut" href="'+href(id)+'">'+title(id)+'</a>').join("")+'</details>');
  const sections = {1:u.processes,5:u.files,10:u.network,15:"HTTP / TLS",19:u.queries,21:u.transactions,
    24:u.objects,29:u.contracts,36:u.foundation,39:u.ownership,43:u.errors,46:u.files,49:u.collections,53:u.numbers,
    55:u.formats,56:u.v2,57:u.files,60:u.tools,65:u.design,69:u.distribution,75:u.targets,77:"WebAssembly / CI"};
  lines(build+"sections",groups.map((_,i)=>sections[i] || "-"));
  const select = (id,label,items) => '<select id="'+id+'" aria-label="'+label+'">'+items.map(([key,value])=>'<option value="'+key+'">'+value+'</option>').join("")+'</select>';
  put(build+"header",`<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="mark.svg"><link rel="stylesheet" href="site.css"><link rel="stylesheet" href="reader.css?v=${revision}">
<script type="module" src="reader.mjs?v=${revision}"></script></head><body class="edition">
<header><div class="bar"><a class="brand" href="${lang}/"><img src="mark.svg" width="34" height="32" alt="">MoiDoks</a>
<nav>${link(path(""),u.book)}${link(path("reference/"),u.ref)}${link(path("packages/"),u.packages)}${link(path("roadmap/"),u.roadmap)}</nav>
<div class="lookup"><label><input type="search" id="find" aria-label="${u.search}" placeholder="${u.search}" autocomplete="off"><kbd>/</kbd></label><div id="suggest" hidden></div></div>
${select("locale",u.language,locales.map((l,i)=>[l,names[i]]))}
<button id="menu" aria-controls="topics" aria-expanded="false">${u.contents}</button></div></header>
<div class="tools"><a id="home" href="${lang}/">${u.book}</a><progress value="0" max="80"></progress><small id="progress"></small>
<button id="star" aria-label="${u.saved}" aria-pressed="false">☆</button>
<button id="smaller" aria-label="${u.font} −">A−</button><button id="larger" aria-label="${u.font} +">A+</button>
<button id="focus" aria-label="${u.focus}" title="${u.focus}" aria-pressed="false"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 6V2h4m4 0h4v4m0 4v4h-4m-4 0H2v-4"/></svg></button>
${select("theme",u.theme,[["system",u.auto],["dark",u.dark],["light",u.light]])}</div><main>`);
  put(build+"81",`<p class="lead">${u.install}</p>
<label class="packageSearch"><input type="search" id="query" maxlength="128" placeholder="${u.find}" aria-label="${u.find}"></label>
<p id="status" role="status">${u.loading}</p><div id="results"></div><button id="more" hidden>${u.more}</button><button id="retry" hidden>${u.retry}</button>
<pre data-file="Terminal"><code>mpkg search</code></pre>${link(href("74"),u.guide+" →")}`);
  put(build+"82",'<p>'+u.status+'</p>'+[[148,"10"],[149,"46"],[165,"74"],[150,"79"]].map(([issue,id])=>'<p>'+link("https://github.com/moislang/moil/issues/"+issue,"#"+issue+" · "+title(id)+" ↗")+'</p>').join(""));
  const links = lessons.filter(row=>row.api).map(({id,api})=>'<p>'+link(href(id),title(id))+' · <code>'+api.type+'</code></p>').join("");
  put(build+"83",'<h2 id="library">'+u.v5+'</h2><p>'+u.visibility+'</p><label class="packageSearch"><input type="search" id="apiSearch" placeholder="'+u.apiSearch+'" aria-label="'+u.apiSearch+'"></label><p id="apiCount" role="status"></p><div id="apiIndex"></div><h2>'+u.integration+'</h2>'+links+'<h2>'+u.ref+'</h2>'+glossary.map(t=>"<p><code>"+t[0]+"</code> · "+t[col+1]+"</p>").join("")+'<p>'+u.note+'</p>'+[["moil check · run · build","76"],["mpkg new · add · search","70"],["class · struct","25"],["interface","29"],["T · T[]","32"],["package · import","34"],["MOISL4012","44"],["moil test","60"],["--wasm","77"]].map(([term,id])=>'<p>'+link(href(id),title(id))+' <code>'+term+'</code></p>').join(""));
  const index = [];
  for (const { id,table,code,output,api,searchText } of lessons) {
    const n=Number(id), body=table.map(row=>row[col]);
    if (api) {
      dir("dist/"+href(id));
      let guide = '<p class="lead">'+inline(body[1])+'</p>'+(demos[id] || "")+renderGuide(api,u,escape,link);
      if(n===4) guide += '<p>'+link("https://github.com/moislang/packaging/blob/main/sdk.md","Moi SDK ↗")+'</p>';
      lines(build+n,[id,guide]);
      index.push([id,body[0],body.join(" ")+" "+api.signature+" "+api.fixture]);
      continue;
    }
    const fields=body.flatMap(s=>s.split("~")).map(inline);
    const minutes=Math.max(1,Math.ceil(body.join("").length/(lang==="ja"?420:950)));
    dir("dist/"+href(id));
    const flow = diagram(n);
    let extra = flow.length ? '<section class="flow"><h3>'+u.step+'</h3><div>'+flow.map(s=>'<span>'+escape(s)+'</span>').join("")+'</div></section>' : "";
    extra = (demos[id] || "") + extra;
    if ([29,44].includes(n)) extra += '<h2 id="diagnostic">'+u.diagnostic+'</h2>'+diag+'<p>'+u.diagnose+'</p>'+fix;
    if (n===77) extra += '<section id="lab"><h2>'+u.lab+'</h2><p>'+u.trace+'</p><label>'+u.limit+' <input id="limit" type="range" min="0" max="50" value="6"><output id="n">6</output></label><p id="sum" aria-live="polite"></p></section>';
    const terms = glossary.filter(t=>code.split(/[^A-Za-z0-9_]+/).includes(t[0]));
    extra += '<details class="terms"><summary>'+u.ref+' · '+(n===34?'Main.moi':'C'+id+'.moi')+'</summary>'+terms.map(t=>'<p><code>'+t[0]+'</code> '+t[col+1]+'</p>').join("")+'</details>';
    if (n===78 || n===80) {
      const func = n===78 ? "position" : "progress";
      const params = n===78 ? "3, 4" : "2, 3";
      if (n===80) extra += '<pre data-file="Progress.moi"><code>'+escape(cli)+'</code></pre><pre data-file="Terminal"><code>moil run Progress.moi done done todo</code></pre><samp>66%</samp>';
      extra += '<pre data-file="Terminal"><code>moil build C'+id+'.moi --wasm -o '+func+'.wasm</code></pre>'+
        '<pre data-file="JavaScript"><code>'+escape('const response = await fetch("./'+func+'.wasm")\\nconst { instance } = await WebAssembly.instantiate(\\n    await response.arrayBuffer()\\n)\\nconsole.log(instance.exports.'+func+'('+params+'))').replaceAll('\\n','&#10;')+'</code></pre>'+
        '<section id="project"><h2>'+u.lab+'</h2><label>'+func+'<input id="value" type="range" min="0" max="10" value="2"></label><label>'+u.limit+'<input id="bound" type="range" min="0" max="10" value="3"></label><output id="result"></output></section>';
    }
    if (n===74) extra += '<p>'+link("https://github.com/moislang/registry/blob/main/PUBLISHING.md",u.guide+" ↗")+'</p>';
    lines(build+n,[id,minutes,...fields,code,output,extra || " "]);
    index.push([id,body[0],body.join(" ")+" "+(searchText ?? read("examples/C"+id+".moi"))]);
  }
  for(const {id,group,labels,file} of scenarios) index[Number(id)-1][2] += " "+u[group]+" "+labels[col]+" "+read("examples/"+file);
  const examples = {};
  for(const {id,file,labels} of scenarios) {
    const imports=read("examples/"+file).matchAll(/^import (moilang\.library\..+)$/gm);
    for(const [,name] of imports) if(!name.endsWith(".Console")) examples[name]=[id,labels[col]];
  }
  put(dist+"reader-data.js","export default "+JSON.stringify({u,index,examples})+";\n");
  execFileSync("moil",["build/book.mlbc","run"],{env:{...process.env,EDITION:lang},stdio:"inherit"});
  console.log(lang, "80 chapters rendered");
}

redirects(locales,ids);
