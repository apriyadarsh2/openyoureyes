"use client";
import { useEffect, useMemo, useState } from "react";
import { inside } from "@/lib/geo";
type Idx = Record<string, { y?: number; u?: string; n?: number; t?: number; v?: number; va?: string }>;
type Row = [string, string, string];
type Towns = { y: number; u: string; t: [string, [string, Row[]][]][] };
type VIdx = [number, string, number][];
type VFile = { b: [string, [string, Row[]][]][] };
type Keep = { slug: string; k: "t" | "v"; a: string; b: string; c: string };
// no official list we can read: the site is down, the file is scrambled, or no council sits there now
const NONE = new Set(["rajasthan", "karnataka", "tamil-nadu", "bihar", "jammu-and-kashmir", "nagaland", "mizoram", "meghalaya"]);
const KEEP = "oye-ward", J = <T,>(u: string): Promise<T> => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const EG = "https://egramswaraj.gov.in/ElectedRepresentativeReportVp.do";
const POST = ["Mayor", "Chairperson"], head = (r: Row) => /^(sarpanch|president|pradhan|chairman|gaon ?bura|mukhiya|adhyaksh)/i.test(r[1]);
const saved = (slug: string): Keep | null => { try { const k = JSON.parse(localStorage.getItem(KEEP) ?? "null") as Keep | null; return k?.slug === slug ? k : null; } catch { return null; } };

/** The lowest rung: town ward members from the State Election Commission, village members from eGramSwaraj. */
export default function Ward({ slug, state, at, pn, pc }: { slug: string; state: string; at?: [number, number]; pn: (k?: string) => string; pc: (k?: string) => string }) {
  const [idx, setIdx] = useState<Idx | null>(null), [k, setK] = useState<"t" | "v" | "">(""), [T, setT] = useState<Towns | null>(null), [V, setV] = useState<VIdx | null>(null), [F, setF] = useState<VFile | null>(null), [a, setA] = useState(""), [b, setB] = useState(""), [c, setC] = useState(""), [here, setHere] = useState(""), [bad, setBad] = useState(false);
  const me = idx?.[slug];
  useEffect(() => { let dead = false; J<Idx>("/data/w/index.json").then((i) => { if (dead) return; setIdx(i); const s = saved(slug), m = i[slug]; if (s && (s.k === "t" ? m?.n : m?.v)) { setK(s.k); setA(s.a); setB(s.b); setC(s.c); } else if (m?.n && !m.v) setK("t"); else if (m?.v && !m.n) setK("v"); }).catch(() => !dead && setBad(true)); return () => { dead = true; }; }, [slug]);
  useEffect(() => { if (k !== "t" || T) return; let dead = false; J<Towns>(`/data/w/${slug}.json`).then((t) => !dead && setT(t)).catch(() => !dead && setBad(true)); return () => { dead = true; }; }, [k, T, slug]);
  useEffect(() => { if (k !== "v" || V) return; let dead = false; J<VIdx>(`/data/v/${slug}/index.json`).then((t) => !dead && setV(t)).catch(() => !dead && setBad(true)); return () => { dead = true; }; }, [k, V, slug]);
  useEffect(() => { if (k !== "v" || !a) return; let dead = false; J<VFile>(`/data/v/${slug}/${a}.json`).then((t) => !dead && setF(t)).catch(() => !dead && setBad(true)); return () => { dead = true; }; }, [k, a, slug]);
  // Delhi publishes its ward map, so the place decides
  useEffect(() => { if (slug !== "delhi" || !at || !me?.n) return; let dead = false; J<[string, number[][]][]>("/data/w/delhi-map.json").then((m) => { const h = m.find(([, r]) => inside(r, at[0], at[1])); if (!dead && h) { setHere(h[0]); setK("t"); } }).catch(() => {}); return () => { dead = true; }; }, [slug, at, me]);
  const keep = (n: Partial<Keep>) => { try { localStorage.setItem(KEEP, JSON.stringify({ slug, k, a, b, c, ...n })); } catch { /* private mode */ } };
  const D = useMemo(() => (k === "t" ? (T?.t ?? []).map(([n]) => [n, n]) : (V ?? []).map(([i, n]) => [String(i), n])), [k, T, V]), one = D.length === 1 ? D[0][0] : a;
  const L2 = k === "t" ? T?.t.find(([n]) => n === one)?.[1] ?? [] : F?.b ?? [], tw = L2.length === 1 ? L2[0][0] : b;
  const L3 = k === "v" ? (L2 as VFile["b"]).find(([n]) => n === tw)?.[1] ?? [] : [];
  const rows: Row[] = k === "t" ? ((L2 as [string, Row[]][]).find(([n]) => n === tw)?.[1] ?? []) : (L3.find(([n]) => n === c)?.[1] ?? []);
  const w = here || c, heads = k === "t" ? rows.filter((r) => POST.includes(r[0])) : rows.filter(head), list = k === "t" ? rows.filter((r) => !POST.includes(r[0])) : rows.filter((r) => !head(r)), mine = k === "t" ? list.filter((r) => r[0] === w) : list;
  const sel = (label: string, v: string, o: string[][], f: (x: string) => void) => <label className="wsel"><span>{label}</span><select value={v} onChange={(e) => f(e.target.value)}><option value="">Choose</option>{o.map(([i, n]) => <option key={i} value={i}>{n}</option>)}</select></label>;
  const li = (n: string, sub: string, p?: string) => <li key={n + sub}><b>{n}</b> {p && <span className="chip small" style={{ "--c": pc(p) } as React.CSSProperties}>{pn(p)}</span>}<span className="small soft">{sub}</span></li>;
  if (bad) return <div className="gap"><b>This did not load</b><p>Check your connection and open the page again.</p></div>;
  if (!idx) return <p className="soft">Loading…</p>;
  if (!me?.n && !me?.v) return <div className="gap"><b>Not loaded</b><p>{NONE.has(slug) ? `We have not found an official list of ward members for ${state} that we can read reliably.` : `We are still reading the official list for ${state}. It appears here once all of it has been read.`}</p></div>;
  return (<div className="ward">
    {!!me.n && !!me.v && <div className="wkind" role="group" aria-label="Where do you live">{([["t", "Town or city"], ["v", "Village"]] as const).map(([i, n]) => <button key={i} aria-pressed={k === i} onClick={() => { setK(i); setA(""); setB(""); setC(""); setF(null); }}>{n}</button>)}</div>}
    {k && !here && <div className="wrow">
      {D.length > 1 && sel("District", a, D, (x) => { setA(x); setB(""); setC(""); setF(null); })}
      {!!one && L2.length > 1 && sel(k === "t" ? "Town or city" : "Block", b, L2.map(([n]) => [n, n]), (x) => { setB(x); setC(""); })}
      {k === "t" && !!tw && list.length > 0 && sel("Ward", c, list.map((r) => [r[0], r[0]]), (x) => { setC(x); keep({ a: one, b: tw, c: x }); })}
      {k === "v" && !!tw && sel("Village panchayat", c, L3.map(([n]) => [n, n]), (x) => { setC(x); keep({ a: one, b: tw, c: x }); })}
    </div>}
    {(k === "t" ? !!tw && rows.length > 0 : rows.length > 0) && <ul className="mlcs">
      {k === "t" ? mine.map((r) => li(r[1], `Ward ${r[0].replace(/^ward\s*(no\.?)?\s*/i, "")}, ${tw}`, r[2])) : null}
      {heads.map((r) => (k === "t" ? li(r[1], `${r[0]}, ${tw}`, r[2]) : li(r[0], `${r[1]}, ${c}`)))}
      {k === "v" && mine.map((r) => li(r[0], [r[1], r[2]].filter(Boolean).join(", ")))}
    </ul>}
    {k === "t" && T && <p className="small soft">Elected {T.y}, as published by <a href={T.u}>the State Election Commission</a>. Is your town missing? It votes in a different year and is not loaded. By-elections since then may be missing too. We hold no sworn records for ward members yet.</p>}
    {k === "v" && <p className="small soft">From <a href={EG}>eGramSwaraj</a>, the government’s own panchayat system. It prints no election date, so a recent change may be missing. Village members are elected without party labels in most states. We hold no sworn records for them.</p>}
  </div>);
}
