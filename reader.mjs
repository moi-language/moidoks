import { data, lang, moduleFor, element } from "./browser.mjs";
const {u,index} = data;
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const route = location.pathname.replace(/index\.html$/, "");
const current = route.match(/\/livro\/(\d+)\//)?.[1];
const path = id => lang+"/livro/"+id+"/";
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
const topics=all("#topics details a");
for (const a of [...topics,...all("nav a")]) {
  if (a.pathname !== route) continue;
  a.setAttribute("aria-current","page");
  if (a.closest("details")) a.closest("details").open=true;
}
if (!current) $("#topics details").open=true;
const star=$("#star"), read=$("#read");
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
  if(fold(u.packages+" mpkg registry").includes(term)) results.append(anchor(lang+"/pacotes/",u.packages));
  const matches=search.filter(([id,,t,b])=>id===term || b.includes(term));
  matches.sort((a,b)=>Number(b[2].includes(term))-Number(a[2].includes(term)));
  for(const [id,title] of matches) results.append(anchor(path(id),id+" · "+title));
  if(!results.children.length) results.textContent=u.no;
};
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
  const wasm=await moduleFor(current==="17" ? "count.wasm" : "sum.wasm");
  const sum = wasm.countTo || wasm.evenSum;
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

if(current) {
  const pre=$("article pre");
  const code=pre.querySelector("code").textContent.split("\n");
  const steps=[];
  for(const [number,line] of code.entries()){
    const names=line.replace(/"[^"]*"/g,"").split(/[^a-zA-Z0-9_]+/);
    const keys=[...new Set(names.filter(name=>Object.hasOwn(data.terms,name)))];
    if(keys.length) steps.push({number,line,keys});
  }
  const walk=element("details","");
  walk.className="walk";
  const panel=element("div","");
  panel.setAttribute("aria-live","polite");
  walk.append(element("summary",u.walk),panel);
  stepper(walk,()=>steps.length-1,i=>{
    const {number,line,keys}=steps[i];
    panel.replaceChildren(element("h3",u.line+" "+(number+1)),element("samp",line.trim()));
    for(const key of keys) {
      const p=element("p","");
      p.append(element("code",key)," ",data.terms[key]);
      panel.append(p);
    }
  });
  pre.before(element("p",u.goal));
  pre.after(walk);
}
