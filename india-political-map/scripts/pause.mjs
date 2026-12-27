// Is an election pause on right now? node scripts/pause.mjs [time, for tests]   exit 0: yes, and it says which. exit 1: no. exit 2: data/pauses.json cannot be read
import { readFileSync } from "node:fs";
try {
  const at = process.argv[2] ? new Date(process.argv[2]) : new Date(), day = (s) => { const d = new Date(`${s.replace(" ", "T")}:00+05:30`); if (!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(s) || isNaN(d)) throw new Error(`not a time: ${s}`); return d; };
  const L = JSON.parse(readFileSync(process.env.PAUSES ?? new URL("../data/pauses.json", import.meta.url), "utf8")).windows.map((w) => { const a = day(w.start), b = day(w.end); if (a >= b) throw new Error(`${w.state}: the end is not after the start`); return { ...w, a, b }; }), w = L.find((x) => x.a <= at && at <= x.b);
  if (w) console.log(`Election pause in ${w.state} until ${w.end}, India time.`);
  process.exit(w ? 0 : 1);
} catch (e) { console.error(`data/pauses.json: ${e.message}`); process.exit(2); }
