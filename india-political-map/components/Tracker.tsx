"use client";
import { useEffect, useState } from "react";
import type { Pledge, St } from "@/lib/union";
const SEARCHED = "30 December 2026";      // the last day we looked for proof of the promises that have none
type T = { y: string; gov: string; rows: Pledge[] };
/** Every promise of one government at a time, with two filters. */
export default function Tracker({ terms, label, sector, order }: { terms: T[]; label: Record<St, string>; sector: Record<string, string>; order: St[] }) {
  const [y, setY] = useState(terms[1].y), [st, setSt] = useState<St | "">(""), [se, setSe] = useState(""), [n, setN] = useState(12);
  useEffect(() => { const go = () => { const k = location.hash.slice(2); if (terms.some((t) => t.y === k)) { setY(k); setSt(""); setSe(""); setN(12); document.getElementById("list")?.scrollIntoView(); } }; go(); addEventListener("hashchange", go); return () => removeEventListener("hashchange", go); }, [terms]);
  const t = terms.find((x) => x.y === y)!, of = t.rows.filter((r) => !se || r.s === se), all = [...order, "vague" as St].filter((k) => t.rows.some((r) => r.st === k)), rows = of.filter((r) => !st || r.st === st);
  return (<>
    <div className="ctrls"><div className="seg" role="group" aria-label="Government elected in">{terms.map((x) => <button key={x.y} aria-pressed={x.y === y} onClick={() => { setY(x.y); setSt(""); setSe(""); setN(12); }}>{x.y}</button>)}</div>
      <select className="in" aria-label="Subject" value={se} onChange={(e) => { setSe(e.target.value); setN(12); }}><option value="">All subjects</option>{Object.entries(sector).filter(([k]) => t.rows.some((r) => r.s === k)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
    <div className="stf" role="group" aria-label="Result"><button aria-pressed={!st} onClick={() => { setSt(""); setN(12); }}>All <b>{of.length}</b></button>{all.map((k) => <button key={k} className={`k-${k}`} aria-pressed={st === k} onClick={() => { setSt(k); setN(12); }}>{label[k]} <b>{of.filter((r) => r.st === k).length}</b></button>)}</div>
    <ul className="pl">{rows.slice(0, n).map((r) => <li key={r.n} className={`k-${r.st}`}><b className="mark">{label[r.st]}</b><div><h3>{r.t}</h3><p>{r.what}</p><p className="src">{sector[r.s]}. {/^\d/.test(r.due) ? `Due ${r.due}. ` : r.due === "No date" ? "No date was given. " : `Due: ${r.due.toLowerCase()}. `}{r.url ? <><a href={r.url}>{r.os}</a>{r.at && <> ({r.at})</>}</> : r.st === "vague" ? "No source, because the promise names nothing that can be checked" : `No source found. Last searched on ${SEARCHED}`}{r.ai && <>. <a href={r.ai}>Audit India’s check</a></>}</p></div></li>)}</ul>
    {!rows.length && <p style={{ marginTop: 24 }}>No promise matches both filters.</p>}
    {rows.length > n && <button className="link" onClick={() => setN(999)}>Show all {rows.length}</button>}
  </>);
}
