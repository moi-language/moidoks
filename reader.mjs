// Keep dependent modules on the same cache key as the page entry point.
const version = new URL(import.meta.url).search;
const { data, lang, moduleFor, element, formatCode, highlight } = await import("./browser.mjs"+version);
const {u,index} = data;
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const route = location.pathname.replace(/index\.html$/, "");
const current = route.match(/\/book\/(\d+)\//)?.[1];
const path = id => lang+"/book/"+id+"/";
const save = (key,value) => { try { localStorage.setItem("moidoks."+key, JSON.stringify(value)); } catch {} };
function get(key, initial) {
  try { return JSON.parse(localStorage.getItem("moidoks."+key)) ?? initial; } catch { return initial; }
}
function anchor(href, label) {
  const a = element("a",label);
  a.href=href;
  return a;
}
const locale = $("#locale");
locale.value = lang;
locale.onchange = () => {
  try { localStorage.setItem("moidoks.locale", locale.value); } catch {}
  const dest = new URL(location.href);
  dest.pathname = dest.pathname.replace("/"+lang+"/", "/"+locale.value+"/");
  location.assign(dest);
};
const theme = $("#theme");
theme.value = get("theme","system");
const media = matchMedia("(prefers-color-scheme: light)");
function applyTheme() {
  const light = theme.value === "light" || (theme.value==="system" && media.matches);
  document.body.classList.toggle("light", light);
}
media.onchange = applyTheme;
theme.onchange = () => { save("theme",theme.value); applyTheme(); };
applyTheme();
let scale = get("size",17);
function size(delta) {
  scale = Math.min(23,Math.max(15,scale+delta));
  document.documentElement.style.setProperty("--size",scale+"px");
  save("size",scale);
}
size(0);
$("#smaller").onclick=()=>size(-1);
$("#larger").onclick=()=>size(1);
$("#menu").onclick=()=>{
  $("#menu").setAttribute("aria-expanded",String($("#topics").classList.toggle("open")));
};
$("#focus").onclick=()=>{
  $("#focus").setAttribute("aria-pressed",String(document.body.classList.toggle("focus")));
};
const topics=all("#topics details a:not(.scenario,.catalog,.shortcut)");
for (const a of [...topics,...all("nav a")]) {
  if (a.pathname !== route) continue;
  a.setAttribute("aria-current","page");
  for(let group=a.closest("details");group;group=group.parentElement.closest("details")) group.open=true;
}
if (!current) $("#topics details").open=true;
const star=$("#star"), read=$("#read");
// Chapters 1–23 were replaced. Keep existing progress for retained chapters.
if (!get("developerEdition",false)) {
  const previous = {completed:get("completed",[]),marked:get("marked",[]),last:get("last",null)};
  save("previousEdition",previous);
  for (const key of ["completed","marked"]) save(key,previous[key].filter(id=>Number(id)>23));
  if (Number(get("last",0))<=23) save("last",null);
  save("developerEdition",true);
}
const marked=new Set(get("marked",[])), completed=new Set(get("completed",[]));
function update() {
  const saved=$("#bookmarks");
  saved.replaceChildren(element("h2",u.saved));
  for (const a of topics) {
    const id = a.pathname.split("/").at(-2);
    a.classList.toggle("done",completed.has(id));
    if(marked.has(id)) saved.append(a.cloneNode(true));
  }
  saved.hidden=!marked.size;
  star.hidden=!current;
  star.textContent=marked.has(current)?"★":"☆";
  star.setAttribute("aria-pressed",String(marked.has(current)));
  read?.setAttribute("aria-pressed",String(completed.has(current)));
  $("progress").value=completed.size;
  $("progress").setAttribute("aria-label",u.read);
  $("#progress").textContent=completed.size+"/80";
}
function toggle(set,key) {
  if(set.has(current)) set.delete(current); else set.add(current);
  save(key,[...set]);
  update();
}
star.onclick=()=>toggle(marked,"marked");
if(read) read.onclick=()=>toggle(completed,"completed");
update();
if (current) {
  save("last",current);
  const side=$("#topics");
  const a=side.querySelector("[aria-current]");
  if (a) side.scrollTop=Math.max(0,a.offsetTop-120);
} else if ($(".hero")) {
  const last=get("last",null);
  if(index.some(row=>row[0]===last)) {
    const start=$(".primary");
    start.href=path(last);
    start.textContent=u.resume+" · "+last+" →";
  }
}
const headings=all("article h2[id]");
if(headings.length) {
  $("#outline").append(element("h2",u.onPage));
  for (const h of headings) $("#outline").append(anchor(route+"#"+h.id,h.textContent));
}
{
  for (const a of all("nav a")) { const copy=a.cloneNode(true); copy.className="smallNav"; $("#topics").append(copy); }
}
const find=$("#find"), results=$("#suggest");
const fold=s=>s.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const search=index.map(([id,title,body])=>[id,title,fold(title),fold(body)]);
find.oninput=find.onfocus=()=>{
  results.replaceChildren();
  const term=fold(find.value.trim());
  results.hidden=!term;
  if(!term) return;
  if(fold(u.packages+" mpkg registry").includes(term)) results.append(anchor(lang+"/packages/",u.packages));
  const matches=search.filter(([id,,t,b])=>id===term || b.includes(term));
  matches.sort((a,b)=>Number(b[2].includes(term))-Number(a[2].includes(term)));
  for(const [id,title] of matches) results.append(anchor(path(id),id+" · "+title));
  if(!results.children.length) results.textContent=u.no;
};
// Input can arrive while the edition data is loading.
if(find.value) find.oninput();
find.onkeydown=e=>{
  if(e.key==="Enter"&&!results.hidden) results.querySelector("a")?.click();
};
document.addEventListener("keydown", e=>{
  if(e.key==="Escape") {results.hidden=true;find.blur();if(document.body.classList.contains("focus")) $("#focus").click();}
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest("select,input,button,summary,a")) return;
  if(e.key==="/"){e.preventDefault();find.focus();}
  if(current&&e.key==="ArrowLeft") $(".pager a:first-child").click();
  if(current&&e.key==="ArrowRight") $(".pager a:last-child").click();
});
document.addEventListener("click", e=>{if(!e.target.closest(".lookup")) results.hidden=true;});
$(".lookup").onfocusout=e=>{if(!$(".lookup").contains(e.relatedTarget)) results.hidden=true;};

function stepper(panel,limit,draw) {
  let i=0;
  const back=element("button","← "+u.prev), forward=element("button",u.next+" →"), reset=element("button",u.reset);
  const refresh=()=>{back.disabled=i===0;forward.disabled=i===limit();draw(i);};
  back.onclick=()=>{i--;refresh();};
  forward.onclick=()=>{i++;refresh();};
  reset.onclick=()=>{i=0;refresh();};
  panel.append(back,forward,reset);
  refresh();
  return reset.onclick;
}
for(const flow of all(".flow")) {
  const nodes=[...flow.querySelectorAll("span")];
  stepper(flow,()=>nodes.length-1,i=>{
    nodes.forEach((node,j)=>node.classList.toggle("here",i===j));
    flow.querySelector("h3").textContent=u.step+" "+(i+1)+" / "+nodes.length;
  });
}
if($("#lab")) {
  const wasm=await moduleFor("sum.wasm");
  const sum = wasm.evenSum;
  const limit=$("#limit");
  const reset=stepper($("#lab"),()=>Number(limit.value), i=>{
    $("#n").textContent=limit.value;
    $("#sum").textContent=u.step+" "+i+" · "+u.total+" = "+sum(i)+" / "+sum(Number(limit.value));
  });
  limit.oninput=reset;
}

if ($("#project")) {
  const func=current==="78" ? "position" : "progress";
  const wasm=await moduleFor(func+".wasm");
  const value=$("#value"), bound=$("#bound");
  value.oninput=bound.oninput=()=>{
    const result=wasm[func](Number(value.value), Number(bound.value));
    $("#result").textContent=func+"("+value.value+", "+bound.value+") → "+(result<0?"⚠ −1":result+"%");
  };
  value.oninput();
}

if ($("#apiSearch")) {
  const {default:types}=await import("./library.js"+version);
  const input=$("#apiSearch"), container=$("#apiIndex");
  function renderType(item,{module,header,doc,members,source}) {
    const code=element("pre","");
    code.dataset.file="API";
    code.append(element("code","import "+module+"\n\n"+[header,...members.map(m=>m.signature)].join("\n")));
    formatCode(code);
    const intro=element("div","");
    intro.className="typeIntro";
    intro.append(element("strong",header),description(doc));
    item.append(intro,code,anchor(source,"GitHub ↗"));
    const example=data.examples[module];
    if(example) item.append(anchor(path(example[0])+"#"+(example[2] || "scenario"),example[1]+" →"));
    for(const {signature,doc,note,number} of members) {
      const method=signature.match(/\b(?:method (\w+)|constructor)(?:<[^()]*>)?\((.*)\)(?:: (.+))?$/);
      if(!method && !doc) continue;
      const row=element("div","");
      row.className="member";
      const name=method ? method[1] || "constructor" : signature;
      const link=anchor(source.replace(/#L\d+$/,"#L"+number),name+" ↗");
      row.append(link);
      if(doc || note) row.append(description([doc,note].filter(Boolean).join(" ")));
      if(method) {
        const list=element("dl","");
        for(const [label,value] of [[u.parameters,method[2]],[u.returns,method[3]]]) {
          if(!value) continue;
          const text=element("code",value), cell=element("dd","");
          highlight(text);
          cell.append(text);
          list.append(element("dt",label),cell);
        }
        if(list.childElementCount) row.append(list);
      }
      item.append(row);
    }
  }
  function description(doc) {
    const text=element("div","");
    for(const part of doc.split(/\n(?=@)/)) {
      const match=part.match(/^@(example|param|return) (.*)/s);
      if(!match) { text.append(element("p",part)); continue; }
      const [,tag,value]=match;
      if(tag==="example") {
        const code=element("code",value);
        highlight(code);
        text.append(code);
      } else {
        const line=element("p","");
        line.append(element("strong",tag==="param" ? u.parameters : u.returns)," · "+value);
        text.append(line);
      }
    }
    text.lang="en";
    text.className="apiDoc";
    return text;
  }
  const categories={
    foundation:["core"], collections:["collections","algorithms"],
    formats:["archive","binary","data","encoding","hash","serialization","text"],
    numbers:["math","time"], processes:["cli","configuration","runtime"],
    files:["io"], v2:["net"], databases:["database"], v4:["memory"],
    parallel:["concurrency","flow"], meta:["meta","reflection"],
    tools:["automation","testing","logging"], systems:["embedded"]
  };
  const categoryFor=new Map(Object.entries(categories).flatMap(([key,roots])=>roots.map(root=>[root,key])));
  const entries=types.map(type=>{
    const {module,header,doc,members}=type;
    const name=module.split(".").at(-1);
    const category=module.startsWith("moilang.library.runtime.files.")
      ? "files" : categoryFor.get(module.split(".")[2]) || "foundation";
    const keys=fold([module,header,doc,u[category],...members.flatMap(m=>[m.signature,m.doc,m.note])].join(" "));
    return {type,name,category,keys};
  }).sort((a,b)=>a.name.localeCompare(b.name,lang));
  const select=element("select","");
  select.id="apiCategory";
  select.add(new Option(u.allCategories,""));
  for(const key of [...new Set(entries.map(e=>e.category))].sort((a,b)=>u[a].localeCompare(u[b],lang))) {
    select.add(new Option(u[key],key));
  }
  const filter=element("label",u.category+" ");
  filter.className="apiFilter";
  filter.append(select);
  $("#apiCount").before(filter);
  const pageSize=15;
  let page=1;
  function pager() {
    const bar=element("div","");
    bar.className="apiPager";
    const prev=element("button","← "+u.prev), next=element("button",u.next+" →");
    const label=element("span","");
    bar.append(prev,label,next);
    function move(delta) {
      page+=delta;
      show();
      top.focus(delta);
    }
    prev.onclick=()=>move(-1);
    next.onclick=()=>move(1);
    function focus(delta) {
      const target=delta>0 ? next : prev;
      (target.disabled ? (delta>0 ? prev : next) : target).focus({preventScroll:true});
      bar.scrollIntoView({block:"center"});
    }
    return {bar,focus,update(pages){
      bar.hidden=pages<=1;
      label.textContent=u.page+" "+page+" / "+pages;
      prev.disabled=page<=1;
      next.disabled=page>=pages;
    }};
  }
  const top=pager(), bottom=pager();
  container.before(top.bar);
  container.after(bottom.bar);
  function show() {
    const query=fold(input.value.trim());
    const matches=entries.filter(e=>(!select.value || select.value===e.category) && e.keys.includes(query));
    if(query) {
      const rank=e=>fold(e.name)===query ? 0 : fold(e.name).startsWith(query) ? 1 : fold(e.name).includes(query) ? 2 : 3;
      matches.sort((a,b)=>rank(a)-rank(b));
    }
    const start=(page-1)*pageSize, pages=Math.ceil(matches.length/pageSize);
    top.update(pages);
    bottom.update(pages);
    $("#apiCount").textContent=matches.length ?
      u.v5+" · "+(start+1)+"–"+Math.min(start+pageSize,matches.length)+" / "+matches.length : u.no;
    container.replaceChildren();
    for(const {type,name,category} of matches.slice(start,start+pageSize)) {
      const item=element("details","");
      item.className="apiType";
      const summary=element("summary",name);
      summary.title=type.module;
      summary.append(element("small",u[category]+" · "+type.header.replace(/^public /,"").split(" ")[0]));
      item.append(summary);
      item.addEventListener("toggle",()=>{
        if(item.open && item.childElementCount===1) renderType(item,type);
      });
      container.append(item);
    }
  }
  input.oninput=select.onchange=()=>{page=1;show();};
  show();
}
