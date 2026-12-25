"use client";
import { useEffect, useMemo, useState } from "react";
type Row = { h: string; t: string; s: string; k: string; w: number };
let idx: Promise<Row[]> | null = null;
const norm = (s: string) => s.normalize("NFKD").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const slug = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
type PRow = [string, string, number, string, string, number[], number | null, number | null, number | null];
async function build(): Promise<Row[]> {
  const [pe, pc, lk, ml] = await Promise.all(["people", "pcs", "lookup", "mlaindex"].map((f) => fetch(`/data/${f}.json`).then((r) => r.json())));
  const out: Row[] = [];
  for (const p of pe as PRow[]) out.push({ h: `/politicians/${p[0]}/`, t: p[1], s: `${lk.parties[p[2]][0]}, ${p[3]}, elected ${[...new Set(p[5])].reverse().join(", ")}`, k: norm(`${p[1]} ${p[3]}`), w: p[5][0] });
  const st = new Set<string>();
  for (const c of Object.values(pc) as [string, string, string][]) { out.push({ h: `/constituencies/${c[2]}/`, t: c[0], s: `Constituency in ${c[1]}`, k: norm(`${c[0]} ${c[1]}`), w: 3000 }); st.add(c[1]); }
  for (const s of st) out.push({ h: `/states/${slug(s)}/`, t: s, s: "State or union territory", k: norm(s), w: 5000 });
  for (const p of lk.parties as [string, string][]) if (p[0] !== "IND" && p[0] !== "OTH") out.push({ h: `/parties/${slug(p[0])}/`, t: p[1], s: p[1] === p[0] ? "Party" : `Party, ${p[0]}`, k: norm(`${p[0]} ${p[1]}`), w: 4000 });
  for (const m of ml as [string, string, string, string, string, number][]) out.push({ h: `/mlas/?state=${m[2]}&seat=${m[3]}`, t: m[0], s: `MLA, ${m[1]}`, k: norm(`${m[0]} ${m[1]}`), w: 1000 });
  return out;
}
export default function Search({ limit = 8, sync = false, id = "q" }: { limit?: number; sync?: boolean; id?: string }) {
  const [q, setQ] = useState(""), [rows, setRows] = useState<Row[] | null>(null);
  const go = () => { idx ??= build(); idx.then(setRows); };
  useEffect(() => { if (sync) { const v = new URLSearchParams(location.search).get("q") ?? ""; setQ(v); go(); } }, [sync]); // eslint-disable-line react-hooks/set-state-in-effect
  const res = useMemo(() => {
    const t = norm(q).split(" ").filter(Boolean);
    if (!rows || !t.length || t.join("").length < 2) return [];
    return rows.map((r) => { const words = r.k.split(" "); let sc = 0; for (const x of t) { const e = words.some((w) => w === x), b = words.some((w) => w.startsWith(x)); if (e) sc += 4; else if (b) sc += 3; else if (r.k.includes(x) && x.length > 3) sc += 1; else return null; } if (norm(r.t).startsWith(t.join(" "))) sc += 3; return { r, sc }; }).filter((x): x is { r: Row; sc: number } => !!x).sort((a, b) => b.sc - a.sc || b.r.w - a.r.w || a.r.t.localeCompare(b.r.t));
  }, [q, rows]);
  return (
    <form action="/search/" role="search" onSubmit={(e) => { if (sync) e.preventDefault(); }}>
      <label htmlFor={id} className="soft">Name of an MP, MLA, constituency, state or party</label>
      <input id={id} name="q" className="in" style={{ height: 64, fontSize: 24, marginTop: 8 }} autoComplete="off" value={q} onFocus={go} onChange={(e) => { setQ(e.target.value); go(); }} placeholder="Try Varanasi" />
      <ul className="res" aria-live="polite">
        {res.slice(0, limit).map(({ r }) => <li key={r.h}><a href={r.h}><b>{r.t}</b><span className="soft">{r.s}</span></a></li>)}
        {q.length > 1 && rows && !res.length && <li style={{ padding: "18px 0" }}>No match for “{q}”. This record covers Lok Sabha winners from 2009, sitting MLAs, constituencies, states and parties. Try a shorter spelling.</li>}
        {res.length > limit && !sync && <li style={{ padding: "14px 0" }}><a href={`/search/?q=${encodeURIComponent(q)}`}>See all {res.length} results</a></li>}
      </ul>
    </form>
  );
}
