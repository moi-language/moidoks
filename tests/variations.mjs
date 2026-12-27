// Run locally before writing about the effect of a change.
import {readFileSync,writeFileSync,mkdirSync,cpSync,mkdtempSync} from "node:fs";
import {spawnSync} from "node:child_process";
import assert from "node:assert/strict";
const read=f=>readFileSync(f,"utf8");
const runs=JSON.parse(read("examples/runs.json"));
const variants=JSON.parse(read("examples/variations.json"));
mkdirSync("build",{recursive:true});
const base=mkdtempSync("build/variations-");
for(const [id,variant] of Object.entries(variants)){
  const {before,after,linuxX64}=variant;
  const {status,output}=process.platform==="linux" && process.arch==="x64" && linuxX64 ? linuxX64 : variant;
  const cwd=base+"/"+id;
  mkdirSync(cwd);
  if(id==="34") cpSync("examples/C34",cwd,{recursive:true});
  const file=id==="34"?"Main.moi":"C"+id+".moi";
  const source=read(id==="34"?cwd+"/"+file:"examples/"+file);
  const args=runs[id]?.args || [];
  const cli=before===args.join(" ");
  if(!cli) assert.equal(source.split(before).length,2,id+" requires one substitution");
  writeFileSync(cwd+"/"+file,cli?source:source.replace(before,after));
  const result=spawnSync("moil",["run",file,...(cli?after.split(" "):args)],{cwd,encoding:"utf8",timeout:60000});
  if(result.error) throw result.error;
  assert.equal(result.status,status,id+" "+result.stdout+result.stderr);
  assert.equal(result.stdout.trim(),output,id);
}
console.log(Object.keys(variants).length+" variations checked");
