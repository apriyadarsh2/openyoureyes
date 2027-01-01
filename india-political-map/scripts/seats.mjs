// Runs before each build. One record of who holds a seat now, for every seat where the last election or ADR's report no longer tells the whole story.
// It joins the official lists the daily job reads (national.json, states.json) with data/seat-status.json and writes public/data/current.json.
// Search, the MLA page, My area, the seat pages and the directory all read that one file, so they cannot disagree.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const R = new URL("../", import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f, R), "utf8"));
/** states: here/states.json. mla: { state: file }. other: data/assembly-sources.json. nat: here/national.json. st: data/seat-status.json. Kept free of files, so that scripts/test-release.mjs can feed it cases. */
/** Some official pages print a name in one case or repeat the party’s letters. */
const tidy = (s) => (s === s.toUpperCase() || /^[a-z]/.test(s) ? s.toLowerCase().replace(/(^|[\s.(-])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : s), party = (s) => tidy(s.replace(/\s*\([A-Z()]+\)\s*$/, ""));
/** Same person? One full word of the name must be the same in both, so that a paper never moves to the next MLA. */
const words = (s) => (s ?? "").toLowerCase().match(/[a-z]{4,}/g) ?? [], same = (a, b) => words(a).some((w) => words(b).includes(w));
export function current({ states, mla, other, nat, st, papers = {} }) {
  const ac = {}, ls = {}, warn = [];
  for (const [s, f] of Object.entries(mla)) {
    const nv = states[s]?.nv ?? {}, vac = new Map(f.vac.map((v) => [v[0], v])), has = new Map(f.seats.map((r) => [r[0], r]));
    for (const id of new Set([...vac.keys(), ...Object.keys(nv), ...Object.keys(st.ac).filter((k) => k.startsWith(s + "/")).map((k) => k.slice(s.length + 1))])) {
      const x = st.ac[`${s}/${id}`], house = nv[id], old = vac.get(id), row = has.get(id), last = x?.k === "vacant" ? x.n : old?.[2] ?? row?.[3];
      if (house) {      // the assembly's own site names someone: that is newer than any note about an empty seat
        if (x?.k === "vacant") warn.push(`${s}/${id}: data/seat-status.json says empty, the assembly names ${house}. Remove the line`);
        ac[`${s}/${id}`] = { k: "changed", n: house, was: row?.[3] ?? last, ...(x?.k === "changed" ? { n: x.n, p: x.p, on: x.on, t: x.why, src: x.src } : {}) };
      } else if (x?.k === "changed") ac[`${s}/${id}`] = { k: "changed", n: x.n, p: x.p, was: x.was, on: x.on, t: x.why, src: x.src };
      else if (x || old || house === "") ac[`${s}/${id}`] = { k: "vacant", n: last, ...(x ? { why: x.why, on: x.on, src: x.src } : old?.[5] ? { t: old[4], src: ["Source", old[5]] } : {}), ...(house === "" ? { house: 1 } : {}) };
    }
    for (const [id, [n, p]] of Object.entries(states[s]?.nm ?? {})) if (!has.has(id) && !vac.has(id)) ac[`${s}/${id}`] ??= { k: "nopaper", n: tidy(n), t: party(p), by: "Named by the state assembly’s own site" };
  }
  for (const [k, o] of Object.entries(other)) { const [s, id] = k.split("/"); if (!mla[s]?.seats.some((r) => r[0] === id) && !mla[s]?.vac.some((v) => v[0] === id)) ac[k] ??= { k: "nopaper", n: o.n, by: o.source, src: ["Source", o.u] }; }
  // papers that we read ourselves, for MLAs who are not in ADR's report (data/mla-papers.json)
  for (const [k, w] of Object.entries(papers)) {
    if (ac[k]?.k === "nopaper" && same(ac[k].n, w.n)) ac[k].w = { n: w.n, p: w.p, c: w.c, v: w.v, y: w.y, ...(w.s ? { s: w.s } : {}), ...(w.u ? { u: w.u } : {}) };
    else warn.push(`${k}: data/mla-papers.json has a paper of ${w.n}, but ${ac[k] ? `the seat is now with ${ac[k].n}` : "ADR has this seat"}. Remove the line`);
  }
  for (const [pc, m] of Object.entries(nat.mp)) {
    const x = st.ls[pc];
    if (m.vac) ls[pc] = { k: "vacant", t: m.vac, ...(x?.k === "vacant" ? { n: x.n, why: x.why, on: x.on, src: x.src } : {}) };
    else if (!m.id) ls[pc] = { k: "member", n: m.n, p: m.p, ...(x?.k === "member" ? { on: x.on, was: x.was, why: x.why, src: x.src } : {}) };
    else if (x) warn.push(`Lok Sabha seat ${pc}: has a line in data/seat-status.json, but Parliament’s list shows the member elected in 2024`);
  }
  return { out: { asof: st.asof, house: nat.asof, ac: Object.fromEntries(Object.entries(ac).sort(([a], [b]) => a.localeCompare(b))), ls }, warn };
}
export const load = () => ({ states: J("public/data/here/states.json").st, mla: Object.fromEntries(readdirSync(new URL("public/data/m/", R)).filter((f) => f.endsWith(".json") && f !== "index.json").map((f) => [f.slice(0, -5), J("public/data/m/" + f)])), other: J("data/assembly-sources.json"), nat: J("public/data/here/national.json"), st: J("data/seat-status.json"), papers: J("data/mla-papers.json").ac });
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const { out, warn } = current(load()), n = (o, k) => Object.values(o).filter((x) => x.k === k).length;
  writeFileSync(new URL("public/data/current.json", R), JSON.stringify(out));
  console.log(`Seats now: ${n(out.ac, "vacant")} assembly seats empty, ${n(out.ac, "changed")} held by someone else, ${n(out.ac, "nopaper")} not in ADR’s report, ${Object.values(out.ac).filter((x) => x.w).length} of them with a paper that we read; Lok Sabha: ${n(out.ls, "vacant")} empty, ${n(out.ls, "member")} elected later`);
  for (const w of warn) console.log("  to look at:", w);
}
