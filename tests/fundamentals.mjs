// One original program followed by the two edits printed in each lesson.
// Each edit starts from the original. Nonzero exits are intentional in chapters 7, 9 and 23.
import { strict as assert } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const cases = [
  ["A\nB",["\"A\"","\"X\"","X\nB",0],["\"B\"","\"A\"","A\nA",0]],
  ["12",["3","5","20",0],["4","0","0",0]],
  ["120",["2","3","180",0],["2","0","0",0]],
  ["SDK OK",["\"SDK OK\"","\"installed\"","installed",0],["\"SDK OK\"","\"SDK OK!\"","SDK OK!",0]],
  ["demo/Main.moi",["\"demo\"","\"lab\"","lab/Main.moi",0],["\"demo\"","\"src/test\"","src/test/Main.moi",0]],
  ["Olá, Moi!",["\"Olá, Moi!\"","\"Moi\"","Moi",0],["\"Olá, Moi!\"","\"Olá, 🌎!\"","Olá, 🌎!",0]],
  ["OK",["42","41","",1],["6 * 7","40 + 2","OK",0]],
  ["mpkg new sample\ncd sample",["\"sample\"","\"lab\"","mpkg new lab\ncd lab",0],["\"sample\"","\"demo\"","mpkg new demo\ncd demo",0]],
  ["4",["calculate(12, \"/\", 3)","calculate(12, \"/\", 0)","DIV_ZERO",1],["calculate(12, \"/\", 3)","calculate(9, \"/\", 2)","4",0]],
  ["10",["doubleValue(5)","doubleValue(0)","0",0],["doubleValue(5)","doubleValue(21)","42",0]],
  ["500",["4","2","250",0],["125","250","1000",0]],
  ["5",["used = 2","used = 7","0",0],["used = 2","used = 8","-1",0]],
  ["open=true",["3","0","open=false",0],["3","1","open=true",0]],
  ["N=7",["7","12","N=12",0],["7","-1","N=-1",0]],
  ["3,2",["17","15","3,0",0],["17","4","0,4",0]],
  ["B",["band(60)","band(59)","C",0],["band(60)","band(90)","A",0]],
  ["15",["i <= 5","i < 5","10",0],["i <= 5","i <= 0","0",0]],
  ["24",["area(4, 6)","area(0, 6)","0",0],["area(4, 6)","area(7, 6)","42",0]],
  ["19",["fee = 2","fee = 1","18",0],["fee = 7","fee = 0","12",0]],
  ["10",["sumTo(4)","sumTo(0)","0",0],["sumTo(4)","sumTo(5)","15",0]],
  ["5",["\"café\"","\"cafe\"","4",0],["\"café\"","\"🌎é\"","6",0]],
  ["14",["[3, 7, 4]","[3, 7]","10",0],["[3, 7, 4]","[]","0",0]],
  ["LOW\nHIGH\n3",["[4, 9, 7]","[7]","1",1],["[4, 9, 7]","[1, 2, 7]","LOW\nLOW\n3",0]],
];

const root = resolve("build/fundamentals");
mkdirSync(root, { recursive: true });
const env = { ...process.env, TMP: root, TEMP: root, TMPDIR: root };
function run(id, program, expected, status, phase) {
  const file = root + "/C" + id + ".moi";
  writeFileSync(file, program);
  const result = spawnSync("moil", ["run", file], { encoding: "utf8", env, timeout: 30000 });
  if (result.error) throw result.error;
  const detail = "C" + id + " " + phase + "\n" + result.stdout + result.stderr;
  assert.equal(result.status, status, detail);
  assert.equal(result.stdout.replaceAll("\r\n", "\n").replace(/\n$/, ""), expected, detail);
}

assert.equal(cases.length, 23);
for (const [index, [output, ...edits]] of cases.entries()) {
  const id = String(index + 1).padStart(2, "0");
  const source = readFileSync("examples/C" + id + ".moi", "utf8");
  const lines = readFileSync("book/" + id + ".txt", "utf8").trimEnd().split(/\r?\n/);
  for (const cell of lines[7].split("|")) {
    assert.ok(cell.split("~")[2].includes(output.replaceAll("\n", " → ")), "C" + id + " output");
  }
  run(id, source, output, 0, "original");
  for (const [i, [before, after, answer, code]] of edits.entries()) {
    for (const cell of lines[8 + i].split("|")) {
      assert.ok(cell.includes("`" + before + "`") && cell.includes("`" + after + "`"), "C" + id + " missing edit");
    }
    assert.equal(source.split(before).length, 2, "C" + id + " ambiguous edit");
    run(id, source.replace(before, () => after), answer, code, "edit " + (i + 1));
  }
}
console.log("Volumes I and II passed 69 examples and exercise cases");
