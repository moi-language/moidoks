// Only the root negotiates language. Explicit links always win.
const available = ["pt-br", "en", "es", "fr", "de", "ja"];
let preferred;
try { preferred = localStorage.getItem("moidoks.locale"); } catch {}
const requested = (navigator.languages || [navigator.language]).map(l => l.split("-")[0]);
const detected = requested.map(l => l === "pt" ? "pt-br" : l).find(l => available.includes(l));
const lang = available.includes(preferred) ? preferred : detected || "pt-br";
const section = document.currentScript.dataset.section || "";
location.replace(new URL(lang + "/" + section + location.search + location.hash, document.baseURI));
