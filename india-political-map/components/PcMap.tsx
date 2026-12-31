"use client";
import { seatLabel } from "@/lib/pc";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

type M = { w: number; h: number; pc: Record<string, string>; st: Record<string, string> };
type V = [number, number | null, number | null, number | null, string, string];
type P = Record<string, [string, string, string, Record<string, V>]>;
type L = { parties: [string, string, string | null][]; states: string[] };
const MODES = [["party", "Party"], ["cases", "Declared cases"], ["tot", "Declared assets"]] as const;
type Mode = (typeof MODES)[number][0];
const CASE = [[0, "None", "#2b2b2b"], [1, "1", "#5a2226"], [2, "2 to 4", "#8f1d24"], [5, "5 to 9", "#c9202b"], [10, "10 or more", "#ff6b70"]] as const;
const TOT = [[0, "Under ₹1 crore", "#2b2b2b"], [1e7, "₹1 to 5 crore", "#5a2226"], [5e7, "₹5 to 20 crore", "#8f1d24"], [2e8, "₹20 to 100 crore", "#c9202b"], [1e9, "Over ₹100 crore", "#ff6b70"]] as const;
const step = (s: readonly (readonly [number, string, string])[], v: number | null) => (v === null || v === undefined ? "#161616" : [...s].reverse().find((x) => v >= x[0])![2]);
const money = (v: number | null) => (v === null || v === undefined ? "assets not available" : v >= 1e7 ? `₹${(v / 1e7).toFixed(2)} crore` : `₹${(v / 1e5).toFixed(2)} lakh`);

export default function PcMap({ state, start = "party", fixedYear }: { state?: string; start?: Mode; fixedYear?: string }) {
  const [d, setD] = useState<{ m: M; p: P; l: L } | null>(null);
  const [mode, setMode] = useState<Mode>(start);
  const [yr, setYr] = useState(fixedYear ?? "2024");
  const [tip, setTip] = useState<{ x: number; y: number; id: string } | null>(null), [at, setAt] = useState(0), [err, setErr] = useState(false), [go, setGo] = useState(0);
  const box = useRef<SVGSVGElement>(null);
  useEffect(() => { Promise.all(["map", "pcs", "lookup"].map((f) => fetch(`/data/${f}.json`).then((r) => { if (!r.ok) throw 0; return r.json(); }))).then(([m, p, l]) => { setD({ m, p, l }); setErr(false); }).catch(() => setErr(true)); }, [go]);
  const ids = useMemo(() => (d ? Object.keys(d.m.pc).filter((i) => d.p[i] && (!state || d.p[i][1] === state)).sort((a, b) => d.p[a][1].localeCompare(d.p[b][1]) || d.p[a][0].localeCompare(d.p[b][0])) : []), [d, state]);
  // one Tab stop for the whole map. The arrow keys go through the seats, state by state and in alphabetical order
  const keys = (e: KeyboardEvent) => { const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], to = by ? (at + by + ids.length) % ids.length : e.key === "Home" ? 0 : e.key === "End" ? ids.length - 1 : -1; if (e.key === "Escape") setTip(null); if (to < 0) return; e.preventDefault(); setAt(to); box.current?.querySelectorAll<SVGAElement>("a[data-s]")[to]?.focus(); };
  const shown = (i: string, k: number, el: Element) => { const r = el.getBoundingClientRect(); setAt(k); setTip({ x: r.left + r.width / 2, y: r.top + r.height / 2, id: i }); };
  const view = useMemo(() => {
    if (!d) return "0 0 640 720";
    if (!state) return `0 0 ${d.m.w} ${d.m.h}`;
    let a = 1e9, b = 1e9, c = -1e9, e = -1e9;
    for (const i of ids) for (const s of d.m.pc[i].matchAll(/M(-?[\d.]+),(-?[\d.]+)((?:[^MZ]*))/g)) {
      for (const q of (s[1] + "," + s[2] + s[3]).split("L")) { const [x, y] = q.split(",").map(Number); if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > e) e = y; }
    }
    const pad = Math.max(c - a, e - b) * 0.03 + 0.5;
    return `${a - pad} ${b - pad} ${c - a + 2 * pad} ${e - b + 2 * pad}`;
  }, [d, ids, state]);
  const fill = (i: string) => {
    const v = d!.p[i][3][yr];
    if (!v) return "#161616";
    return mode === "party" ? d!.l.parties[v[0]]?.[2] ?? "#8f1d24" : mode === "cases" ? step(CASE, v[1]) : step(TOT, v[3]);
  };
  const legend = useMemo(() => {
    if (!d || mode !== "party") return [];
    const c = new Map<number, number>();
    ids.forEach((i) => { const v = d.p[i][3][yr]; if (v) c.set(v[0], (c.get(v[0]) ?? 0) + 1); });
    return [...c].sort((x, y) => y[1] - x[1]);
  }, [d, ids, yr, mode]);
  const t = tip && d ? d.p[tip.id] : null, tv = t?.[3][yr];
  const sw = state ? +view.split(" ")[2] / 640 : 1;
  return (
    <div className="map">
      <div className="ctrls">
        <div className="seg" role="group" aria-label="What the map shows">{MODES.map(([k, n]) => <button key={k} aria-pressed={mode === k} onClick={() => setMode(k)}>{n}</button>)}</div>
        {!fixedYear && <div className="seg" role="group" aria-label="Election year">{["2009", "2014", "2019", "2024"].map((y) => <button key={y} aria-pressed={yr === y} onClick={() => setYr(y)}>{y}</button>)}</div>}
      </div>
      <div className="legend" style={{ minHeight: 54 }}>
        {mode === "party" ? <>{legend.slice(0, 8).map(([p, n]) => <span key={p} className="chip" style={{ "--c": d!.l.parties[p][2] ?? "#8f1d24" } as React.CSSProperties}>{d!.l.parties[p][0]} {n}</span>)}{legend.length > 8 && <span className="soft">and {legend.length - 8} more</span>}</>
          : (mode === "cases" ? CASE : TOT).map((x) => <span key={x[1]} className="chip" style={{ "--c": x[2] } as React.CSSProperties}>{x[1]}</span>)}
      </div>
      {err && <p className="note" role="alert">The map did not load. Check your connection. <button type="button" className="link" style={{ marginTop: 0 }} onClick={() => { setErr(false); setGo(go + 1); }}>Try again</button></p>}
      <p className="small soft" style={{ marginTop: 10 }}>Touch or point at a seat. With a keyboard, press Tab to reach the map, then the arrow keys. <a href="/constituencies/#list">Or choose a seat by name</a>.</p>
      <svg ref={box} onKeyDown={keys} viewBox={view} style={{ marginTop: 16, aspectRatio: state ? undefined : "640/720" }} role="group" aria-label={`Map of ${state ?? "India"} by Lok Sabha constituency, ${yr}`} onPointerLeave={() => setTip(null)}>
        {d && ids.map((i, k) => (
          <a key={i} data-s href={`/constituencies/${d.p[i][2]}/`} aria-label={`${seatLabel(i, d.p[i][0], +yr)}, ${d.p[i][1]}${d.p[i][3][yr] ? `. ${d.p[i][3][yr][4]}, ${d.l.parties[d.p[i][3][yr][0]][0]}` : ""}`} tabIndex={k === Math.min(at, ids.length - 1) ? 0 : -1} onFocus={(e) => shown(i, k, e.currentTarget)} onBlur={() => setTip(null)}>
            <path data-p d={d.m.pc[i]} fill={fill(i)} style={{ strokeWidth: 0.5 * sw }} onPointerMove={(e) => setTip({ x: e.clientX, y: e.clientY, id: i })} />
          </a>
        ))}
        {d && !state && Object.entries(d.m.st).map(([k, p]) => <path key={k} d={p} style={{ fill: "none", stroke: "#fff", strokeWidth: 0.7, pointerEvents: "none" }} />)}
      </svg>
      {t && <div className="tip" style={{ left: Math.min(tip!.x + 16, innerWidth - 290), top: Math.min(tip!.y + 18, innerHeight - 110) }}>
        <b>{seatLabel(tip!.id, t[0], +yr)}, {yr}</b>{tv ? <>{tv[4]}, {d!.l.parties[tv[0]][0]}<br />{tv[1] === null || tv[1] === undefined ? "cases not available" : `${tv[1]} declared ${tv[1] === 1 ? "case" : "cases"}`}, {money(tv[3])}</> : "No record"}
      </div>}
    </div>
  );
}
