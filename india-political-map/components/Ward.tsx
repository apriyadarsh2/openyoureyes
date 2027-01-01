"use client";
import { useEffect, useMemo, useState } from "react";
import { inside } from "@/lib/geo";
import updates from "@/data/ward-updates.json";
import EmptySeats from "./EmptySeats";
import chennai from "@/data/chennai.json";
const sum = (a: number[]) => a.join(", ").replace(/, (\d+)$/, " and $1");
type Idx = Record<string, { y?: number | string; u?: string; n?: number; t?: number; v?: number; va?: string }>;
type Row = [string, string, string];
type Towns = { y: number | string; u: string; t: [string, [string, Row[]][]][] };
type VIdx = [number, string, number][];
type VFile = { b: [string, [string, Row[]][]][] };
type Keep = { slug: string; k: "t" | "v"; a: string; b: string; c: string };
// no official list we can read: the site is down, the file is scrambled, or no council sits there now
// why a state's towns, or some of them, are missing
const NONE: Record<string, string> = {
  karnataka: "The state commission publishes party totals for towns, not the names of the winners.",
  chhattisgarh: "The state commission’s 2025 report gives totals only, not the names of the winners.",
  rajasthan: "Towns voted in September 2026, but the state commission’s site does not open for us.",
  "west-bengal": "We found no list of elected councillors on the state commission’s site.",
  "jammu-and-kashmir": "Town councils were last elected in 2018 for five years. We found no newer official list.",
  puducherry: "We found no list of elected councillors on the commission’s site.",
};
// why a state has no village member list: what happened to its panchayats, and who says so
const VNONE: Record<string, [string, string]> = {
  "uttar-pradesh": ["No village council in Uttar Pradesh has elected members now. The five-year term ended on 26 May 2026 and the elections are delayed. The outgoing pradhans run the councils as administrators.", "https://www.freepressjournal.in/uttar-pradesh/up-panchayat-elections-face-further-delay-as-govt-extends-gram-pradhans-tenure-by-6-months"],
  "tamil-nadu": ["No village council in Tamil Nadu has elected members now. The terms ended in January 2025 in 28 districts and in October 2026 in the other nine. Special officers run the councils until April 2027.", "https://www.etvbharat.com/en/state/tamil-nadu-extends-special-officers-tenure-by-6-months-as-rural-local-body-polls-delayed-enn26102104350"],
  "jammu-and-kashmir": ["The village councils of Jammu and Kashmir finished their five-year term on 9 January 2024. In September 2026 the government said there were no elected councils, and gave no date for an election.", "https://www.thekashmirmagazine.com/govt-gives-no-timeline-for-panchayat-polls-tells-assembly-sec-still-in-preparatory-phase/"],
};
const NOV = new Set(["delhi", "puducherry", "meghalaya", "nagaland", "mizoram"]);   // no gram panchayats on eGramSwaraj
const PART: Record<string, string> = {
  "madhya-pradesh": "All 413 towns are here. A computer and Claude, an outside AI model by Anthropic, read the names from scanned state gazettes, so a letter in a name can be wrong. Most towns voted in July 2022, 46 in September 2022, 19 in January 2023 and Narwar in early 2022. By-elections up to June 2026 are in the list. The party is the one printed for the election, so a later switch is not shown. The gazettes name the mayors of the 16 cities, but not the heads of the other councils. Ward 47 of one city corporation is also empty, but the notices we found do not say which city.",
  chandigarh: "All 35 wards are here. Ward 19 was settled by a second vote at one polling station on 27 December 2026.",
  "andaman-and-nicobar-islands": "Port Blair is the only town council here.",
  jharkhand: "The state commission’s 2026 report names the mayor or chairperson and the deputy of all 48 towns that voted. It does not name the ward councillors. It prints no party names.",
  maharashtra: "The 29 city corporations, Mumbai and Pune among them, are missing: the commission’s site gives only their party totals. So are the nagar panchayats elected in 2022.",
  "tamil-nadu": "The gazettes cover municipalities and town panchayats without party labels. Chennai has a separate municipal list. Other city corporations are missing.",
  gujarat: "Towns that voted in 2025 are missing: the commission’s site has no list for them.",
  "himachal-pradesh": "Shimla city, Shimla district’s towns and the new corporations of Hamirpur, Una and Baddi are missing: the commission’s search returns no names for them. It prints no party names.",
  goa: "Eleven other councils have no elected members until their next election is held.",
  assam: "This report covers the 80 boards that voted in March 2022. Guwahati, Silchar and the towns of the autonomous councils are not in it.",
  bihar: "Town elections in Bihar are fought without party labels.",
  mizoram: "The available list covers Aizawl.",
  nagaland: "These are partial returns from 2024, with updates for Pfutsero in 2025 and Chumoukedima, Atoizu and Wokha in 2026. Only wards with a clearly identified winner appear.",
  sikkim: "The 2026 results include 62 ward winners. We could not verify a winner for Gangtok ward 17. The election numbers can differ from the directory.",
  haryana: "Towns voted in different years, from 2022 to 2026.",
};
/** Where this device remembers the ward or village. "Forget my area" in Here.tsx clears it. */
export const KEEP_WARD = "oye-ward";
const J = <T,>(u: string): Promise<T> => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
const EG = "https://egramswaraj.gov.in/ElectedRepresentativeReportVp.do";
const POST = ["Mayor", "Deputy Mayor", "Chairperson", "Vice chairperson", "President", "Chief councillor", "Deputy chief councillor"], head = (r: Row) => /^(sarpanch|president|pradhan|chairman|gaon ?bura|mukhiya|adhyaksh)/i.test(r[1]);
const saved = (slug: string): Keep | null => { try { const k = JSON.parse(localStorage.getItem(KEEP_WARD) ?? "null") as Keep | null; return k?.slug === slug ? k : null; } catch { return null; } };

/** The lowest rung: town ward members from the State Election Commission, village members from eGramSwaraj. */
export default function Ward({ slug, state, at, pn, pc }: { slug: string; state: string; at?: [number, number]; pn: (k?: string) => string; pc: (k?: string) => string }) {
  const [idx, setIdx] = useState<Idx | null>(null), [k, setK] = useState<"t" | "v" | "">(""), [T, setT] = useState<Towns | null>(null), [V, setV] = useState<VIdx | null>(null), [F, setF] = useState<VFile | null>(null), [a, setA] = useState(""), [b, setB] = useState(""), [c, setC] = useState(""), [here, setHere] = useState(""), [bad, setBad] = useState(false), [again, setTry] = useState(0);
  const me = idx?.[slug];
  useEffect(() => { let dead = false; J<Idx>("/data/w/index.json").then((i) => { if (dead) return; setIdx(i); const s = saved(slug), m = i[slug]; if (s && (s.k === "t" ? m?.n : m?.v)) { setK(s.k); setA(s.a); setB(s.b); setC(s.c); } else if (m?.n && !m.v) setK("t"); else if (m?.v && !m.n) setK("v"); }).catch(() => !dead && setBad(true)); return () => { dead = true; }; }, [slug, again]);
  useEffect(() => { if (k !== "t" || T) return; let dead = false; J<Towns>(slug === "tamil-nadu" ? "/data/places/tamil-nadu/elected.json" : `/data/w/${slug}.json`).then((t) => !dead && setT(t)).catch(() => !dead && setBad(true)); return () => { dead = true; }; }, [k, T, slug, again]);
  useEffect(() => { if (k !== "v" || V) return; let dead = false; J<VIdx>(`/data/v/${slug}/index.json`).then((t) => !dead && setV(t)).catch(() => !dead && setBad(true)); return () => { dead = true; }; }, [k, V, slug, again]);
  const district = V?.length === 1 ? String(V[0][0]) : a;
  useEffect(() => { if (k !== "v" || !district || !V?.some(v=>String(v[0])===district)) return; let dead = false; J<VFile>(`/data/v/${slug}/${district}.json`).then((t) => !dead && setF(t)).catch(() => !dead && setBad(true)); return () => { dead = true; }; }, [k, district, V, slug, again]);
  // Delhi publishes its ward map, so the place decides
  useEffect(() => { if (slug !== "delhi" || !at || !me?.n) return; let dead = false; J<[string, number[][]][]>("/data/w/delhi-map.json").then((m) => { const h = m.find(([, r]) => inside(r, at[0], at[1])); if (!dead && h) { setHere(h[0]); setK("t"); } }).catch(() => {}); return () => { dead = true; }; }, [slug, at, me]);
  const keep = (n: Partial<Keep>) => { try { localStorage.setItem(KEEP_WARD, JSON.stringify({ slug, k, a, b, c, ...n })); } catch { /* private mode */ } };
  const D = useMemo(() => (k === "t" ? (T?.t ?? []).map(([n]) => [n, n]) : (V ?? []).map(([i, n]) => [String(i), n])), [k, T, V]), one = D.length === 1 ? D[0][0] : a;
  const L2 = k === "t" ? T?.t.find(([n]) => n === one)?.[1] ?? [] : F?.b ?? [], tw = L2.length === 1 ? L2[0][0] : b;
  const L3 = k === "v" ? (L2 as VFile["b"]).find(([n]) => n === tw)?.[1] ?? [] : [];
  const rows: Row[] = k === "t" ? ((L2 as [string, Row[]][]).find(([n]) => n === tw)?.[1] ?? []) : (L3.find(([n]) => n === c)?.[1] ?? []);
  const isChennai = slug==="tamil-nadu" && tw==="Greater Chennai Corporation";
  const w = here || c, heads = k === "t" ? rows.filter((r) => POST.includes(r[0])) : rows.filter(head), list = k === "t" ? rows.filter((r) => !POST.includes(r[0])) : rows.filter((r) => !head(r)), mine = k === "t" ? list.filter((r) => r[0] === w) : list;
  const sel = (label: string, v: string, o: string[][], f: (x: string) => void) => <label className="wsel"><span>{label}</span><select value={v} onChange={(e) => f(e.target.value)}><option value="">Choose</option>{o.map(([i, n]) => <option key={i} value={i}>{n}</option>)}</select></label>;
  const li = (n: string, sub: string, p?: string) => <li key={n + sub}><b>{n}</b> {p && <span className="chip small" style={{ "--c": pc(p) } as React.CSSProperties}>{pn(p)}</span>}<span className="small soft">{sub}</span></li>;
  if (bad) return <div className="gap" role="alert"><b>This did not load</b><p>Check your connection. <button type="button" className="link" style={{ marginTop: 0 }} onClick={() => { setBad(false); setTry(again + 1); }}>Try again</button></p></div>;
  if (!idx) return <p className="soft">Loading…</p>;
  if (!me?.n && !me?.v) return <div className="gap"><b>Member list unavailable</b><p>{NONE[slug] ?? `We have no verified ward member list for ${state} yet.`} {VNONE[slug] ? <>{VNONE[slug][0]} <a href={VNONE[slug][1]}>Report</a>.</> : !NOV.has(slug) && "We also have no published village member list here."} <a href={`/places/?state=${slug}`}>See the places we can identify</a>.</p></div>;
  return (<div className="ward">
    {!!me.n && !!me.v && <div className="wkind" role="group" aria-label="Where do you live">{([["t", slug==="kerala" ? "Town and GP wards (SEC)" : "Town or city"], ["v", slug==="kerala" ? "Village (eGramSwaraj)" : "Village"]] as const).map(([i, n]) => <button key={i} aria-pressed={k === i} onClick={() => { setK(i); setA(""); setB(""); setC(""); setF(null); }}>{n}</button>)}</div>}
    {k && !here && <div className="wrow">
      {D.length > 1 && sel("District", a, D, (x) => { setA(x); setB(""); setC(""); setF(null); })}
      {!!one && L2.length > 1 && sel(k === "t" ? slug==="kerala" ? "Town or gram panchayat (GP)" : "Town or city" : "Block", b, L2.map(([n]) => [n, n]), (x) => { setB(x); setC(""); })}
      {k === "t" && !!tw && list.length > 0 && sel("Ward", c, [...new Set(list.map((r) => r[0]))].map((r) => [r, r]), (x) => { setC(x); keep({ a: one, b: tw, c: x }); })}
      {k === "v" && !!tw && sel("Village panchayat", c, L3.map(([n]) => [n, n]), (x) => { setC(x); keep({ a: one, b: tw, c: x }); })}
    </div>}
    {(k === "t" ? !!tw && rows.length > 0 : rows.length > 0) && <ul className="mlcs">
      {k === "t" ? mine.map((r) => li(r[1], `Ward ${r[0].replace(/^ward\s*(no\.?)?\s*/i, "")}, ${tw}`, r[2])) : null}
      {heads.map((r) => (k === "t" ? li(r[1], `${r[0]}, ${tw}`, r[2]) : li(r[0], `${r[1]}, ${c}`)))}
      {k === "v" && mine.map((r) => li(r[0], [r[1], r[2]].filter(Boolean).join(", ")))}
    </ul>}
    {k === "t" && !!tw && <EmptySeats slug={slug} district={one} town={tw} ward={w} />}
    {k === "t" && isChennai && <p className="small soft">The <a href="https://chennaicorporation.gov.in/gcc/council/council-address/">Greater Chennai Corporation list</a> gave 192 councillor names on 27 December 2026. It marks wards {sum(chennai.vacant)} as vacant. It has no entry that we could find for wards {sum(chennai.missing)}, so we cannot say who represents them.</p>}
    {k === "t" && T && !isChennai && <p className="small soft">Elected {T.y}, from the <a href={T.u}>published results</a>. {PART[slug] ?? "Some local bodies are missing from this list."} {slug === "delhi" ? <>Twelve wards voted again on {updates.delhi.voted}, and the list has the new councillors. {!!w && updates.delhi.ward.includes(w.split(" ")[0]) && <b>Yours is one of them. </b>}<a href={updates.delhi.u}>Official notice</a>. Later changes may be missing.</> : slug === "madhya-pradesh" ? "" : "By-elections since then may be missing too."} We hold no sworn records for ward members yet.</p>}
    {k === "t" && !me.v && VNONE[slug] && <p className="small soft">{VNONE[slug][0]} <a href={VNONE[slug][1]}>Report</a>.</p>}
    {k === "v" && !me.n && NONE[slug] && <p className="small soft">{NONE[slug]}</p>}
    {k === "v" && <p className="small soft">From <a href={EG}>eGramSwaraj</a>, the government’s own panchayat system. It prints no election date, so a recent change may be missing. Entries that are not a person’s name are left out. {slug === "gujarat" && "In Gujarat the portal gives most ward members an official’s title, Talati or Vahivatdar. We show their ward and leave the title out. A name listed for several wards, or as the only one, is not shown: it may be an official. "}Village members are elected without party labels in most states. We hold no sworn records for them.</p>}
  </div>);
}
