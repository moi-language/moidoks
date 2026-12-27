// Exercises in volumes III and IV. The middle exercise restores a line in
// the published example. Extra checks below cover predictions and variants.
import { strict as assert } from "node:assert";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const probes = {
  24: `if tile.height != 4 { return 11 }
    let rotated = Size(4, 3)
    if rotated.width != 4 || rotated.width * rotated.height != 12 { return 12 }`,
  25: `let first = Counter()
    let second = Counter()
    if first.next() != 1 { return 11 }
    if second.next() != 1 { return 12 }
    if first.next() != 2 { return 13 }`,
  26: `let shortTimer = Timer(2)
    let emptyTimer = Timer(0)
    if shortTimer.read() != 120 || emptyTimer.read() != 0 { return 11 }`,
  27: `if cart.add(-1) { return 11 }
    if !cart.add(2) || cart.size() != 5 { return 12 }`,
  28: `let small = Stock()
    if !small.take(3) { return 11 }
    if small.take(3) || small.available() != 2 { return 12 }`,
  29: `let normal = Peak([3, 8, 5])
    if normal.read() != 8 || high(Peak([7])) { return 11 }`,
  30: `let bike = Bike()
    let van = Van()
    if quote(bike, 4, 5) != 8 || quote(bike, 4, 6) != -1 { return 13 }
    if quote(van, 4, 80) != 17 || quote(van, 4, 81) != -1 { return 14 }
    if bike.price(4) != 8 { return 11 }
    if bike.price(0) != 0 || van.price(0) != 5 { return 12 }`,
  31: `let part = Motor(60)
    if part.power() != 60 { return 11 }
    let other = Pump(Motor(90))
    if other.energy(2) != 180 { return 12 }`,
  32: `if rotation<int>(devices, 3) != 205 { return 11 }
    if rotation<string>(engineers, 6) != "Ana" { return 12 }
    if rotation<int>([9], 7) != 9 { return 13 }`,
  33: `let three = Cell<int>(3)
    if three.read() != 3 { return 11 }
    if doubled(Cell<int>(-4)) != -8 { return 12 }`,
  34: "if cents != 750 { return 11 }",
  35: `if board.pending() != 1 || board.finish(-1) || board.finish(2) { return 14 }
    if !board.finish(second) || board.pending() != 0 { return 15 }
    if first != 0 { return 11 }
    let again = Board()
    again.add("VPN")
    let id = again.add("DNS")
    if !again.finish(id) { return 12 }
    if again.finish(id) || again.pending() != 1 { return 13 }`,
  36: `if saved != 3 { return 11 }
    slots[1] = saved
    if slots[0] != 8 || slots[1] != 3 || slots[2] != 5 { return 12 }`,
  37: `if sum(values, 0) != 0 { return 11 }
    if sum(values, 2) != 6 { return 12 }`,
  38: `if before != 5 || update(values) != 7 { return 11 }`,
  39: `if count != 2 { return 11 }`,
  40: `items.push(20)
    if n != 2 || items.len() != 4 { return 11 }`,
  41: `let series = Window()
    if series.record(8) != 1 { return 11 }
    let other = Window()
    other.record(7)
    other.record(8)
    if other.record(9) != 3 { return 12 }`,
  42: `let child = Entry(1)
    if root.parentId != -1 || child.parentId != 1 { return 11 }`,
  43: `let empty = divide(0, 3)
    let half = divide(8, 2)
    let failed = divide(5, 0)
    if failed.isSuccess() || failed.errorOr(CapacityError()).code() != 41 { return 13 }
    if !empty.isSuccess() || empty.valueOr(-1) != 0 || half.valueOr(-1) != 4 { return 11 }`,
  44: `if cpu.code() != 64 { return 11 }`,
  45: `if validPort("12x") || !validPort("00080") { return 11 }`,
};

mkdirSync("build/model", { recursive: true });

function check(id, source, expected = 0, diagnostic = null) {
  const path = id===34 ? "build/model/C34/Main.moi" : "build/model/C" + id + ".moi";
  writeFileSync(path, source);
  const run = spawnSync("moil", [diagnostic ? "check" : "run", path], { encoding: "utf8", timeout: 30000 });
  if (run.error) throw run.error;
  const log = run.stdout + run.stderr;
  if (diagnostic) {
    assert.notEqual(run.status, 0, path);
    assert.match(log, diagnostic, path + "\n" + log);
  } else assert.equal(run.status, expected, path + "\n" + log);
  return run.stdout.trim();
}

for (let id = 24; id <= 45; id++) {
  if(id===34) cpSync("examples/C34","build/model/C34",{recursive:true});
  const source = readFileSync(id===34 ? "examples/C34/Main.moi" : "examples/C" + id + ".moi", "utf8").replaceAll("\r", "");
  const lines = readFileSync("book/" + id + ".txt", "utf8").trim().split(/\r?\n/);
  for (const exercise of lines[8].split("|")) {
    const correction = exercise.split("~")[2].split("`")[1];
    if(id===40 || id===42) {
      const variant=source.replace("    return 0", "    if !("+correction+") { return 12 }\n    return 0");
      check(id+"-answer",variant);
      continue;
    }
    const snippet = correction;
    assert.ok(source.includes(snippet), "C" + id + " missing correction " + correction);
  }
  const end = source.lastIndexOf("    return 0");
  assert.ok(end > source.indexOf("func main()"), "C" + id);
  let extended = source.slice(0, end) + "    " + probes[id] + "\n" + source.slice(end);
  const output = check(id, extended);
  if (id === 34) {
    assert.equal(output, "750");
    assert.equal(check(34,source.replace("250, 3","250, 4")),"1000");
    check(34,source.replace("shop.pricing.Invoice","shop.Invoice"),1,/shop\.Invoice/);
  }
  if (id === 39) check("39b", source.replace("return 0", "return source.len()"), 1, /MOISL5001|MOISL0240/);
  if (id === 44) {
    check("44b", source.replace("return 64", "return 32"), 1);
    check("44c", source.replace("public method code(): int { return 64 }", ""), 1, /MOISL4012/);
  }
}
console.log("Exercises 24–45 passed");
