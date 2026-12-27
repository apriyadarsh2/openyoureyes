"use client";
import { useEffect, useRef, useState } from "react";
import { courtOf, custodyOf } from "@/lib/court";
/** 543 seats scratched on a wall in fives. Each stroke is one seat. The wall is a picture; the button under it opens the same facts as a table. */
export type Mark = [string, string, string, string, number, number, number]; // id, name, party, seat, cases, serious, convicted
const STEP = [["all", "Seats won"], ["c", "Declared criminal cases"], ["s", "Declared serious cases"], ["v", "Declared a conviction"]] as const;
const IN: Record<string, (k: Mark) => boolean> = { all: () => true, c: (k) => k[4] > 0, s: (k) => k[5] > 0, v: (k) => k[6] > 0 };
const conviction = (k: Mark) => (!k[6] ? "None declared" : courtOf(k[0])?.head ?? custodyOf(k[0])?.head ?? (k[6] === 2 ? "Prison term declared" : k[6] === 3 ? "Declared. We do not hold the punishment" : "Fined or warned"));
export default function Tally({ marks, totals }: { marks: Mark[]; totals: number[] }) {
  const [m, setM] = useState<string>("c"), [tip, setTip] = useState<{ x: number; y: number; k: Mark } | null>(null), [near, setNear] = useState(false), [list, setList] = useState(false);
  const wall = useRef<HTMLDivElement>(null);
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "800px" }); io.observe(wall.current!); return () => io.disconnect(); }, []);
  const groups = Array.from({ length: Math.ceil(marks.length / 5) }, (_, i) => marks.slice(i * 5, i * 5 + 5)), rows = list ? marks.filter(IN[m]) : [];
  const j = (n: number) => (((n * 9301 + 49297) % 233280) / 233280 - 0.5);
  return (
    <div className="tally" data-mode={m}>
      <div className="steps" role="group" aria-label="Filter the 543 seats">
        {STEP.map(([k, t], i) => <button key={k} aria-pressed={m === k} onClick={() => setM(k)}><b>{totals[i]}</b><span>{t}</span></button>)}
      </div>
      <div className="wall" ref={wall} aria-hidden onPointerLeave={() => setTip(null)}>
        {groups.map((g, i) => (
          <svg key={i} viewBox="0 0 54 48">
            {near && g.map((k, n) => {
              const a = j(i * 7 + n * 13) * 3, b = j(i * 11 + n * 5) * 3;
              const d = n < 4 ? `M${9 + n * 10 + a} ${5 + b}Q${9 + n * 10 + b} 24 ${9 + n * 10 - a} ${43 - b}` : `M3 ${37 + b}Q27 ${24 + a} 51 ${10 + a}`;
              return <a key={k[0] + n} href={`/politicians/${k[0]}/`} tabIndex={-1} className={k[6] ? "v" : k[5] ? "s" : k[4] ? "c" : "n"} onPointerMove={(e) => setTip({ x: e.clientX, y: e.clientY, k })}><path d={d} className="hit" /><path d={d} /></a>;
            })}
          </svg>
        ))}
      </div>
      <button className="link" aria-expanded={list} aria-controls="tally-list" onClick={() => setList(!list)}>{list ? "Hide the table" : "Read this as a table"}</button>
      <div id="tally-list">{list && <>
        <p className="soft small" role="status">{rows.length} seats: {STEP.find(([k]) => k === m)![1].toLowerCase()}. As sworn in 2024.</p>
        <div className="tw" style={{ marginTop: 8, maxHeight: "70vh", overflowY: "auto" }} tabIndex={0} role="region" aria-label="Seats won in 2024"><table>
          <thead><tr><th scope="col">Winner</th><th scope="col">Party</th><th scope="col">Seat</th><th scope="col" className="n">Declared cases</th><th scope="col">Serious cases</th><th scope="col">Conviction</th></tr></thead>
          <tbody>{rows.map((k) => <tr key={k[0] + k[3]}><td><a href={`/politicians/${k[0]}/`}>{k[1]}</a></td><td>{k[2]}</td><td>{k[3]}</td><td className="n">{k[4]}</td><td>{k[5] ? "Yes" : "None declared"}</td><td>{conviction(k)}</td></tr>)}</tbody>
        </table></div></>}</div>
      {tip && <div className="tip" style={{ left: Math.min(tip.x + 16, innerWidth - 280), top: tip.y + 18 }}><b>{tip.k[1]}</b>{tip.k[2]}, {tip.k[3]}<br />{tip.k[4] ? `${tip.k[4]} declared ${tip.k[4] === 1 ? "case" : "cases"}${tip.k[5] ? `, serious charges` : ""}${tip.k[6] ? courtOf(tip.k[0]) ? `, and ${courtOf(tip.k[0])!.tip}` : custodyOf(tip.k[0]) ? `, and ${custodyOf(tip.k[0])!.tip}` : tip.k[6] === 3 ? ", and declared a conviction" : tip.k[6] === 2 ? ", and declared a prison term" : ", and was fined or warned in at least one" : ""}. Sworn in 2024` : "No declared cases"}</div>}
    </div>
  );
}
