"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/* The eye is a 3D render. Its window reflections were taken out, and the lashes are drawn here, on top of the map. The camera is orthographic and the pupil sits at the exact centre,
   so everything here is in the render's own units: 38 units across the picture. */
type D = { ids: number[]; names: string[]; slugs: string[]; states: string[]; st: Record<string, number[]>; cases: Record<string, string>; years: Record<string, number[]>; borders: Record<string, string | number>; coast: string; parties: Record<string, [string, string, string]>; tally: Record<string, [[string, number][], number, number, number | null]> };
type M = { w: number; h: number; pc: Record<string, string> };
const FR = 30, UNIT = 38, PUP = 4.36, XI = -14.1, XO = 14.2;
const YEARS = [1951, 1957, 1962, 1967, 1971, 1977, 1980, 1984, 1989, 1991, 1996, 1998, 1999, 2004, 2009, 2014, 2019, 2024];
const NOTE: Record<number, string> = {
  1951: "India votes for the first time.", 1957: "State borders are redrawn by language.", 1962: "Bombay has been split into Maharashtra and Gujarat.", 1967: "Punjab has been split. Haryana votes for the first time.",
  1971: "“Garibi hatao.” Remove poverty.", 1977: "The Emergency ends. Congress loses power for the first time.", 1980: "Congress returns.", 1984: "Indira Gandhi is assassinated. Congress wins its biggest majority.",
  1989: "No party wins a majority.", 1991: "Our source file has winners for Punjab only, so the map stays dark.", 1996: "The BJP becomes the largest party.", 1998: "The BJP leads a coalition government.", 1999: "The third election in four years.",
  2004: "“India Shining.” Congress forms the government.", 2009: "162 winners declare criminal cases.", 2014: "185 winners declare criminal cases.", 2019: "233 winners declare criminal cases.", 2024: "251 winners declare criminal cases.",
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ss = (t: number) => t * t * (3 - 2 * t);
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const DARK = [30, 27, 24];
const CASE: Record<string, number[]> = { "2": [226, 24, 32], "1": [122, 18, 22], "0": [66, 62, 58], "-": DARK };

/** Same lid curves as the 3D model. s runs from the inner corner to the outer one, t from closed to open. */
function lids(s: number, t: number) {
  const line = -0.9 + 1.5 * s, S = (p: number, q: number) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(s, p))), q);
  const u = line + 8 * S(0.9, 0.82), l = line - 6.3 * S(1.12, 0.86), sh = line - 4.3 * S(1.05, 0.9);
  return { x: XI + (XO - XI) * s, up: sh + (u - sh) * t, lo: sh + (l - sh) * ss(t) };
}
/** Eyelashes: [place on the lid, lean, length, width, upper lid?]. Fixed numbers, so they look the same on every visit. */
const LASH = (() => {
  let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647, o: [number, number, number, number, boolean][] = [];
  for (const [n, top, len, wid] of [[150, true, 1, 0.1], [120, true, 0.68, 0.07], [96, false, 0.46, 0.05]] as const) for (let i = 0; i < n; i++) {
    const s = 0.03 + 0.945 * ((i + rnd() * 0.9) / n), clump = Math.sin(s * 118) * 0.13;      // lashes lean together in small groups
    o.push([s, -1 + 2.1 * s + clump + (rnd() - 0.5) * 0.14, len * (1.35 + 1.75 * Math.pow(Math.sin(Math.PI * Math.pow(s, 1.25)), 0.7)) * (0.78 + rnd() * 0.42), wid * (0.8 + rnd() * 0.4), top]);
  }
  return o;
})();
/** The upper lashes hang while the eye is shut and sweep up as it opens. One path, in the render's own units. */
function lashes(t: number) {
  const p = new Path2D(), m = ss(Math.min(1, Math.max(0, (t - 0.2) / 0.65)));
  for (const [s, lean, len, w, top] of LASH) {
    const e = lids(s, t), y0 = top ? e.up - 0.05 : e.lo + 0.05, v = top ? -0.72 + 1.72 * m : -1, L = len * (top ? 0.8 + 0.2 * m : 1);
    const dx = Math.sin(lean) * L, dy = Math.cos(lean) * L * v, x1 = e.x + dx, y1 = y0 + dy, bx = e.x + dx * 0.16, by = y0 + dy * 0.62;      // straight off the lid first, then a curl to the side
    const nx = -(by - y0), ny = bx - e.x, d = Math.hypot(nx, ny) || 1, a = (nx / d) * w * 0.5, b = (ny / d) * w * 0.5;
    p.moveTo(e.x - a, -(y0 - b)); p.quadraticCurveTo(bx - a * 0.75, -(by - b * 0.75), x1, -y1); p.quadraticCurveTo(bx + a * 0.75, -(by + b * 0.75), e.x + a, -(y0 + b)); p.closePath();
  }
  return p;
}
/** The opening between the lids, so the map is hidden behind them while they move. */
function aperture(c: CanvasRenderingContext2D, t: number, k: number) {
  const N = 48, up: [number, number][] = [], lo: [number, number][] = [];
  for (let i = 0; i <= N; i++) { const e = lids(i / N, t); lo.push([e.x, e.lo]); up.push([e.x, e.up]); }
  c.beginPath(); up.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x * k, -y * k)); lo.reverse().forEach(([x, y]) => c.lineTo(x * k, -y * k)); c.closePath();
}

export default function EyeHero({ children }: { children?: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  const [year, setYear] = useState(1951), [cases, setCases] = useState(false), [play, setPlay] = useState(false), [ready, setReady] = useState(false), [opened, setOpened] = useState(false);
  const [data, setData] = useState<D | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; i: number } | null>(null);
  const R = useRef({ frames: [] as (HTMLImageElement | null)[], hi: null as HTMLImageElement | null, d: null as D | null, m: null as M | null, paths: [] as Path2D[], coast: null as Path2D | null, border: {} as Record<string, Path2D>, from: [] as number[][], to: [] as number[][], delay: [] as number[], t0: 0, y: 1951, prevY: 1951, open: 0, openT0: 0, dive: 0, px: 0, py: 0, k: 1, z: 1, dirty: true, still: false, map: null as HTMLCanvasElement | null, seams: null as HTMLCanvasElement | null, live: [] as number[], mapKey: "", lash: null as Path2D | null, lashAt: -1 });

  const colours = useCallback((d: D, y: number, c: boolean) => d.years[y].map((v, i) => {
    if (c && d.cases[y]) return [...CASE[d.cases[y][i]], 1];
    if (v === -999) return [...DARK, 1];
    const o = v >= 0, p = rgb(d.parties[o ? v : -v - 1][2]); return o ? [...p, 1] : [...p.map((q, j) => q * 0.66 + DARK[j] * 0.34), 1];
  }), []);
  const show = useCallback((y: number, c: boolean, fast = false) => {
    const r = R.current; if (!r.d) return;
    const now = performance.now(), cur = r.to.length ? r.to.map((b, i) => { const q = Math.min(1, Math.max(0, (now - r.t0 - r.delay[i]) / 420)); return b.map((v, j) => r.from[i][j] + (v - r.from[i][j]) * q); }) : colours(r.d, y, c);
    r.from = cur; r.to = colours(r.d, y, c); r.t0 = fast || r.still ? -1e9 : now; r.prevY = r.y; r.y = y; r.dirty = true;
    r.live = r.to.flatMap((b, i) => (cur[i].some((v, j) => v !== b[j]) ? [i] : []));     // only these seats need painting
  }, [colours]);

  // load
  useEffect(() => {
    const r = R.current; r.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const set = innerWidth * devicePixelRatio > 1100 ? "l" : "s", load = (s: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = s; });
    let dead = false;
    const last = load(`/eye/${set}/29.webp`).then((i) => { r.frames[29] = i; r.dirty = true; });
    const seq = r.still ? last : Promise.all([last, ...Array.from({ length: FR - 1 }, (_, n) => load(`/eye/${set}/${String(n).padStart(2, "0")}.webp`).then((i) => { r.frames[n] = i; r.dirty = true; }))]);
    const dat = Promise.all([fetch("/data/eyemap.json").then((x) => x.json()), fetch("/data/map.json").then((x) => x.json())]).then(([d, m]: [D, M]) => {
      if (dead) return; r.d = d; r.m = m; r.paths = d.ids.map((i) => new Path2D(m.pc[i])); r.coast = new Path2D(d.coast);
      for (const y of YEARS) { const b = d.borders[y]; r.border[y] = new Path2D(typeof b === "number" ? (d.borders[b] as string) : b); }
      r.delay = d.ids.map((i) => { const q = m.pc[i].match(/M(-?[\d.]+),(-?[\d.]+)/)!; return (+q[2] / m.h) * 420 + (+q[1] / m.w) * 160; });
      setData(d);
    });
    Promise.all([seq, dat]).then(() => {
      if (dead) return;
      if (r.still) { show(2024, false, true); setYear(2024); r.open = 1; setOpened(true); } else { show(1951, false, true); r.openT0 = performance.now() + 350; }
      setReady(true);
      load("/eye/open.webp").then((i) => { r.hi = i; r.dirty = true; });
    });
    return () => { dead = true; };
  }, [show]);

  // draw
  useEffect(() => {
    const c = cv.current!, g = c.getContext("2d")!, r = R.current; let id = 0, vis = true, W = 0, H = 0, dpr = 1;
    const size = () => { dpr = Math.min(c.clientWidth < 761 ? 1.6 : 2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; r.dirty = true; r.mapKey = ""; };
    const ro = new ResizeObserver(size); ro.observe(c);
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) r.dirty = true; }); io.observe(wrap.current!);
    const scroll = () => { const b = wrap.current!.getBoundingClientRect(), p = Math.min(1, Math.max(0, -b.top / (b.height - innerHeight))); if (Math.abs(p - r.dive) > 1e-4) { r.dive = p; r.dirty = true; wrap.current!.style.setProperty("--dive", p.toFixed(3)); } };
    addEventListener("scroll", scroll, { passive: true }); scroll();
    const tick = (now: number) => {
      id = requestAnimationFrame(tick); if (!vis || !W) return;
      if (r.openT0 && r.open < 1) { const q = Math.min(1, Math.max(0, (now - r.openT0) / 2300)); r.open = q < 0.32 ? ease(q / 0.32) * 0.22 : q < 0.45 ? 0.22 - 0.1 * Math.sin(((q - 0.32) / 0.13) * Math.PI) : 0.22 + 0.78 * ease((q - 0.45) / 0.55); r.dirty = true; if (q >= 1) { r.open = 1; setOpened(true); setPlay(true); } }
      const moving = r.to.length > 0 && now - r.t0 < 1050; if (!moving && !r.dirty) return; r.dirty = false;
      const cover = Math.max(W, (H * 16) / 9), pw = (PUP / UNIT) * cover;                    // pupil radius at scale 1
      const z0 = Math.min(1.45, Math.max(0.96, Math.min(H * 0.255, W * 0.44) / pw)), z1 = Math.max(z0, Math.min(H * 0.475, W * 0.61) / pw), dv = ease(Math.min(1, r.dive * 1.25));
      const z = z0 + (z1 - z0) * dv, k = (cover * z) / UNIT, cx = W / 2, cy = H / 2 - (W < 761 ? H * (0.045 + 0.045 * dv) : H * 0.015); r.k = k; r.z = z;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
      const n = Math.round(r.open * (FR - 1)); let im: HTMLImageElement | null = null; for (let j = n; j < FR && !im; j++) im = r.frames[j] ?? null; if (n === FR - 1 && r.hi) im = r.hi;
      const iw = cover * z, ih = (iw * 9) / 16; if (im) g.drawImage(im, cx - iw / 2, cy - ih / 2, iw, ih);
      if (r.m && r.open > 0.02) {
        const pr = PUP * k, ms = (pr * 1.74) / r.m.h, mw = Math.ceil(r.m.w * ms * dpr), mh = Math.ceil(r.m.h * ms * dpr);
        const mc = (r.map ??= document.createElement("canvas")), sm = (r.seams ??= document.createElement("canvas")), size = `${mw}x${mh}`;
        const col = (i: number) => { const a = ease(Math.min(1, Math.max(0, (now - r.t0 - r.delay[i]) / 420))), f = r.from[i], t = r.to[i]; return `rgb(${Math.round(f[0] + (t[0] - f[0]) * a)},${Math.round(f[1] + (t[1] - f[1]) * a)},${Math.round(f[2] + (t[2] - f[2]) * a)})`; };
        if (mw > 0) {
          const q = mc.getContext("2d")!; let paint = r.live;
          if (r.mapKey !== size) {
            r.mapKey = size; mc.width = sm.width = mw; mc.height = sm.height = mh; paint = r.paths.map((_, i) => i);
            const o = sm.getContext("2d")!; o.setTransform(mw / r.m.w, 0, 0, mh / r.m.h, 0, 0); o.lineJoin = "round"; o.lineWidth = 0.42; o.strokeStyle = "rgba(0,0,0,.5)"; for (const p of r.paths) o.stroke(p); o.lineWidth = 0.9; o.strokeStyle = "rgba(255,248,232,.7)"; o.stroke(r.coast!);   // never changes, so it is drawn once
          }
          q.setTransform(mw / r.m.w, 0, 0, mh / r.m.h, 0, 0); q.lineJoin = "round"; q.lineWidth = 0.35;
          for (const i of paint) { if (paint === r.live && now - r.t0 < r.delay[i]) continue; q.fillStyle = q.strokeStyle = col(i); q.fill(r.paths[i]); q.stroke(r.paths[i]); }
          r.live = r.live.filter((i) => now - r.t0 - r.delay[i] < 420);
        }
        g.save(); g.translate(cx, cy); aperture(g, r.open, k); g.clip(); g.beginPath(); g.arc(0, 0, pr, 0, 7); g.clip();
        if (dv > 0) { const b = g.createRadialGradient(0, 0, pr * 0.9, 0, 0, pr); b.addColorStop(0, `rgba(3,2,2,${dv})`); b.addColorStop(1, "rgba(3,2,2,0)"); g.fillStyle = b; g.fillRect(-pr, -pr, pr * 2, pr * 2); }   // the room fades as you go in
        const w = r.m.w * ms, h = r.m.h * ms, ox = -w * 0.468, oy = -h * 0.5; g.globalAlpha = Math.min(1, r.open * 1.6);
        g.drawImage(mc, ox, oy, w, h); g.drawImage(sm, ox, oy, w, h);
        const fade = moving ? Math.min(1, (now - r.t0) / 700) : 1, ga = g.globalAlpha; g.save(); g.translate(ox, oy); g.scale(ms, ms); g.lineJoin = "round"; g.lineWidth = 1.15; g.strokeStyle = "#fff8e8";
        if (fade < 1) { g.globalAlpha = ga * 0.85 * (1 - fade); g.stroke(r.border[r.prevY]); } g.globalAlpha = ga * 0.85 * fade; g.stroke(r.border[r.y]); g.restore(); g.globalAlpha = 1;
        g.restore(); r.px = cx + ox; r.py = cy + oy;
      }
      if (im) { if (!r.lash || r.lashAt !== r.open) { r.lash = lashes(r.open); r.lashAt = r.open; } g.save(); g.translate(cx, cy); g.scale(k, k); g.fillStyle = "#4d372b"; g.fill(r.lash); g.restore(); }
      const v = g.createRadialGradient(cx, cy, cover * 0.26 * z, cx, cy, cover * 0.56 * z); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.92)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
      const lg = g.createLinearGradient(0, H * 0.72, 0, H); lg.addColorStop(0, "rgba(0,0,0,0)"); lg.addColorStop(1, "rgba(0,0,0,.88)"); g.fillStyle = lg; g.fillRect(0, H * 0.72, W, H * 0.28);
    };
    id = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(id); ro.disconnect(); io.disconnect(); removeEventListener("scroll", scroll); };
  }, []);

  // play the years, then ask the real question
  useEffect(() => {
    if (!play) return;
    const i = YEARS.indexOf(year), end = year === 2024;
    const t = setTimeout(() => { if (!end) { setYear(YEARS[i + 1]); show(YEARS[i + 1], false); } else if (!cases) { setCases(true); show(2024, true); } else setPlay(false); }, end ? 2600 : year === 1951 ? 2100 : 1500);
    return () => clearTimeout(t);
  }, [play, year, cases, show]);
  const pick = (y: number, c = cases) => { const cc = c && y >= 2009; setPlay(false); setYear(y); setCases(cc); show(y, cc); };
  const toggle = () => { if (play) return setPlay(false); if (year === 2024) { setYear(1951); setCases(false); show(1951, false); } setPlay(true); };

  const hit = (e: React.PointerEvent) => {
    const r = R.current; if (!r.m || !r.d) return -1;
    const b = cv.current!.getBoundingClientRect(), ms = (PUP * r.k * 1.74) / r.m.h, x = (e.clientX - b.left - r.px) / ms, y = (e.clientY - b.top - r.py) / ms;
    if (x < 0 || y < 0 || x > r.m.w || y > r.m.h) return -1;
    const g = cv.current!.getContext("2d")!; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const i = r.paths.findIndex((p) => g.isPointInPath(p, x, y)); g.restore(); return i;
  };
  const t = data?.tally[year], seat = tip && data ? tip.i : -1, v = seat >= 0 ? data!.years[year][seat] : -999, sv = seat >= 0 ? data!.st[year][seat] : -1, cs = seat >= 0 && data!.cases[year]?.[seat];
  const col = (k: string) => Object.values(data!.parties).find((p) => p[0] === k)?.[2] ?? "#8a8a8a";
  return (
    <section className={`eye${opened ? " is-open" : ""}${ready ? " is-ready" : ""}`} ref={wrap} aria-label="India’s elections, 1951 to 2024">
      <div className="eye-stage">
        <canvas ref={cv} role="img" aria-label={`Map of India inside an eye, ${year}. ${NOTE[year]}`} onPointerMove={(e) => { const i = hit(e); cv.current!.style.cursor = i >= 0 ? "pointer" : ""; setTip(i >= 0 ? { x: e.clientX, y: e.clientY, i } : null); }} onPointerLeave={() => setTip(null)} onClick={(e) => { const i = hit(e as unknown as React.PointerEvent); if (i >= 0 && matchMedia("(hover:hover)").matches) location.href = `/constituencies/${data!.slugs[i]}/`; }} />
        <div className="eye-text">{children}</div>
        <div className="eye-year" aria-live={play ? "off" : "polite"}>
          <b>{year === 1951 ? "1951–52" : year}</b>
          <p>{NOTE[year]}</p>
          {data && (cases ? <ul><li style={{ "--c": "#e21820" } as React.CSSProperties}>Serious cases declared</li><li style={{ "--c": "#7a1216" } as React.CSSProperties}>Other cases declared</li><li style={{ "--c": "#423e3a" } as React.CSSProperties}>None declared</li></ul>
            : t && <ul>{t[0].slice(0, 3).map(([k, n]) => <li key={k} style={{ "--c": col(k) } as React.CSSProperties}>{({ IND: "Independents", INC: "Congress", AITC: "TMC", JP: "Janata Party", JD: "Janata Dal", BJS: "Jana Sangh", SOC: "Socialists", SWA: "Swatantra" } as Record<string, string>)[k] ?? k} {n}</li>)}</ul>)}
        </div>
        <div className="eye-time">
          <button className="play" onClick={toggle} aria-label={play ? "Pause" : "Play the years"}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>{play ? <path d="M3 1h3.5v14H3zM9.5 1H13v14H9.5z" fill="currentColor" /> : <path d="M3 1l11 7-11 7z" fill="currentColor" />}</svg></button>
          <ol aria-label="Election year">{YEARS.map((y) => <li key={y} style={{ "--c": data ? col(data.tally[y][0][0]?.[0] ?? "") : "#666" } as React.CSSProperties}><button aria-label={y === 1951 ? "1951 to 1952" : String(y)} aria-pressed={y === year} onClick={() => pick(y)}><i /><span>{y}</span></button></li>)}</ol>
          <button className="mode" aria-pressed={cases} onClick={() => pick(year >= 2009 ? year : 2024, !cases)}>{cases ? "Show who won" : "Show declared cases"}</button>
        </div>
      </div>
      {tip && data && seat >= 0 && <div className="tip" style={{ left: Math.min(tip.x + 18, innerWidth - 270), top: Math.min(tip.y + 18, innerHeight - 130) }}>
        <b>{data.names[seat]}{year < 2009 && sv >= 0 ? `, ${data.states[sv]}` : ""}</b>
        {v === -999 ? (sv < 0 ? `No election held here in ${year}.` : `No winner in our ${year} source.`) : v >= 0 ? `Won by ${data.parties[v][1]}, ${year}` : `No seat with this name in ${year}. Shaded with ${data.parties[-v - 1][1]}, the leading party in ${data.states[sv]}.`}
        {cs && cs !== "-" && <span style={{ display: "block" }}>{cs === "2" ? "Winner declared serious criminal cases" : cs === "1" ? "Winner declared criminal cases" : "Winner declared no criminal cases"}</span>}
      </div>}
    </section>
  );
}
