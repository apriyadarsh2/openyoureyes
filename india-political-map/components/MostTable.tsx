"use client";
import { useMemo, useState } from "react";
import { courtOf, stands } from "@/lib/court";
import type { Top } from "@/lib/record";
type S = { id: number; n: string; s: string; h: string; a: number; c: number; x: number; v: number; t: number };
export default function MostTable({ mps, seats, offence }: { mps: Top[]; seats: S[]; offence: Record<string, string> }) {
  const [m, setM] = useState<"mp" | "seat">("mp"), [st, setSt] = useState(""), [of, setOf] = useState(""), [n, setN] = useState(15);
  const states = useMemo(() => [...new Set(seats.map((s) => s.s))].sort(), [seats]);
  const A = useMemo(() => mps.filter((r) => (!st || r[4] === st) && (!of || (of === "conv" ? r[7] : of === "jail" ? r[9] : r[8].includes(of)))), [mps, st, of]);
  const B = useMemo(() => seats.filter((r) => !st || r.s === st).sort((a, b) => b.c - a.c || b.x - a.x || b.t - a.t), [seats, st]);
  const len = m === "mp" ? A.length : B.length;
  return (<>
    <div className="ctrls">
      <div className="seg" role="group" aria-label="List">{([["mp", "MPs"], ["seat", "Constituencies"]] as const).map(([k, t]) => <button key={k} aria-pressed={m === k} onClick={() => { setM(k); setN(15); }}>{t}</button>)}</div>
      <select className="in" aria-label="State" value={st} onChange={(e) => { setSt(e.target.value); setN(15); }}><option value="">All states</option>{states.map((s) => <option key={s}>{s}</option>)}</select>
      {m === "mp" && <select className="in" aria-label="Type of case" value={of} onChange={(e) => { setOf(e.target.value); setN(15); }}><option value="">Any type</option><option value="conv">Any conviction</option><option value="jail">Prison term</option>{Object.entries(offence).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>}
    </div>
    <p className="soft small" style={{ marginTop: 18 }} aria-live="polite">{len} {m === "mp" ? "MPs with declared cases, most cases first" : "constituencies, most candidates with declared cases first"}</p>
    <div className="tw" style={{ marginTop: 6 }}>{m === "mp"
      ? <table><thead><tr><th>MP</th><th>Seat</th><th className="n">Cases</th><th>Types of case declared</th></tr></thead><tbody>{A.slice(0, n).map((r) => <tr key={r[0] + r[3]}><td><a href={`/politicians/${r[0]}/`}><b>{r[1]}</b></a><br /><span className="soft">{r[2]}</span></td><td>{r[3]}, <span className="soft">{r[4]}</span></td><td className="n"><b className="red">{r[5]}</b></td><td>{r[8].map((k) => offence[k]).join(", ") || <span className="soft">Other offences</span>}{r[7] ? (() => { const c = courtOf(r[0]); return <b className={`tag${(c ? stands(c) : r[9]) ? " red" : ""}`} style={{ whiteSpace: "normal" }}>{c ? (c.k === "cleared" ? "Conviction set aside" : c.k === "stayed" ? "Conviction paused by court" : c.head) : r[9] ? "Prison term declared" : "Fined or warned"}</b>; })() : null}</td></tr>)}</tbody></table>
      : <table><thead><tr><th>Constituency</th><th className="n">Stood</th><th className="n">Declared cases</th><th className="n">Serious</th><th className="n">Declared a conviction</th><th><span className="sr">Compare</span></th></tr></thead><tbody>{B.slice(0, n).map((r) => <tr key={r.id}><td><a href={r.h}><b>{r.n}</b></a>, <span className="soft">{r.s}</span></td><td className="n">{r.a}</td><td className="n"><b className="red">{r.c}</b></td><td className="n">{r.x}</td><td className="n">{r.v}</td><td className="n"><a href={`/compare/?seat=${r.id}`}>Compare them</a></td></tr>)}</tbody></table>}</div>
    {!len && <p style={{ marginTop: 18 }}>No MP matches both filters.</p>}
    {len > n && <button className="link" onClick={() => setN(n + 50)}>Show more</button>}
  </>);
}
