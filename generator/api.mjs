import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from "node:fs";
const read = file => readFileSync(file,"utf8").replaceAll("\r","").trimEnd();
const library = process.env.MOIL_LIBRARY_ROOT;
assert(library, "Set MOIL_LIBRARY_ROOT to bootstrap/library from the documented revision");
const revision = read("moil.revision").trim();
assert.match(revision,/^[a-f0-9]{40}$/);
const origin = "https://github.com/moi-language/moil/blob/"+revision+"/bootstrap/";

const typeDocs = JSON.parse(read("generator/type-docs.json"));

// Some library types still use adjacent // comments. Members require ///.
function documentation(lines,index,isType=false) {
  const parts=[];
  const marker=isType ? /^\/\/\/?/ : /^\s*\/\/\//;
  while(index>0 && marker.test(lines[index-1]))
    parts.unshift(lines[--index].replace(marker,"").trim());
  return parts.join("\n");
}

function membersOf(lines,start) {
  const members=[];
  const contract=/\b(interface|trait)\b/.test(lines[start]);
  if(lines[start].includes("}")) return members;
  for(let i=start+1;i<lines.length&&!/^}/.test(lines[i]);i++){
    let line=lines[i];
    if(!/^    public (?:\w+ )*(?:method |constructor\(|var |let )/.test(line) &&
       !(contract && /^    method /.test(line))) continue;
    const doc=documentation(lines,i), number=i+1;
    while(/,\s*$/.test(line) && i+1<lines.length) line+=" "+lines[++i].trim();
    const signature=line.trim().split("{")[0].split(" = ")[0].replace(/;$/,"").trimEnd();
    members.push({signature,doc,number});
  }
  return members;
}

export function apiGuide(id,table,example) {
  const [module,method] = table.shift()[0].split(" ");
  assert(table.length===2 && table.every(row => row.length===6 && row.every(value=>value.trim())),id);
  const file = "C"+id+".moi";
  const code = read("examples/"+file);
  assert(code.includes("."+method+"("),file+" must use "+method);
  const {output,args,platforms}=example;
  const type = module.split("/").at(-1);
  const path = module+".moi";
  const lines = read(library+"/"+path).split("\n");
  const owner=lines.findIndex(line=>line.match(/^(?:public )?(?:class|interface|trait|struct|enum) (\w+)/)?.[1]===type);
  assert(owner>=0,id);
  const api=membersOf(lines,owner);
  const focus=api.find(m=>m.signature.includes("method "+method+"(") || m.signature.includes("method "+method+"<"));
  assert(focus,id);
  const start=focus.number-1;
  const docs=[documentation(lines,owner),focus.doc].filter(Boolean);
  const signature = "import moilang.library."+module.replaceAll("/",".")+"\n\n"+focus.signature;
  return {id,table,api:{file,type,path,signature,docs,code,start,output,args,platforms}};
}

export function renderGuide(api,u,escape,link,annotate) {
  const {file,type,path,signature,docs,code,start,output,args,platforms} = api;
  const block = (label,text) => '<pre data-file="'+label+'"><code>'+escape(text)+'</code></pre>';
  const commands = "moil check "+file+"\n"+["moil run",file,...args].join(" ");
  const observation = (name, {lines,status=0}) =>
    '<p>'+name+' · exit '+status+'</p><samp>'+escape(lines.join("\n"))+'</samp>';
  const compare = platforms
    ? u.fileHost + observation("macOS arm64",platforms) + observation("Linux x86-64",platforms.linuxX64)
    : u.compareExample+'<samp>'+escape(output)+'</samp>';
  return '<h2 id="source">'+u.steps+'</h2><ol class=steps>'+
    '<li>'+u.saveExample+' <code>'+file+'</code>'+block(file,annotate(code))+'</li>'+
    '<li id="integration">'+u.runExample+block("Terminal",commands)+'</li>'+
    '<li>'+compare+'</li></ol>'+
    '<h2 id="api">'+u.ref+' · '+type+'</h2>'+
    docs.map(doc=>'<p class="apiDoc" lang="en">'+escape(doc)+'</p>').join("")+
    block("API",signature)+'<p>'+link(origin+"library/"+path+"#L"+(start+1),type+".moi ↗")+'</p>';
}

function redirect(from,to) {
  mkdirSync("dist/"+from,{recursive:true});
  writeFileSync("dist/"+from+"/index.html", '<!doctype html><meta charset="utf-8"><title>MoiDoks</title>'+
    '<link rel="canonical" href="'+to+'"><script>location.replace("'+to+'"+location.search+location.hash)</script>'+
    '<noscript><meta http-equiv="refresh" content="0;url='+to+'"></noscript><a href="'+to+'">MoiDoks</a>');
}

export function redirects(locales,ids) {
  for (const lang of locales) {
    for (const id of ids) redirect(lang+"/livro/"+id, "../../book/"+id+"/");
    redirect(lang+"/pacotes","../packages/");
    redirect(lang+"/referencia","../reference/");
    redirect(lang+"/book","../");
  }
  for (const [from,to] of Object.entries({instalacao:"installation",sintaxe:"syntax",recursos:"features",praticas:"practices",pacotes:"packages"}))
    redirect(from,"../"+to+"/");
  for(const [name,section] of Object.entries({installation:"book/04/",syntax:"reference/",features:"book/46/",practices:"book/65/",packages:"packages/",roadmap:"roadmap/",book:""})){
    mkdirSync("dist/"+name,{recursive:true});
    writeFileSync("dist/"+name+"/index.html", '<!doctype html><meta charset="utf-8"><base href="../"><title>MoiDoks</title>'+
      '<script src="entry.js" data-section="'+section+'"></script><a href="pt-br/'+section+'">MoiDoks</a>');
  }
}

// Supplement missing comments with behavior checked in Prices.moi.
const orderingNotes = {
  constructor:"Pass a strict comparison. Use a < b for ascending order, never a <= b.",
  compare:"Returns -1 if left precedes right, 1 if right precedes left, or 0 for equivalent values.",
  lowerBound:"In sorted input, find the first position not preceding target. Returns the length if all values precede it.",
  upperBound:"In sorted input, find the first position after all equivalents. Subtract lowerBound to count matches.",
  isSorted:"Checks adjacent values for inversions. Empty arrays and equal neighbors are accepted.",
  indexOf:"Returns -1 when the target is absent."
};

// This index intentionally covers source modules only. Read the exported
// type that matches the file. Nested helpers and method bodies stay private.
export function writeIndex() {
  const result=[];
  for(const file of readdirSync(library,{recursive:true}).sort()){
    if(!file.endsWith(".moi")) continue;
    const path=file.replaceAll("\\","/");
    if(path.startsWith("embedded/simulation/")) continue;
    const name=path.split("/").pop().slice(0,-4);
    const lines=read(library+"/"+file).split("\n");
    const start=lines.findIndex(s=>s.match(/^(?:public class|(?:public )?(?:struct|interface|trait|enum)) (\w+)/)?.[1]===name);
    if(start<0) continue;
    const header=lines[start].split("{")[0].trim();
    const members=membersOf(lines,start);
    if(path==="algorithms/ordering/Ordering.moi") {
      for(const member of members) {
        const name=member.signature.match(/(?:method )?(\w+)\(/)?.[1];
        if(Object.hasOwn(orderingNotes,name)) member.note=orderingNotes[name];
      }
    }
    const module="moilang.library."+path.slice(0,-4).replaceAll("/",".");
    // Cached readers consume api directly until their scripts expire.
    const api=[header,...members.map(m=>m.signature)].join("\n");
    assert(!/\bprivate\b|\bRuntime\.|\bvmSocket/.test(api),path);
    const doc=documentation(lines,start,true) || typeDocs[module.slice("moilang.library.".length)];
    assert(doc, "Missing type documentation for "+module);
    result.push({module,api,header,doc,members,source:origin+"library/"+path+"#L"+(start+1)});
  }
  assert(result.length>0);
  writeFileSync("dist/library.js","export default "+JSON.stringify(result)+";\n");
  console.log(result.length,"library types indexed");
}
