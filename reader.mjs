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
const topics=all("#topics details a:not(.scenario)");
for (const a of [...topics,...all("nav a")]) {
  if (a.pathname !== route) continue;
  a.setAttribute("aria-current","page");
  if (a.closest("details")) a.closest("details").open=true;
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
    if(example) item.append(anchor(path(example[0])+"#scenario",example[1]+" →"));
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
  const toolbar=element("div","");
  toolbar.className="packageTools";
  toolbar.append(element("code","moilang.library"));
  container.before(toolbar);
  const folders=new Map();
  function folder(parent,key,name) {
    if(!folders.has(key)) {
      const item=element("details","");
      item.className="packageFolder";
      item.open=true;
      const summary=element("summary",name);
      summary.title="moilang.library."+key;
      const badge=element("small","");
      summary.append(badge);
      item.append(summary);
      parent.append(item);
      folders.set(key,{item,badge,count:0});
    }
    return folders.get(key);
  }
  const entries=types.map(type=>{
    const {module,header,doc,members}=type;
    const parts=module.slice("moilang.library.".length).split(".");
    const name=parts.pop();
    let parent=container;
    const ancestors=parts.map((part,i)=>{
      const group=folder(parent,parts.slice(0,i+1).join("."),part);
      parent=group.item;
      return group;
    });
    const item=element("details","");
    item.className="apiType";
    const summary=element("summary",name);
    summary.title=module;
    summary.append(element("small",header.replace(/^public /,"").split(" ")[0]));
    item.append(summary);
    item.addEventListener("toggle",()=>{
      if(item.open && item.childElementCount===1) renderType(item,type);
    });
    parent.append(item);
    const keys=fold([module,header,doc,...members.flatMap(m=>[m.signature,m.doc,m.note])].join(" "));
    return {item,keys,ancestors};
  });
  for(const [label,open] of [[u.expandPackages,true],[u.collapsePackages,false]]) {
    const button=element("button",label);
    button.type="button";
    button.onclick=()=>{
      for(const {item} of folders.values()) if(!item.hidden) item.open=open;
    };
    toolbar.append(button);
  }
  let filtering=false;
  input.oninput=()=>{
    const query=fold(input.value.trim());
    let count=0;
    for(const group of folders.values()) {
      group.count=0;
      if(query && !filtering) group.wasOpen=group.item.open;
    }
    for(const {item,keys,ancestors} of entries) {
      item.hidden=!keys.includes(query);
      if(item.hidden) continue;
      count++;
      for(const group of ancestors) group.count++;
    }
    for(const group of folders.values()) {
      group.badge.textContent=group.count;
      group.item.hidden=!group.count;
      if(query) group.item.open=!!group.count;
      else if(filtering) group.item.open=group.wasOpen;
    }
    filtering=!!query;
    $("#apiCount").textContent=count ? u.v5+" · "+count+" / "+entries.length : u.no;
  };
  input.oninput();
}
