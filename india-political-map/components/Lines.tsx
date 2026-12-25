"use client";
import { useEffect, useRef, useState } from "react";
export type Series = { name: string; c: string; v: (number | null)[]; w?: number };

/** Line chart with one axis, direct end labels and a crosshair readout. */
export default function Lines({ xs, series, unit = "", pre = "", h = 340, dec = 1, zero = true, label }: { xs: (string | number)[]; series: Series[]; unit?: string; pre?: string; h?: number; dec?: number; zero?: boolean; label: string }) {
  const ref = useRef<HTMLDivElement>(null), [w, setW] = useState(720), [hov, setHov] = useState<number | null>(null);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  const all = series.flatMap((s) => s.v.filter((v): v is number => v !== null && v !== undefined));
  const rawMax = Math.max(...all), rawMin = zero ? Math.min(0, ...all) : Math.min(...all);
  const mag = Math.pow(10, Math.floor(Math.log10((rawMax - rawMin) / 4 || 1))), st = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => (rawMax - rawMin) / k <= 4.6)!;
  const lo = Math.floor(rawMin / st) * st, hi = Math.ceil(rawMax / st) * st;
  const longest = Math.max(...series.map((s) => s.name.length)), R = series.length > 1 ? Math.min(w * 0.3, longest * 7.4 + 16) : 20, T = 12, B = 28;
  const f = (v: number) => `${pre}${v.toLocaleString("en-IN", { maximumFractionDigits: dec })}${unit}`;
  const L = Math.max(f(hi).length, f(lo + st).length) * 7.6 + 12;
  const X = (i: number) => L + (i * (w - L - R)) / (xs.length - 1), Y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (h - T - B);
  const ends = series.map((s, i) => { let k = s.v.length - 1; while (k > 0 && s.v[k] == null) k--; return { i, y: Y(s.v[k] ?? 0), k }; }).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 17) ends[i].y = ends[i - 1].y + 17;
  const every = Math.ceil((xs.length * 52) / (w - L - R));
  return (
    <div className="chart" ref={ref}>
      <svg height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} tabIndex={0}
        onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setHov(Math.max(0, Math.min(xs.length - 1, Math.round(((e.clientX - b.left - L) / (w - L - R)) * (xs.length - 1))))); }} onPointerLeave={() => setHov(null)}
        onKeyDown={(e) => { if (e.key === "ArrowRight") setHov((k) => Math.min(xs.length - 1, (k ?? -1) + 1)); if (e.key === "ArrowLeft") setHov((k) => Math.max(0, (k ?? xs.length) - 1)); }} onBlur={() => setHov(null)}>
        {Array.from({ length: Math.round((hi - lo) / st) + 1 }, (_, i) => lo + i * st).map((v) => <g key={v}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke={v === 0 ? "currentColor" : "var(--line)"} strokeWidth="1" /><text x={L - 10} y={Y(v) + 5} textAnchor="end">{f(v)}</text></g>)}
        {xs.map((x, i) => (xs.length - 1 - i) % every === 0 && <text key={i} x={X(i)} y={h - 6} textAnchor="middle">{x}</text>)}
        {series.map((s) => { let d = "", on = false; s.v.forEach((v, i) => { if (v == null) on = false; else { d += `${on ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`; on = true; } }); return <path key={s.name} d={d} fill="none" stroke={s.c} strokeWidth={s.w ?? 2.5} strokeLinejoin="round" strokeLinecap="round" />; })}
        {hov === null && ends.map((e) => <circle key={e.i} cx={X(e.k)} cy={Y(series[e.i].v[e.k] ?? 0)} r="4" fill={series[e.i].c} />)}
        {series.length > 1 && ends.map((e) => <text key={e.i} x={X(xs.length - 1) + 12} y={e.y + 5} style={{ fill: "currentColor" }}>{series[e.i].name}</text>)}
        {hov !== null && <g><line x1={X(hov)} x2={X(hov)} y1={T} y2={h - B} stroke="currentColor" strokeWidth="1" />{series.map((s) => s.v[hov] != null && <circle key={s.name} cx={X(hov)} cy={Y(s.v[hov]!)} r="5" fill={s.c} stroke="var(--paper)" strokeWidth="2" />)}</g>}
      </svg>
      {hov !== null && <div className="tip" style={{ position: "absolute", left: Math.min(Math.max(0, X(hov) + 12), w - 210), top: 0 }}><b>{xs[hov]}</b>{series.filter((s) => s.v[hov] != null).sort((a, b) => b.v[hov]! - a.v[hov]!).map((s) => <div key={s.name}>{series.length > 1 ? `${s.name}: ` : ""}{f(s.v[hov]!)}</div>)}</div>}
    </div>
  );
}
