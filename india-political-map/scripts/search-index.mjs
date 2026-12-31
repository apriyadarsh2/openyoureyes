// Writes public/data/search.json from data/people.json before each build, so the search can never disagree with the report cards.
// One row per person: [id, name, what to show, words to match, last year won, seat names in Hindi, page]. The page is given only for a member who has no report card yet.
// Run scripts/seats.mjs first: it says who left a seat and who was elected later.
import { readFileSync, writeFileSync } from "node:fs";
const J = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const con = new Map(J("data/constituencies.json").map((c) => [c.id, c]));
const current = J("data/eci-2024.json");
const now = J("public/data/current.json").ls, slug = new Map(J("data/states.json").map((s) => [s.n, s.slug]));
const SHORT = { IND: "Independent", OTH: "Party not recorded", INC: "Congress", AITC: "TMC" };
const month = (d) => new Date(`${d.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
/** The seats won in 2024 that someone else holds now, or nobody. */
export const left = (e) => e.filter((t) => t.y === 2024 && now[t.pc]).map((t) => t.pc);
/** "Congress. Wayanad 2024, 2019; Rae Bareli 2024; Amethi 2014, 2009". Each seat keeps its own years, and its own party where the person changed party. */
export function history(e) {
  const many = new Set(e.map((t) => t.p)).size > 1, m = new Map();
  for (const t of [...e].sort((a, b) => b.y - a.y)) { const name = (t.y >= 2024 && current[t.pc]?.name) || con.get(t.pc)?.n || "Seat not recorded"; const k = `${t.pc}|${name}|${many ? t.p : ""}`; if (!m.has(k)) m.set(k, { n: name, p: SHORT[t.p] ?? t.p, y: [] }); const y = m.get(k).y; if (!y.includes(t.y)) y.push(t.y); }
  const s = [...m.values()].map((x) => `${x.n}${many ? ` (${x.p})` : ""} ${x.y.join(", ")}`).join("; ");
  const gone = left(e), out = gone.length && gone.length === e.filter((t) => t.y === 2024).length ? ` · No longer the MP: ${now[gone[0]].k === "vacant" ? "the seat is empty" : `${now[gone[0]].n} was elected in ${month(now[gone[0]].on ?? "2024-06")}`}` : "";
  return `${out || !e.some((t) => t.y === 2024) ? "Former Lok Sabha MP" : "MP"}. ${many ? "" : `${SHORT[e[0].p] ?? e[0].p}. `}${s}${out}`;
}
const rows = J("data/people.json").map((p) => { const seats = [...new Set(p.e.map((t) => con.get(t.pc)).filter(Boolean))]; return [p.id, p.n, history(p.e), seats.map((c) => c.n + " " + (p.e.some((t) => t.pc === c.id && t.y >= 2024) ? current[c.id]?.name ?? "" : "")).join(" "), Math.max(...p.e.map((t) => t.y)), seats.map((c) => c.hi).filter(Boolean).join(" ")]; });
for (const [pc, x] of Object.entries(now)) if (x.k === "member") { const c = con.get(+pc), name = current[pc]?.name ?? c.n; rows.push(["", x.n, `MP now, ${name}, ${c.s}. ${SHORT[x.p] ?? x.p}. Elected at a by-election${x.on ? ` in ${month(x.on)}` : ""}`, `${name} ${c.n} ${c.s}`, 2027, c.hi, `/constituencies/${slug.get(c.s)}/${c.slug}/`]); }
writeFileSync(new URL("../public/data/search.json", import.meta.url), JSON.stringify(rows));
console.log(`Search index: ${rows.length} people`);
