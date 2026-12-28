import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { posix as path } from "node:path";
import { marked } from "marked";

const read = file => readFileSync(file, "utf8");
const revision = read("guide.revision").trim();
const root = process.env.MOI_GUIDE_ROOT;
const files = readdirSync(root, {recursive:true}).filter(file => file.endsWith(".md"));
const route = file => path.join("pt-br/guide", file.replace(/README\.md$|\.md$/, ""));
const pages = new Map(files.map(file => ["/docs/book/"+file, route(file)]));
if (pages.size !== new Set(pages.values()).size) throw Error("Duplicate guide route");

// The guide comes from the pinned upstream revision. Keep its exit codes and
// stdout intact, including the chapter that redirects stdout to a source file.
const failures = {
  "confiabilidade/verificacao/testes.md": ["Saldo fora da capacidade.", "Pedido recusado alterou o saldo.", "Reserva perdeu lugares."],
  "serializacao/mon/objetos.md": ["Falha ao codificar o contrato.", "Falha ao ler o contrato.", "Nome ou versão incompatível.", "Falha ao calcular o total."],
  "serializacao/formatos/json.md": ["Falha ao serializar o recibo.", "Falha ao ler o JSON."],
  "serializacao/formatos/csv.md": ["Falha ao interpretar a linha CSV."],
  "sistemas/webassembly/wasm.md": ["A última vaga deveria ter sido ocupada.", "A reserva acima da capacidade deveria falhar."],
  "metaprogramacao/geracao/fontes.md": ["Falha ao declarar o campo seat.", "Nenhum código foi gerado."]
};
function explainFailures(file, markdown) {
  if (!failures[file]) return markdown;
  return markdown.replace(/^( +)(if .+) \{ return ([1-9]) \}$/gm, (_, indent, guard, status) => {
    const reason = failures[file]?.[status - 1];
    if (!reason) throw Error("Explain exit status " + status + " in " + file);
    return [indent + guard + " {", indent + "    // Erro " + status + ". " + reason,
      indent + "    return " + status, indent + "}"].join("\n");
  });
}

for (const file of files) {
  const dir = route(file);
  const home = path.relative(dir, ".");
  const source = new URL(file, "https://source.invalid/docs/book/");
  function resolveLink(_, href) {
    const url = new URL(href, source);
    if (url.origin !== source.origin) return _;
    const target = pages.get(decodeURIComponent(url.pathname));
    if (target) return 'href="'+(path.relative(dir,target)||".")+"/"+url.hash+'"';
    if (url.pathname.startsWith("/docs/book/")) throw Error(file+" → "+href);
    return 'href="https://github.com/moi-language/moil/blob/'+revision+url.pathname+url.hash+'"';
  }
  const markdown = explainFailures(file, read(path.join(root,file)));
  const title = markdown.split("\n")[0].slice(2).replaceAll("&","&amp;").replaceAll("<","&lt;");
  const body = marked.parse(markdown)
    .replace(/href="([^"]+)"/g, resolveLink)
    .replace(/<h2>([^<]+)<\/h2>/g, (_,label) =>
      '<h2 id="'+label.toLowerCase().replace(/[^\p{L}\d ]/gu,"").replaceAll(" ","-")+'">'+label+'</h2>')
    .replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g, (_,graph) =>
      '<ol class="path">'+[...graph.matchAll(/\[&quot;(.*?)&quot;\]/g)].map(m=>"<li>"+m[1]+"</li>").join("")+"</ol>");
  mkdirSync("dist/"+dir,{recursive:true});
  writeFileSync("dist/"+dir+"/index.html", `<!doctype html>
<html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · MoiDoks</title><link rel="stylesheet" href="${home}/site.css">
<link rel="stylesheet" href="${home}/guide.css"><link rel="icon" href="${home}/mark.svg">
<body class="guide"><nav><a href="${home}/pt-br/">MoiDoks</a>
<a href="${home}/pt-br/guide/">Roteiro</a><a href="${home}/pt-br/guide/indice/">Índice A–Z</a>
<a href="${home}/pt-br/reference/#library">Biblioteca</a></nav><main>${body}</main></body></html>`);
}
console.log(files.length+" guide pages");
