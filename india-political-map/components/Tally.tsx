"use client";
import { useState } from "react";
import { courtOf } from "@/lib/court";
/** 543 MPs scratched on a wall in fives, like days in a cell. Each stroke is one person. */
export type Mark = [string, string, string, string, number, number, number]; // id, name, party, seat, cases, serious, convicted
const STEP = [["all", "Elected"], ["c", "Declared criminal cases"], ["s", "Declared serious cases"], ["v", "Declared a conviction"]] as const;
export default function Tally({ marks, totals }: { marks: Mark[]; totals: number[] }) {
  const [m, setM] = useState<string>("c"), [tip, setTip] = useState<{ x: number; y: number; k: Mark } | null>(null);
  const groups = Array.from({ length: Math.ceil(marks.length / 5) }, (_, i) => marks.slice(i * 5, i * 5 + 5));
  const j = (n: number) => (((n * 9301 + 49297) % 233280) / 233280 - 0.5);
  return (
    <div className="tally" data-mode={m}>
      <div className="steps" role="group" aria-label="Filter the 543 MPs">
        {STEP.map(([k, t], i) => <button key={k} aria-pressed={m === k} onClick={() => setM(k)}><b>{totals[i]}</b><span>{t}</span></button>)}
      </div>
      <div className="wall" onPointerLeave={() => setTip(null)}>
        {groups.map((g, i) => (
          <svg key={i} viewBox="0 0 54 48" aria-hidden>
            {g.map((k, n) => {
              const a = j(i * 7 + n * 13) * 3, b = j(i * 11 + n * 5) * 3;
              const d = n < 4 ? `M${9 + n * 10 + a} ${5 + b}Q${9 + n * 10 + b} 24 ${9 + n * 10 - a} ${43 - b}` : `M3 ${37 + b}Q27 ${24 + a} 51 ${10 + a}`;
              return <a key={k[0] + n} href={`/politicians/${k[0]}/`} tabIndex={-1} className={k[6] ? "v" : k[5] ? "s" : k[4] ? "c" : "n"} onPointerMove={(e) => setTip({ x: e.clientX, y: e.clientY, k })}><path d={d} className="hit" /><path d={d} /></a>;
            })}
          </svg>
        ))}
      </div>
      {tip && <div className="tip" style={{ left: Math.min(tip.x + 16, innerWidth - 280), top: tip.y + 18 }}><b>{tip.k[1]}</b>{tip.k[2]}, {tip.k[3]}<br />{tip.k[4] ? `${tip.k[4]} declared ${tip.k[4] === 1 ? "case" : "cases"}${tip.k[5] ? `, serious charges` : ""}${tip.k[6] ? courtOf(tip.k[0]) ? `, and ${courtOf(tip.k[0])!.tip}` : tip.k[6] === 2 ? ", and declared a prison term" : ", and was fined or warned in at least one" : ""}` : "No declared cases"}</div>}
    </div>
  );
}
