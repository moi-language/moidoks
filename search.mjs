// The client prints one active name/version pair per line.
export function parse(output) {
  const records = new Map();
  for (const line of output.split(/\r?\n/)) {
    if (!line) continue;
    if (!/^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)* (?:0|[1-9]\d{0,3})(?:\.(?:0|[1-9]\d{0,3})){2}$/.test(line))
      throw Error("Unexpected mpkg output");
    const [name, version] = line.split(" ");
    const parts = version.split(".").map(Number);
    const score = parts[0] * 1e8 + parts[1] * 1e4 + parts[2];
    if (!records.has(name) || records.get(name).score < score)
      records.set(name, { name, version, score });
  }
  return Array.from(records.values());
}

// Feed scalar code units to Moi. Stop at the first matching offset.
export function lookup(wasm, records, query) {
  const matches = [];
  for (const record of records) {
    const name = record.name;
    for (let offset = 0; offset <= name.length - query.length; offset++) {
      let i = 0;
      while (i >= 0 && i < query.length)
        i = wasm.matchStep(i, name.charCodeAt(i + offset), query.charCodeAt(i));
      if (i < 0) continue;
      matches.push({ ...record, rank: wasm.rank(offset, name.length, query.length) });
      break;
    }
  }
  return matches.sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
}
