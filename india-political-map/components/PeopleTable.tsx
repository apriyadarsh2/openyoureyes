"use client";
import { useEffect, useMemo, useState } from "react";
import { hits } from "@/lib/find";
type PRow = [string, string, number, string, string, number[], number | null, number | null, number | null];
type L = { parties: [string, string, string | null][] };
const money = (v: number | null) => (v === null || v === undefined ? "Not available" : v >= 1e7 ? `₹${(v / 1e7).toLocaleString("en-IN", { maximumFractionDigits: 2 })} cr` : `₹${(v / 1e5).toLocaleString("en-IN", { maximumFractionDigits: 2 })} lakh`);
const PAGE = 50;
/** also: the second seat of anyone who won two seats in their latest election. */
export default function PeopleTable({ also }: { also: Record<string, string> }) {
  const [d, setD] = useState<{ p: PRow[]; l: L } | null>(null);
  const [q, setQ] = useState(""), [st, setSt] = useState(""), [pa, setPa] = useState(""), [yr, setYr] = useState("2024"), [so, setSo] = useState<"n" | "c" | "a">("n"), [n, setN] = useState(PAGE), [err, setErr] = useState(false), [go, setGo] = useState(0);
  useEffect(() => { Promise.all(["people", "lookup"].map((f) => fetch(`/data/${f}.json`).then((r) => { if (!r.ok) throw 0; return r.json(); }))).then(([p, l]) => { setD({ p, l }); setErr(false); }).catch(() => setErr(true)); }, [go]);
  const rows = useMemo(() => {
    if (!d) return [];
    const r = d.p.filter((p) => (!yr || p[5][0] === +yr) && (!st || p[4] === st) && (!pa || String(p[2]) === pa) && hits(q, p[1], p[3], also[p[0]] ?? ""));
    if (so === "c") r.sort((a, b) => (b[6] ?? -1) - (a[6] ?? -1)); else if (so === "a") r.sort((a, b) => (b[8] ?? -1) - (a[8] ?? -1)); else r.sort((a, b) => a[1].localeCompare(b[1]));
    return r;
  }, [d, q, st, pa, yr, so, also]);
  const sts = useMemo(() => [...new Set(d?.p.map((p) => p[4]))].sort(), [d]);
  const pas = useMemo(() => { const m = new Map<number, number>(); d?.p.forEach((p) => m.set(p[2], (m.get(p[2]) ?? 0) + 1)); return [...m].sort((a, b) => b[1] - a[1]).map((x) => x[0]); }, [d]);
  const reset = () => setN(PAGE);
  return (
    <>
      <div className="ctrls">
        <label style={{ flex: "1 1 240px" }}><span className="small soft">Name or constituency</span><input id="pf-q" className="in" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} /></label>
        <label><span className="small soft" style={{ display: "block" }}>Last elected</span><select id="pf-y" className="in" value={yr} onChange={(e) => { setYr(e.target.value); reset(); }}><option value="">Any year</option>{[2024, 2019, 2014, 2009].map((y) => <option key={y}>{y}</option>)}</select></label>
        <label><span className="small soft" style={{ display: "block" }}>State</span><select id="pf-s" className="in" value={st} onChange={(e) => { setSt(e.target.value); reset(); }}><option value="">All states</option>{sts.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label><span className="small soft" style={{ display: "block" }}>Party</span><select id="pf-p" className="in" value={pa} onChange={(e) => { setPa(e.target.value); reset(); }}><option value="">All parties</option>{pas.map((p) => <option key={p} value={p}>{d!.l.parties[p][0]}</option>)}</select></label>
      </div>
      <p className="small soft" style={{ marginTop: 20 }} aria-live="polite">{d ? `${rows.length.toLocaleString("en-IN")} people. Figures are from the latest election each person won.` : err ? "" : "Loading the record"}</p>
      {err && <div className="note" role="alert">The list did not load. Check your connection. <button className="link" style={{ marginTop: 0 }} onClick={() => { setErr(false); setGo(go + 1); }}>Try again</button></div>}
      <div className="tw" style={{ marginTop: 8, minHeight: 600 }}><table>
        <thead><tr><th><button onClick={() => setSo("n")}>Name</button></th><th>Party</th><th>Constituency</th><th className="n"><button onClick={() => setSo("c")}>Declared cases</button></th><th className="n"><button onClick={() => setSo("a")}>Declared assets</button></th></tr></thead>
        <tbody>{rows.slice(0, n).map((p) => <tr key={p[0]}><td><a href={`/politicians/${p[0]}/`}>{p[1]}</a></td><td><span className="chip" style={{ "--c": d!.l.parties[p[2]][2] ?? "#8a8a8a" } as React.CSSProperties}>{d!.l.parties[p[2]][0]}</span></td><td>{p[3]}{also[p[0]] && ` and ${also[p[0]]}`}, <span className="soft">{p[4]}</span></td><td className="n">{p[6] ?? "Not available"}</td><td className="n">{money(p[8])}</td></tr>)}</tbody>
      </table></div>
      {rows.length > n && <button className="btn" style={{ marginTop: 28 }} onClick={() => setN(n + 100)}>Show 100 more</button>}
    </>
  );
}
