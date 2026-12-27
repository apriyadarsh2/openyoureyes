// Writes public/data/search.json from data/people.json before each build, so the search can never disagree with the report cards.
// One row per person: [id, name, what to show, words to match, last year won, seat names in Hindi]
import { readFileSync, writeFileSync } from "node:fs";
const J = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const con = new Map(J("data/constituencies.json").map((c) => [c.id, c]));
const current = J("data/eci-2024.json");
const SHORT = { IND: "Independent", OTH: "Party not recorded", INC: "Congress", AITC: "TMC" };
/** "Congress. Wayanad 2024, 2019; Rae Bareli 2024; Amethi 2014, 2009". Each seat keeps its own years, and its own party where the person changed party. */
export function history(e) {
  const many = new Set(e.map((t) => t.p)).size > 1, m = new Map();
  for (const t of [...e].sort((a, b) => b.y - a.y)) { const name = (t.y >= 2024 && current[t.pc]?.name) || con.get(t.pc)?.n || "Seat not recorded"; const k = `${t.pc}|${name}|${many ? t.p : ""}`; if (!m.has(k)) m.set(k, { n: name, p: SHORT[t.p] ?? t.p, y: [] }); const y = m.get(k).y; if (!y.includes(t.y)) y.push(t.y); }
  const s = [...m.values()].map((x) => `${x.n}${many ? ` (${x.p})` : ""} ${x.y.join(", ")}`).join("; ");
  return `MP. ${many ? "" : `${SHORT[e[0].p] ?? e[0].p}. `}${s}`;
}
const rows = J("data/people.json").map((p) => { const seats = [...new Set(p.e.map((t) => con.get(t.pc)).filter(Boolean))]; return [p.id, p.n, history(p.e), seats.map((c) => c.n + " " + (p.e.some((t) => t.pc === c.id && t.y >= 2024) ? current[c.id]?.name ?? "" : "")).join(" "), Math.max(...p.e.map((t) => t.y)), seats.map((c) => c.hi).filter(Boolean).join(" ")]; });
writeFileSync(new URL("../public/data/search.json", import.meta.url), JSON.stringify(rows));
console.log(`Search index: ${rows.length} people`);
