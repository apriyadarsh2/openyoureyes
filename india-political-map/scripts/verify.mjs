// Runs before each build, here, on GitHub and on Vercel. It stops the release if two pages would say different things about one person, or if a published list holds private details.
//   node scripts/verify.mjs            exit 0: well. exit 1: the list says what to look at
// It cannot tell whether a figure is right, only whether we say the same thing everywhere and own up to what is missing. scripts/check.py looks at the finished pages.
import { readFileSync, readdirSync } from "node:fs";
const R = process.env.VERIFY_ROOT ? new URL(`file://${process.env.VERIFY_ROOT}/`) : new URL("../", import.meta.url), T = (f) => readFileSync(new URL(f, R), "utf8"), J = (f) => JSON.parse(T(f)), dir = (d) => readdirSync(new URL(d, R), { withFileTypes: true });
const bad = [], no = (id, why) => bad.push(`${id}: ${why}`);
const people = J("data/people.json"), files = J("data/mpcases.json"), A = J("data/accused.json"), court = J("data/court.json"), custody = J("data/custody.json"), gaps = J("data/count-gaps.json").p, nat = J("public/data/here/national.json");
const top = new Map(A.top.map((t) => [t[0], t])), brief = new Map(J("public/data/people.json").map((r) => [r[0], r])), seen = new Set();
// ---------- the same totals on every page ----------
const won = new Map(); let seats = 0;
for (const f of dir("public/data/c/")) for (const c of J(`public/data/c/${f.name}`)["2024"] ?? []) { if (c[6] && c[6] > c[4]) no(c[0], `${c[6]} convictions but only ${c[4]} cases in ${f.name}`); if (c[10]) { seats++; if (c[11]) won.set(`${c[11]}|${parseInt(f.name)}`, c); else no(c[0], `won ${f.name} but has no report card`); } }
if (seats !== 543) no("2024", `${seats} winners, not 543`);
for (const p of people) for (const t of p.e.filter((e) => e.y === 2024)) {
  const c = won.get(`${p.id}|${t.pc}`), f = files[p.id]?.["2024"], conv = top.get(p.id)?.[7] ?? 0, rows = f ? f.pend.length + f.conv.length : null, g = gaps[p.id];
  if (!c) { no(p.id, "has a 2024 term but is not the winner in the comparison file"); continue; }
  if (t.cases === undefined || t.cases === null) no(p.id, "no total. Unknown must not look like zero");
  if (c[4] !== t.cases) no(p.id, `report card says ${t.cases} cases, comparison says ${c[4]}`);
  if (c[6] !== conv) no(p.id, `report card says ${conv} convictions, comparison says ${c[6]}`);
  if (brief.get(p.id)?.[6] !== t.cases) no(p.id, `report card says ${t.cases} cases, the list of MPs says ${brief.get(p.id)?.[6]}`);
  if (f && f.conv.length !== conv) no(p.id, `${conv} convictions counted, ${f.conv.length} listed`);
  if (rows !== null && rows > t.cases) no(p.id, `${rows} cases listed, more than the total of ${t.cases}`);
  if (t.cases && rows !== t.cases) { if (!g) no(p.id, `total ${t.cases}, but ${rows ?? "no"} cases listed, and it is not in data/count-gaps.json`); else { seen.add(p.id); if (g.total !== t.cases || g.rows !== rows) no(p.id, "data/count-gaps.json is out of date"); } }
}
for (const id of Object.keys(gaps)) if (!seen.has(id)) no(id, "is in data/count-gaps.json, but its figures now agree. Remove the line");
const term = new Map(people.flatMap((p) => p.e.filter((e) => e.y === 2024).map((t) => [p.id, t])));
for (const x of [...Object.values(nat.mp), nat.pm]) if (x.id && (x.c !== term.get(x.id)?.cases || x.v !== (top.get(x.id)?.[7] ?? 0))) no(x.id, `"My area" says ${x.c} cases and ${x.v} convictions, the report card ${term.get(x.id)?.cases} and ${top.get(x.id)?.[7] ?? 0}`);
// ---------- court notes and punishments ----------
for (const id of [...Object.keys(court), ...Object.keys(custody), ...Object.keys(A.prison)]) if (!files[id]?.["2024"]?.conv.length) no(id, "has a note about a conviction, but no conviction is listed");
// words that can mean custody. The machine never decides what they mean: a person puts each one in prison (accused.json), custody.json, court.json or here
const READ = { "hibi-eden-ernakulam": "three days only if the fine is not paid", "dr-mallu-ravi-nagarkurnool": "admonished, released on a bond for one year" };
for (const [id, y] of Object.entries(files)) for (const c of y["2024"]?.conv ?? []) if (/impris|custod|\bjail|\b[RS]\.? ?I\b|month|year|r[ai]+sing|dismissal|adjourn/i.test(c[3]) && !A.prison[id] && !custody[id] && !court[id] && !READ[id]) no(id, `the punishment "${c[3].slice(0, 80)}" may mean custody, but the report card would say "No prison term". A person must decide`);
// a sentence beside a court result must belong to a result we show
const news = J("public/data/here/news.json").p; for (const k of Object.keys(J("data/result-notes.json").p)) { const q = k.split("|"), d = q.pop(), e = q.pop(); if (!news[q.join("|")]?.some((n) => n.e === e && n.d === d)) no(k, "is in data/result-notes.json, but there is no such result in news.json"); }
// ---------- nothing private in the published lists ----------
const PRIVATE = /(?<!\d)(?:\+?91[- ]?)?[6-9]\d{9}(?!\d)|(?<!\d)\d{4}[ -]\d{4}[ -]\d{4}(?!\d)|[\w.+-]+@[\w-]+\.\w+/; let lists = 0;
const scan = (path, t) => { lists++; const m = t.match(PRIVATE); if (m) no(path, `looks like a phone number, an ID number or an email address, at character ${m.index}`); };
for (const f of dir("public/data/w/")) if (f.name.endsWith(".json") && !/^(index|delhi-map)\.json$/.test(f.name)) scan(`w/${f.name}`, JSON.stringify(J(`public/data/w/${f.name}`).t));
for (const s of dir("public/data/v/")) if (s.isDirectory()) for (const f of dir(`public/data/v/${s.name}/`)) scan(`v/${s.name}/${f.name}`, T(`public/data/v/${s.name}/${f.name}`));
console.log(`Verified: ${won.size} seats won in 2024, ${Object.keys(gaps).length} known gaps, ${lists} ward and village files. Problems: ${bad.length}`);
if (bad.length) { for (const b of bad.slice(0, 40)) console.error("  " + b); process.exit(1); }
