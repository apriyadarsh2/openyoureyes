"use client";
import { useState } from "react";
export type PRow = { k: string; n: string; c: string; href?: string; a: number; d: number | null; s: number | null; v?: number };
export type House = { id: string; t: string; who: string; rows: PRow[]; total: [number, number | null, number | null]; src: string; url?: string };
/** Three bars on one line: everyone, those who declared cases, those who declared serious cases. */
export default function PartyBars({ houses, more = 9 }: { houses: House[]; more?: number }) {
  const [h, setH] = useState(houses[0].id), [share, setShare] = useState(false), [all, setAll] = useState(false);
  const H = houses.find((x) => x.id === h)!, val = (r: PRow, k: "d" | "s") => (r[k] === null ? 0 : share ? r[k]! / r.a : r[k]!);
  const rows = [...H.rows].filter((r) => !share || r.a >= 4).sort((a, b) => val(b, "d") - val(a, "d") || val(b, "s") - val(a, "s")), max = share ? 1 : Math.max(...rows.map((r) => r.a));
  const pc = (x: number, a: number) => `${Math.round((x / a) * 100)}%`;
  return (
    <div className="pb">
      <div className="ctrls">
        <div className="seg" role="group" aria-label="House">{houses.map((x) => <button key={x.id} aria-pressed={x.id === h} onClick={() => { setH(x.id); setAll(false); }}>{x.t}</button>)}</div>
        <div className="seg" role="group" aria-label="Count or share"><button aria-pressed={!share} onClick={() => setShare(false)}>Number</button><button aria-pressed={share} onClick={() => setShare(true)}>Share</button></div>
      </div>
      <p className="key"><span style={{ "--c": "var(--none)" } as React.CSSProperties}>{H.who}</span>{H.total[1] !== null && <span style={{ "--c": "var(--ink)" } as React.CSSProperties}>Declared criminal cases</span>}<span style={{ "--c": "var(--red)" } as React.CSSProperties}>Declared serious cases</span></p>
      <ul className="pbars">
        {(all ? rows : rows.slice(0, more)).map((r) => (
          <li key={r.k}>
            <span className="nm">{r.href ? <a href={r.href}>{r.n}</a> : r.n}</span>
            <span className="tr" aria-hidden><i style={{ width: `${(share ? 1 : r.a / max) * 100}%`, background: "var(--none)" }} />{r.d !== null && <i style={{ width: `${(val(r, "d") / max) * 100}%`, background: "var(--ink)" }} />}{r.s !== null && <i style={{ width: `${(val(r, "s") / max) * 100}%`, background: "var(--red)" }} />}</span>
            <span className="tx">{r.d !== null ? <><b>{share ? pc(r.d, r.a) : r.d}</b> declared{r.s !== null && <>, <em>{share ? pc(r.s, r.a) : r.s} serious</em></>}</> : <em><b>{share ? pc(r.s!, r.a) : r.s}</b> serious</em>}<small>of {r.a}</small></span>
          </li>
        ))}
      </ul>
      {rows.length > more && <button className="link" onClick={() => setAll(!all)}>{all ? "Show fewer parties" : `Show all ${rows.length} parties`}</button>}
      <p className="src">Source: {H.url ? <a href={H.url}>{H.src}</a> : H.src}. {share ? "Share view leaves out parties with fewer than four members. " : ""}A declared case is an accusation, not a conviction.</p>
    </div>
  );
}
