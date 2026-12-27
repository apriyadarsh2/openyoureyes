// Runs before each build. 1. Joins the records of one person, as decided in data/people-links.json. Safe to run again: it changes nothing the second time.
// 2. Finds people who stood in two constituencies at the same election and writes public/data/twice.json (every candidate) and data/twice.json (winners, and what a person should look at).
// 3. Copies the 2024 totals of each MP from data/ into public/data/here/national.json, so that "My area" can never say something else than the report card.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const R = new URL("../", import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f, R), "utf8")), W = (f, o) => writeFileSync(new URL(f, R), JSON.stringify(o));
const { same } = J("data/people-links.json"), P = "public/data/";
// ---------- 1. one person, one record ----------
const D = J("data/people.json"), by = new Map(D.map((p) => [p.id, p])), old = Object.keys(same).filter((k) => by.has(k));
for (const k of old) {
  const a = by.get(k), b = by.get(same[k]); if (!b) throw new Error(`people-links.json: ${same[k]} does not exist`);
  for (const t of a.e) if (!b.e.some((x) => x.y === t.y && x.pc === t.pc)) b.e.push(t);
  b.e.sort((x, y) => y.y - x.y);      // stays in order within one year: the seat the person kept comes first
}
if (old.length) {
  W("data/people.json", D.filter((p) => !same[p.id]));
  const rows = J(P + "people.json"), r = new Map(rows.map((x) => [x[0], x]));
  for (const k of old) { const a = r.get(k), b = r.get(same[k]); if (a && b) b[5] = [...b[5], ...a[5]].sort((x, y) => y - x); }
  W(P + "people.json", rows.filter((x) => !same[x[0]]));
}
const swap = (f) => { const u = new URL(f, R), t = readFileSync(u, "utf8"); let n = t; for (const [a, b] of Object.entries(same)) n = n.replaceAll(`"${a}"`, `"${b}"`); if (n !== t) { writeFileSync(u, n); return 1; } return 0; };
const dir = (d) => readdirSync(new URL(d, R)).filter((f) => f.endsWith(".json")).map((f) => d + f);
const changed = ["data/constituencies.json", "data/growth.json", "data/accused.json", "data/mpcases.json", "data/court.json", P + "pcs.json", ...dir(P + "c/"), ...dir(P + "seats/")].reduce((n, f) => n + swap(f), 0);
// ---------- 2. one person, two constituencies ----------
const con = new Map(J("data/constituencies.json").map((c) => [c.id, c])), DROP = new Set(["shri", "smt", "dr", "prof", "adv", "sri", "kumari"]);
const nm = (s) => (s.toLowerCase().replace(/\(.*?\)/g, " ").match(/[a-z]+/g) ?? []).filter((w) => !DROP.has(w)).sort().join(" ");
const near = (a, b, by) => a !== null && b !== null && (a === b || Math.abs(a - b) / Math.max(a, b) <= by);
const out = {}, won = {}, ask = [], G = {};
for (const f of dir(P + "c/")) { const pc = +f.match(/(\d+)\.json/)[1]; for (const [y, L] of Object.entries(J(f))) L.forEach((c, i) => ((G[y] ??= new Map()).get(`${nm(c[0])}|${c[1]}`) ?? G[y].set(`${nm(c[0])}|${c[1]}`, []).get(`${nm(c[0])}|${c[1]}`)).push({ pc, i, c })); }
for (const [y, M] of Object.entries(G)) for (const L of M.values()) {
  if (L.length < 2) continue;
  // the same name and party is not enough. (In one state, a party candidate with the same name and age is one person even if the declared assets differ.)
  // The age must match too, and the declared assets must be close: the two affidavits are sworn days apart
  const one = (a, b) => (a.c[11] && a.c[11] === b.c[11]) || (a.c[2] !== null && b.c[2] !== null && Math.abs(a.c[2] - b.c[2]) <= (a.c[1] === "IND" ? 0 : 1) && (near(a.c[7], b.c[7], a.c[1] === "IND" ? 0.02 : 0.2) || (a.c[1] !== "IND" && con.get(a.pc).s === con.get(b.pc).s)));
  for (const a of L) for (const b of L) if (a.pc < b.pc && a.c[1] !== "IND" && a.c[2] !== null && a.c[2] === b.c[2] && !one(a, b)) ask.push([+y, a.c[0], a.c[1], [con.get(a.pc).n, con.get(b.pc).n], "same name, party and age, but different assets and states: not joined"]);
  for (const a of L) {
    const m = L.filter((b) => b !== a && one(a, b));
    if (m.length > 1) { if (a === L[0]) ask.push([+y, a.c[0], a.c[1], [a, ...m].map((x) => con.get(x.pc).n), "more than two seats, which the law does not allow: they cannot all be one person"]); continue; }
    if (m.length === 1 && L.filter((b) => b !== m[0] && one(m[0], b)).length === 1) { const b = m[0], c = con.get(b.pc); ((out[y] ??= {})[a.pc] ??= {})[a.i] = [b.pc, c.n, c.s, b.c[4], b.c[10]]; if (a.c[10]) won[`${y}|${a.pc}`] = [b.pc, c.n, c.s, b.c[4], b.c[10]]; if (a.pc < b.pc && a.c[4] !== b.c[4]) ask.push([+y, a.c[0], a.c[1], [con.get(a.pc).n, c.n], `the two affidavits show ${a.c[4]} and ${b.c[4]} cases`]); }
  }
}
// ---------- 3. one record behind every view ----------
const nat = J(P + "here/national.json"), top = new Map(J("data/accused.json").top.map((t) => [t[0], t[7]])), term = new Map(J("data/people.json").flatMap((p) => { const t = p.e.find((e) => e.y === 2024); return t ? [[p.id, t]] : []; })); let fixed = 0;
for (const x of [...Object.values(nat.mp), nat.pm]) { const t = term.get(x.id); if (!t) continue; const v = top.get(x.id) ?? 0; if (x.c !== t.cases || x.s !== t.ser || x.v !== v) { Object.assign(x, { c: t.cases, s: t.ser, v }); fixed++; } }
if (fixed) { W(P + "here/national.json", nat); console.log(`My area: ${fixed} records brought in line with the report card`); }
W(P + "twice.json", out); W("data/twice.json", { won, ask });
const n = Object.fromEntries(Object.entries(out).map(([y, o]) => [y, Object.values(o).reduce((a, x) => a + Object.keys(x).length, 0) / 2]));
console.log(`People: ${old.length} records joined, ${changed} files updated. Stood in two seats:`, JSON.stringify(n), `| to look at: ${ask.length}`); for (const a of ask) console.log("  ", a[0], a[1], `(${a[2]})`, a[3].join(", ") + ":", a[4]);
