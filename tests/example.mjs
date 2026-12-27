// Local authoring aid. The expected result comes from the author before prose exists.
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {basename, dirname, resolve} from "node:path";

const [file, expectedStatus, expectedOutput, ...args] = process.argv.slice(2);
assert(file?.endsWith(".moi") && /^\d+$/.test(expectedStatus) && expectedOutput !== undefined,
  'node tests/example.mjs FILE.moi STATUS "STDOUT" [ARGS...]');
const cwd = dirname(resolve(file));
function invoke(command, args, status) {
  const result = spawnSync("moil", [command, basename(file), ...args], {cwd,encoding:"utf8",timeout:60000});
  if (result.error) throw result.error;
  assert.equal(result.status, status, [command,file,result.stdout,result.stderr].join("\n"));
  assert.equal(result.stderr,"",file);
  return result.stdout.replaceAll("\r\n","\n").replace(/\n$/,"");
}
invoke("check",[],0);
const output = invoke("run",args,Number(expectedStatus));
assert.equal(output,expectedOutput,file);
console.log(JSON.stringify({file,args,status:Number(expectedStatus),output}));
