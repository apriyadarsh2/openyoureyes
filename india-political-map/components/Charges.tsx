"use client";
import { useState } from "react";
export type CRow = { k: string; n: string; href?: string; a: number; o: Record<string, number> };
export default function Charges({ offences, sets }: { offences: [string, string][]; sets: { id: string; t: string; who: string; rows: CRow[]; total: Record<string, number>; n: number }[] }) {
  const [s, setS] = useState(sets[0].id), [o, setO] = useState("riot");
  const S = sets.find((x) => x.id === s)!, rows = [...S.rows].sort((a, b) => b.o[o] - a.o[o] || b.o[o] / b.a - a.o[o] / a.a).filter((r) => offences.some(([k]) => r.o[k])).slice(0, 12), mx = Object.fromEntries(offences.map(([k]) => [k, Math.max(1, ...S.rows.map((r) => r.o[k]))]));
  return (
    <div className="charges">
      <div className="ctrls"><div className="seg" role="group" aria-label="Who">{sets.map((x) => <button key={x.id} aria-pressed={x.id === s} onClick={() => setS(x.id)}>{x.t}</button>)}</div></div>
      <div className="tw"><table className="grid">
        <thead><tr><th scope="col">People who declared a case</th>{offences.map(([k, n]) => <th key={k} scope="col" className="n" aria-sort={k === o ? "descending" : undefined}><button onClick={() => setO(k)}>{n}</button></th>)}</tr></thead>
        <tbody>
          <tr className="sum"><th scope="row">All parties<small>{S.n.toLocaleString("en-IN")} {S.who}</small></th>{offences.map(([k]) => <td key={k} className="n">{S.total[k]}</td>)}</tr>
          {rows.map((r) => <tr key={r.k}><th scope="row">{r.href ? <a href={r.href}>{r.n}</a> : r.n}<small>{r.a} {S.who}</small></th>{offences.map(([k]) => { const v = r.o[k], h = v / mx[k]; return <td key={k} className="n" style={v ? { background: `color-mix(in srgb, var(--red) ${Math.round(14 + h * 86)}%, var(--paper))`, color: h > 0.42 ? "#fff" : "var(--ink)" } : undefined}>{v || <span className="soft">0</span>}</td>; })}</tr>)}
        </tbody>
      </table></div>
    </div>
  );
}
