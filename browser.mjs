const edition = document.body.classList.contains("edition");
const lang = document.documentElement.lang.toLowerCase();
const data = edition ? (await import("./"+lang+"/reader-data.js")).default : null;
const u = data?.u;
import { parse, lookup } from "./search.mjs";
const $ = selector => document.querySelector(selector);
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
if (!edition) {
const topics = [...document.querySelectorAll("#topics a")];
const path = location.pathname.replace(/index\.html$/, "");
for (const a of topics) {
  if (a.pathname === path) a.setAttribute("aria-current", "page");
}
const nav = [...document.querySelectorAll("nav a")];
(nav.find(a => a.pathname === path) || nav[0]).classList.add("active");
$("#menu").onclick = () => {
  $("#menu").setAttribute("aria-expanded", String($("#topics").classList.toggle("open")));
};

const find = $("#find"), suggest = $("#suggest");
const fold = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function complete() {
  const query = fold(find.value.trim());
  suggest.replaceChildren();
  for (const topic of topics) {
    if (fold(topic.textContent + " " + topic.dataset.keys).includes(query))
      suggest.append(topic.cloneNode(true));
  }
  if (!suggest.children.length) suggest.append("Nenhum tópico encontrado.");
  suggest.hidden = !query;
}
find.oninput = find.onfocus = complete;
find.onkeydown = e => {
  if (!suggest.hidden && e.key === "Enter") suggest.querySelector("a")?.click();
};
document.addEventListener("keydown", e => {
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && e.target.tagName !== "INPUT") {
    e.preventDefault();
    find.focus();
  }
  if (e.key === "Escape") { suggest.hidden = true; find.blur(); }
});
document.addEventListener("click", e => { if (!e.target.closest(".lookup")) suggest.hidden = true; });
$(".lookup").onfocusout = e => { if (!$(".lookup").contains(e.relatedTarget)) suggest.hidden = true; };

}
function copier(text, label) {
  const button = element("button", label);
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = (u?.copied ?? "Copiado")+" ✓";
    } catch {
      window.prompt(u?.copy ?? "Copie o texto", text);
    }
    setTimeout(() => { button.textContent = label; }, 1750);
  };
  return button;
}
for (const pre of document.querySelectorAll("pre")) {
  const code = pre.querySelector("code"), source = code.textContent;
  const caption = element("div", pre.dataset.file);
  caption.className = "caption";
  caption.append(copier(source, u?.copy ?? "Copiar"));
  pre.prepend(caption);
  if (pre.dataset.file.endsWith(".moi")) {
    code.replaceChildren();
    for (const part of source.split(/("[^"]*"|\b(?:func|let|var|import|package|while|if|return|public|int|Console|\d+)\b)/g)) {
      const token = element("span", part);
      if (/^(int|Console)$/.test(part)) token.className = "type";
      else if (/^["0-9]/.test(part)) token.className = "lit";
      else if (/^(func|let|var|import|package|while|if|return|public)$/.test(part)) token.className = "kw";
      code.append(token);
    }
  }
}

async function moduleFor(name) {
  const response = await fetch(name);
  if (!response.ok) throw Error("Wasm indisponível");
  const result = await WebAssembly.instantiate(await response.arrayBuffer());
  return result.instance.exports;
}
async function directory() {
  const input = $("#query"), status = $("#status"), list = $("#results");
  const more = $("#more"), retry = $("#retry");
  let pages = 1;
  status.textContent = u?.loading ?? "Consultando o catálogo…";
  more.hidden = retry.hidden = true;
  retry.onclick = directory;
  try {
    const [wasm, output] = await Promise.all([moduleFor("catalog.wasm"), fetch("packages.txt", { cache: "no-cache" })]);
    if (!output.ok) throw Error("Falha na leitura");
    const records = parse(await output.text());
    function render() {
      const matches = lookup(wasm, records, input.value.trim());
      const count = wasm.visibleCount(matches.length, pages);
      const state = wasm.view(true, false, records.length, matches.length);
      status.textContent = ["", "", u?.empty ?? "Ainda não há pacotes publicados no Registry.",
        u?.missing ?? "Nenhum pacote encontrado. Tente outro nome.",
        u ? u.packages + " · " + matches.length : matches.length === 1 ? "1 pacote encontrado" : matches.length + " pacotes encontrados"][state];
      list.replaceChildren();
      for (const { name, version } of matches.slice(0, count)) {
        const row = element("div", "");
        row.className = "result";
        const text = element("span", "");
        text.append(element("strong", name), "  v" + version);
        const command = "mpkg add " + name;
        const button = copier(command, command + "  ⧉");
        button.setAttribute("aria-label", (u?.copy ?? "Copiar")+" " + command);
        row.append(text, button);
        list.append(row);
      }
      more.hidden = count >= matches.length;
    }
    input.oninput = () => { pages = 1; render(); };
    more.onclick = () => { pages++; render(); };
    render();
  } catch {
    status.textContent = u?.error ?? "Não foi possível carregar o catálogo. Use mpkg search no terminal.";
    retry.hidden = false;
  }
}
if ($("#query")) directory();
if ($("#demo")) moduleFor("soma.wasm").then(wasm => {
  const limit = $("#limit");
  limit.oninput = () => {
    $("#n").textContent = limit.value;
    $("#sum").textContent = "Resultado = " + wasm.somaPares(Number(limit.value));
  };
  limit.oninput();
  $("#demo").hidden = false;
}).catch(() => { $("#demo").hidden = true; });

function illustrate(wasm) {
  const art = $("#drawing");
  art.innerHTML = `<svg viewBox="0 0 480 350" fill="none" stroke="#17181b" stroke-width="3" stroke-linejoin="round">
  <defs>
    <linearGradient id="top" x2=".9" y2=".8"><stop stop-color="#ffad50"/><stop offset="1" stop-color="#ff582b"/></linearGradient>
    <g id="slab">
      <path d="M-137 0v24q0 6 8 10L-9 97q9 5 18 0l120-63q8-4 8-10V0" fill="currentColor"/>
      <path fill="#121522" opacity=".33" d="M0 72v27l129-65q8-4 8-10V0Z"/>
      <path d="M-131 -7L-9 -71Q0 -76 9 -71L131 -7Q143 0 131 7L9 71Q0 76 -9 71L-131 7Q-143 0 -131 -7Z" stroke="#101114"/>
      <path d="M32 68l36 -19" stroke="#fff5db" stroke-width="4" stroke-linecap="round"/>
      <path d="M-105 28v9m9-4v9m9-4v9" stroke-linecap="round"/>
    </g>
    <g id="cube"><path d="M0 -22L30 -6V26L0 42L-30 26V-6Z" fill="currentColor"/><path d="M-30 -6L0 10L30 -6L0 -22Z" fill="#fff" fill-opacity=".35"/><path d="M0 10V42L30 26V-6Z" fill="#141421" fill-opacity=".32"/></g>
  </defs>
  <g stroke="#9c948a" stroke-width="1.6" stroke-dasharray="5 7"><path d="M65 156v59l142 74M395 86v56l-85 43M417 248v16l-113 62M236 12v310"/></g>
  <path d="M89 260l148 79 147-79" stroke="#686665" stroke-width="1.5"/>
  <g data-part="0"><use href="#slab" fill="#7977ec" color="#5552bf"/></g>
  <g data-part="1"><use href="#slab" fill="#fff2d6" color="#d9c7aa"/></g>
  <g data-part="2"><use href="#slab" fill="url(#top)" color="#e04d23"/>
    <path d="M-58 25V-25L0 7L58 -25V25" transform="matrix(.78 .41 -.9 .5 0 0)" stroke="#fff5de" stroke-width="19" stroke-linejoin="miter"/>
  </g>
  <g data-part="3" color="#ff6932"><use href="#cube" transform="scale(.82)"/></g>
  <g data-part="4" color="#9487ff"><use href="#cube"/></g>
  <g data-part="5" color="#ffe4b1"><use href="#cube" transform="scale(.65)"/></g>
  <path stroke="#ffab61" d="M114 54h20m-10-10v20M357 287h16m-8-8v16M404 170h13m-6-7v14"/>
  </svg>`;
  // With a <base> element, an unqualified fragment points to the site root.
  for (const part of art.querySelectorAll("use")) {
    part.setAttribute("href",location.pathname + location.search + part.getAttribute("href"));
  }
  art.querySelector("[fill^='url']").setAttribute("fill","url("+location.pathname+location.search+"#top)");
  const draw = open => art.querySelectorAll("[data-part]").forEach((part, i) =>
    part.setAttribute("transform", "translate(" + wasm.moduleX(i) + " " + wasm.moduleY(i, open) + ")"));
  draw(false);
  art.onpointerenter = () => draw(true);
  art.onpointerleave = () => draw(false);
}
if ($("#drawing")) moduleFor("catalog.wasm").then(illustrate).catch(() => { $("#drawing").hidden = true; });

export { data, lang, moduleFor, element };
