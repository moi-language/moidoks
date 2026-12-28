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
const run = (file, args = [], cwd = ".") => execFileSync("moil", ["run",file,...args], {cwd,encoding:"utf8",timeout:60000}).replaceAll("\r","").trim();
const negative = spawnSync("moil", ["check","examples/errors/Missing.moi"],{encoding:"utf8"});
assert.equal(negative.status !== 0 && /MOISL4012/.test(negative.stdout + negative.stderr), true);
assert.equal(run("examples/errors/Fixed.moi"),"64");
const glossary = read("translations/terms.txt").split("\n").map(line=>line.split("|"));
for (const term of glossary) assert(term.length===7 && term.every(t=>t.trim()),term[0]);
const cli = read("projects/Progress.moi").replace("// @progress",read("examples/C80.moi").split("func main")[0].split("package lesson")[1].trim());
put("build/Progress.moi",cli);
assert.equal(run("build/Progress.moi",["done","done","todo"]),"66%");

writeIndex();
const expected = {
  Endpoint:"443", Transport:"2 rejected", Backlog:"5", Report:"sales.csv", Cookies:"lang=pt\ntheme=dark", Columns:"Ana\nLisboa", Shipping:"1350",
  Export:"name,city", Snapshot:"18\n25", Prices:"2", Batches:"batches = 3\n#0: A B C\n#1: D E F\n#2: G H I J", Invoice:"due: 1000\ndue: 0\n[21] discount outside invoice total"
};
const scenarios = read("translations/scenarios.txt").split("\n").map(line=>{
  const [key,...labels] = line.split("|");
  const [first,group,id,name] = key.split(" ");
  const file = name+".moi";
  const args = name==="Report" ? ["--report","sales.csv"] : name==="Batches" ? [..."ABCDEFGHIJ"] : [];
  assert(labels.length===6 && labels.every(Boolean) && ids.includes(id),key);
  const output = run("examples/"+file,args);
  assert.equal(output,expected[name],file);
  return {first,group,id,labels,file,code:read("examples/"+file),output:escape(output),args};
});
function invoiceProjectCode(annotate) {
  const root="examples/C34/";
  const files=["moislang.properties","pricing/Invoice.moi","Main.moi"];
  const tree="C34/\n├── moislang.properties\n├── Main.moi\n└── pricing/\n    └── Invoice.moi";
  const block=(name,text)=>'<pre data-file="'+name+'"><code>'+escape(text)+'</code></pre>';
  return block("C34/",tree)+files.map(name=>block(name,annotate(read(root+name)))).join("");
}
function invoiceProject() {
  const root="examples/C34/";
  const args={cwd:root,encoding:"utf8",timeout:60000};
  execFileSync("moil",["check","Main.moi"],args);
  const output=execFileSync("moil",["run","Main.moi"],args).trim();
  assert.equal(output,"750");
  const code=invoiceProjectCode(text=>text);
  return {code,output,searchText:code};
}

const runs=JSON.parse(read("examples/runs.json"));
runs["57"].lines=[String(read("examples/C57.moi").split("\n").length)];
function runLesson(id) {
  const file="C"+id+".moi";
  const {args=[],unordered,linuxX64}=runs[id];
  const target = process.platform==="linux" && process.arch==="x64" && linuxX64 ? linuxX64 : runs[id];
  const {lines,status=0}=target;
  const result=spawnSync("moil",["run",file,...args],{cwd:"examples",encoding:"utf8",timeout:60000});
  if(result.error) throw result.error;
  assert.equal(result.status,status,file+" "+result.stdout+result.stderr);
  assert.equal(result.stderr,"",file);
  const output=result.stdout.replaceAll("\r","").trim();
  if(unordered) assert.deepEqual(output.split("\n").sort(),lines.toSorted(),file);
  else assert.equal(output,lines.join("\n"),file);
  return {args,output,platforms:linuxX64 ? runs[id] : null};
}

const terminalChecks=JSON.parse(read("examples/terminal/checks.json"));
const lessons = ids.map(id => {
  const file = "book/" + id + ".txt";
  const table = read(file).split("\n").map(line => line.split("|"));
  if (Number(id)<=23) return apiGuide(id,table,runLesson(id));
  if (terminalChecks[id]) {
    assert.equal(table.length,2,file);
    assert(table.every(row=>row.length===6 && row.every(Boolean)),file);
    const n=Number(id);
    const packages=n>=70 && n<=74;
    const stages=packages ? read("examples/terminal/packages.sh").split(/^# 7[0-4]$/m) : [];
    const commands=packages ? stages.slice(0,n-68).map(s=>s.trim()) :
      read("examples/terminal/"+id+".sh").split("\n\n");
    assert.equal(commands.length,packages?n-68:3,id);
    const area=[64,75,76].includes(n);
    if(id==="75") runLesson("75");
    return {id,table,terminal:{commands,packages,area}};
  }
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
  const {args,output}=runLesson(id);
  return {id,table,code:read(path),args,output:escape(output) || "exit 0"};
});

const diagram = n => {
  if (n===77) return ["C77.moi","moil build C77.moi --wasm -o sum.wasm","sum.wasm","WebAssembly"];
  if (n===52) return ["[-2, 3, 3, 5]","filter → [3, 3, 5]","distinct → [3, 5]","limit(2)","[6, 10]","sum → 16"];
  return [];
};
const diag = '<pre data-file="Missing.moi"><code>'+source("examples/errors/Missing.moi")+'</code></pre><samp>MOISL4012 · type does not satisfy declared contract</samp>';
const fix = '<pre data-file="Fixed.moi"><code>'+source("examples/errors/Fixed.moi")+'</code></pre>';
// Localize whole comment lines only. Never rewrite identifiers or strings.
const projects=read("translations/projects.txt").split("\n").map(row=>row.split("|"));
for(const project of projects) assert(project.length===7 && project.every(Boolean),project[0]);
const variations=JSON.parse(read("examples/variations.json"));
const comments=new Map();
for(const line of read("translations/comments.txt").split("\n")) {
  const row=line.split("|");
  assert(row.length===locales.length && row.every(Boolean),line);
  assert(!comments.has(row[1]),row[1]);
  comments.set(row[1],row);
}
for (const [col, lang] of locales.entries()) {
  const annotate=code=>code.replace(/^( *\/\/ )([^\n]+)/gm,(_,prefix,text)=>{
    assert(comments.has(text),"Missing translation for "+text);
    return prefix+comments.get(text)[col];
  });
  const annotated=code=>escape(annotate(code));
  const u = Object.fromEntries(rows.map(r=> {
    assert(r.length===7 && r[col+1],r[0]);
    return [r[0],r[col+1]];
  }));
  function practice(id) {
    const project=projects.findLast(([start])=>start<=id)[col+1];
    const variant=variations[id];
    let exercise="";
    if(variant) {
      const {before,after,output,status}=variant;
      const file=id==="34"?"Main.moi":"C"+id+".moi";
      const cli=runs[id]?.args?.join(" ")===before;
      const command=cli ? "moil run "+file+" "+after : "moil run "+file;
      exercise='<h2 id="experiment">'+u.experiment+'</h2><p>'+(cli?u.changeArgs:u.changeCode)+'</p>';
      if(!cli) exercise+='<p><code>'+escape(before)+'</code> →</p><pre data-file="'+file+'"><code>'+escape(after)+'</code></pre>';
      const linux=variant.linuxX64;
      const observed=linux ? "macOS arm64\n"+output+"\nexit "+status+"\n\nLinux x86-64\n"+linux.output+"\nexit "+linux.status :
        output+(output?"\n":"")+"exit "+status;
      exercise+='<pre data-file="Terminal"><code>'+escape(command)+'</code></pre>'+
        '<details><summary>'+u.observed+'</summary><samp>'+escape(observed)+'</samp></details>';
    }
    return exercise+'<h2 id="project-task">'+u.create+'</h2><p>'+inline(project)+'</p>';
  }
  const predict='<p class="predict">'+u.predict+'</p>';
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
    demos[id] = '<h2 id="scenario">'+label+'</h2><pre data-file="'+file+'"><code>'+annotated(code)+'</code></pre>'+
      '<pre data-file="Terminal"><code>'+["moil run",file,...args].join(" ")+'</code></pre><samp>'+output+'</samp>';
  }
  groups[69]='<summary>'+u.v7+'</summary><a class="scenario" href="'+href("71")+'#scenario">'+title("71")+'</a>';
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
<h2>${u.steps}</h2><ol class=steps><li>${u.find}<pre data-file="Terminal"><code>mpkg search</code></pre></li><li>${link(href("70"),title("70"))}</li><li>${link(href("71"),title("71"))}</li></ol>`);
  put(build+"82",'<p>'+u.status+'</p>'+[[148,"10"],[149,"46"],[165,"74"],[150,"79"]].map(([issue,id])=>'<p>'+link("https://github.com/moi-language/moil/issues/"+issue,"#"+issue+" · "+title(id)+" ↗")+'</p>').join(""));
  const links = lessons.filter(row=>row.api).map(({id,api})=>'<p>'+link(href(id),title(id))+' · <code>'+api.type+'</code></p>').join("");
  const referenceDemo=lessons.find(row=>row.id==="20");
  put(build+"83",'<h2 id="library">'+u.v5+'</h2><p>'+u.visibility+'</p><p>'+u.tryApi+'</p><label class="packageSearch"><input type="search" id="apiSearch" placeholder="'+u.apiSearch+'" aria-label="'+u.apiSearch+'"></label><p id="apiCount" role="status"></p><div id="apiIndex"></div><h2>'+u.integration+'</h2>'+links+'<h2>'+title(referenceDemo.id)+'</h2>'+renderGuide(referenceDemo.api,u,escape,link,annotate)+'<h2>'+u.ref+'</h2>'+glossary.map(t=>"<p><code>"+t[0]+"</code> · "+t[col+1]+"</p>").join("")+'<p>'+u.note+'</p>'+[["moil check · run · build","76"],["mpkg new · add · search","70"],["class · struct","25"],["interface","29"],["T · T[]","32"],["package · import","34"],["MOISL4012","44"],["moil test","60"],["--wasm","77"]].map(([term,id])=>'<p>'+link(href(id),title(id))+' <code>'+term+'</code></p>').join(""));
  const index = [];
  for (const { id,table,code,output,api,terminal,args,searchText } of lessons) {
    const n=Number(id), body=table.map(row=>row[col]);
    if(terminal) {
      dir("dist/"+href(id));
      const {commands,packages,area}=terminal;
      const block=(name,text)=>'<pre data-file="'+name+'"><code>'+escape(text)+'</code></pre>';
      let guide='<p class="lead">'+inline(body[1])+'</p><h2 id="example">'+u.steps+'</h2>';
      if(n===79) guide+='<p>'+link("https://github.com/moi-language/moidoks/actions/runs/52095519071","Moi contributions ↗")+'</p>';
      if(area) guide+='<p>'+u.saveExample+' <code>C75.moi</code></p>'+block("C75.moi",annotate(read("examples/C75.moi")));
      if(packages || n===79) guide+='<p>'+u.packageSteps+'</p>';
      guide+='<ol class=steps>'+commands.map((command,i)=>
        '<li>'+(packages?(i===0?"mpkg · 3d96b0e":title(String(69+i))):u.step+' '+(i+1))+block("Terminal",command)+'</li>').join("")+'</ol>';
      guide+='<h2 id="exercises">'+u.exercises+'</h2>'+terminalChecks[id].map(([probe,result])=>
        '<section class=challenge><p><code>'+escape(probe)+'</code> → ?</p><details><summary>'+u.answer+'</summary><samp>'+escape(result)+'</samp></details></section>').join("");
      if(n===71) guide='<div id="scenario">'+guide+'</div>';
      lines(build+n,[id,predict+guide+practice(id)]);
      index.push([id,body[0],body.join(" ")+" "+commands.join(" ").replaceAll("\n"," ")]);
      continue;
    }
    if (api) {
      dir("dist/"+href(id));
      let guide = '<p class="lead">'+inline(body[1])+'</p>'+renderGuide(api,u,escape,link,annotate)+(demos[id] || "");
      if(n===4) guide += '<p>'+link("https://github.com/moi-language/packaging/blob/main/sdk.md","Moi SDK ↗")+'</p>';
      lines(build+n,[id,predict+guide+practice(id)]);
      index.push([id,body[0],body.join(" ")+" "+api.signature+" "+api.code]);
      continue;
    }
    const fields=body.flatMap(s=>s.split("~")).map(inline);
    const minutes=Math.max(1,Math.ceil(body.join("").length/(lang==="ja"?420:950)));
    dir("dist/"+href(id));
    const flow = diagram(n);
    let extra = flow.length ? '<section class="flow"><h3>'+u.step+'</h3><div>'+flow.map(s=>'<span>'+escape(s)+'</span>').join("")+'</div></section>' : "";
    extra = (demos[id] || "") + extra;
    if(n===58) {
      for(const [args,expected] of [[["A","B"],"batches = 2\n#0: A\n#1: B"],[[],"batches = 0"]]) {
        const output=run("examples/Batches.moi",args);
        assert.equal(output,expected);
        extra+='<pre data-file="Terminal"><code>'+["moil run Batches.moi",...args].join(" ")+'</code></pre><samp>'+escape(output)+'</samp>';
      }
    }
    if ([29,44].includes(n)) extra += '<h2 id="diagnostic">'+u.diagnostic+'</h2>'+diag+'<p>'+u.diagnose+'</p>'+fix;
    if (n===77) extra += '<pre data-file="Terminal"><code>moil build C77.moi --wasm -o sum.wasm</code></pre><section id="lab"><h2>'+u.lab+'</h2><p>'+u.trace+'</p><label>'+u.limit+' <input id="limit" type="range" min="0" max="50" value="6"><output id="n">6</output></label><p id="sum" aria-live="polite"></p></section>';
    const terms = glossary.filter(t=>code.split(/[^A-Za-z0-9_]+/).includes(t[0]));
    extra += '<details class="terms"><summary>'+u.ref+' · '+(n===34?'Main.moi':'C'+id+'.moi')+'</summary>'+terms.map(t=>'<p><code>'+t[0]+'</code> '+t[col+1]+'</p>').join("")+'</details>';
    if (n===78 || n===80) {
      const func = n===78 ? "position" : "progress";
      const params = n===78 ? "3, 4" : "2, 3";
      if (n===80) extra += '<pre data-file="Progress.moi"><code>'+annotated(cli)+'</code></pre><pre data-file="Terminal"><code>moil run Progress.moi done done todo</code></pre><samp>66%</samp>';
      extra += '<pre data-file="Terminal"><code>moil build C'+id+'.moi --wasm -o '+func+'.wasm</code></pre>'+
        '<pre data-file="JavaScript"><code>'+escape('const response = await fetch("./'+func+'.wasm")\\nconst { instance } = await WebAssembly.instantiate(\\n    await response.arrayBuffer()\\n)\\nconsole.log(instance.exports.'+func+'('+params+'))').replaceAll('\\n','&#10;')+'</code></pre>'+
        '<section id="project"><h2>'+u.lab+'</h2><label>'+func+'<input id="value" type="range" min="0" max="10" value="2"></label><label>'+u.limit+'<input id="bound" type="range" min="0" max="10" value="3"></label><output id="result"></output></section>';
    }
    lines(build+n,[id,minutes,...fields,n===34?invoiceProjectCode(annotate):annotated(code),output,extra || " ",args?.length?" "+args.join(" "):"-",predict,practice(id)]);
    index.push([id,body[0],body.join(" ")+" "+(searchText ?? read("examples/C"+id+".moi"))]);
  }
  for(const {id,group,labels,file} of scenarios) index[Number(id)-1][2] += " "+u[group]+" "+labels[col]+" "+read("examples/"+file);
  const examples = {};
  for(const {id,code} of lessons) if(code) {
    for(const [,name] of code.matchAll(/import (moilang\.library\.[A-Za-z0-9_.]+)/g)) {
      if(!name.endsWith(".Console")) examples[name] ??= [id,title(id),"example"];
    }
  }
  for(const {id,api} of lessons) if(api) {
    const name="moilang.library."+api.path.slice(0,-4).replaceAll("/",".");
    examples[name]=[id,title(id),"source"];
  }
  for(const {id,file,labels} of scenarios) {
    const imports=read("examples/"+file).matchAll(/^import (moilang\.library\..+)$/gm);
    for(const [,name] of imports) if(!name.endsWith(".Console")) examples[name]=[id,labels[col]];
  }
  put(dist+"reader-data.js","export default "+JSON.stringify({u,index,examples})+";\n");
  execFileSync("moil",["build/book.mlbc","run"],{env:{...process.env,EDITION:lang},stdio:"inherit"});
  console.log(lang, "80 chapters rendered");
}

redirects(locales,ids);
