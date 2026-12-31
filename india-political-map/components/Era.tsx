"use client";
import { useEffect, useRef, useState } from "react";
export type Pm = [string, string, number, number, string];   // name, party, from, to, colour
/** One series on the same 1951 to 2026 line every time, with a strip that names the Prime Minister. */
export default function Era({ pts, pms, unit = "", pre = "", dec = 1, h = 300, bars = false, dots = false, c = "#fff", label, fiscal = false }: { pts: [number, number][]; pms: Pm[]; unit?: string; pre?: string; dec?: number; h?: number; bars?: boolean; dots?: boolean; c?: string; label: string; fiscal?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(720), [hov, setHov] = useState<number | null>(null);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  const A = 1951, B = 2027, vs = pts.map((p) => p[1]), rawMax = Math.max(...vs), rawMin = Math.min(0, ...vs);
  const mag = Math.pow(10, Math.floor(Math.log10((rawMax - rawMin) / 4 || 1))), st = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => (rawMax - rawMin) / k <= 4.6)!;
  const lo = Math.floor(rawMin / st) * st, hi = Math.ceil(rawMax / st) * st, f = (v: number) => `${v < 0 ? "−" : ""}${pre}${Math.abs(v).toLocaleString("en-IN", { maximumFractionDigits: dec })}${unit}`;
  const L = Math.max(f(hi).length, f(lo + st).length) * 7.4 + 10, R = 6, T = 40, D = 26, X = (y: number) => L + ((y - A) / (B - A)) * (w - L - R), Y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (h - T - D);
  const run = pms.map((p) => [p[0], p[1], Math.max(A, p[2]), Math.min(B, p[3]), p[4]] as Pm), at = (y: number) => run.filter((p) => p[2] < y + 1 && p[3] > y).map((p) => p[0]).filter((n, i, a) => a.indexOf(n) === i).join(", then ");
  const yr = (y: number) => (fiscal ? `${y}-${String((y + 1) % 100).padStart(2, "0")}` : `${y}`), near = (x: number) => { const y = A + ((x - L) / (w - L - R)) * (B - A) - 0.5; return pts.reduce((b, p, i) => (Math.abs(p[0] - y) < Math.abs(pts[b][0] - y) ? i : b), 0); };
  const bw = Math.max(1.5, ((w - L - R) / (B - A)) * 0.72), H = hov === null ? null : pts[hov], cx = (y: number) => X(y + 0.5);
  return (
    <div className="chart era" ref={ref}>
      <svg height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} tabIndex={0} onPointerMove={(e) => setHov(near(e.clientX - e.currentTarget.getBoundingClientRect().left))} onPointerLeave={() => setHov(null)} onBlur={() => setHov(null)}
        onKeyDown={(e) => { if (e.key === "ArrowRight") setHov((k) => Math.min(pts.length - 1, (k ?? -1) + 1)); if (e.key === "ArrowLeft") setHov((k) => Math.max(0, (k ?? pts.length) - 1)); }}>
        {run.map((p, i) => { const a = X(p[2]), b = X(p[3]), t = /Gandhi|Manmohan/.test(p[0]) ? p[0].split(" ")[0] : p[0].split(" ").at(-1)!, fit = b - a > t.length * 7.2 + 4; return <g key={i}><rect x={a} y={T} width={Math.max(0, b - a)} height={h - T - D} fill={i % 2 ? "transparent" : "#ffffff0d"} /><rect x={a + 0.5} y={22} width={Math.max(1, b - a - 1)} height={6} fill={p[4]} />{fit && <text x={(a + b) / 2} y={14} textAnchor="middle" style={{ fontSize: 13 }}>{t}</text>}</g>; })}
        {Array.from({ length: Math.round((hi - lo) / st) + 1 }, (_, i) => lo + i * st).map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke={Math.abs(v) < st / 100 ? "currentColor" : "var(--line)"} /><text x={L - 8} y={Y(v) + 5} textAnchor="end">{f(v)}</text></g>)}
        {[1951, 1960, 1970, 1980, 1990, 2000, 2010, 2020].filter((y) => (w > 520 ? w > 700 || y !== 1960 : y === 1951 || (y % 20 === 0 && y > 1960))).map((y) => <text key={y} x={y === 1951 ? L : cx(y)} y={h - 5} textAnchor={y === 1951 ? "start" : "middle"}>{y}</text>)}
        {bars ? pts.map((p, i) => <rect key={p[0]} x={cx(p[0]) - bw / 2} width={bw} y={Math.min(Y(p[1]), Y(0))} height={Math.max(1, Math.abs(Y(p[1]) - Y(0)))} fill={p[1] < 0 ? "var(--redt)" : c} opacity={hov === null || hov === i ? 1 : 0.45} />)
          : <path d={pts.map((p, i) => `${i ? "L" : "M"}${cx(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("")} fill="none" stroke={c} strokeWidth={dots ? 1.5 : 2.5} strokeLinejoin="round" strokeDasharray={dots ? "3 4" : undefined} />}
        {dots && pts.map((p) => <circle key={p[0]} cx={cx(p[0])} cy={Y(p[1])} r="4" fill={c} />)}
        {H && !bars && <g><line x1={cx(H[0])} x2={cx(H[0])} y1={T} y2={h - D} stroke="currentColor" /><circle cx={cx(H[0])} cy={Y(H[1])} r="5" fill={c} stroke="var(--paper)" strokeWidth="2" /></g>}
      </svg>
      {H && <div className="tip" style={{ position: "absolute", left: Math.min(Math.max(0, cx(H[0]) + 10), Math.max(0, w - 190)), top: T }}><b>{yr(H[0])}: {f(H[1])}</b>{at(H[0])}</div>}
    </div>
  );
}
