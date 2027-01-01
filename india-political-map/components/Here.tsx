"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { courtOf, open } from "@/lib/court";
import { seatLabel } from "@/lib/pc";
type Region = {st: string; slug: string; direct: {id:string; n:string}[]};
const acLabel = (key:string) => key === "jubilee-hills" ? "Jubilee Hills" : key.split("-").map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(" ");
import Since from "@/components/Since";
import { PORTAL, told, type Current } from "@/lib/seat";
import Ward, { KEEP_WARD } from "@/components/Ward";
import { mlaKey, mlcKey, mpKey, rsKey } from "@/lib/news";
type Per = { nk?: string; n?: string; p?: string; id?: string; c?: number; s?: number; v?: number; t?: number; off?: string[]; vac?: string; u?: string; y?: number; k?: string; own?: boolean };
type Mp = Per & { seat: string; st: string; slug: string };
type Nat = { asof: string; pm: Mp; mp: Record<string, Mp>; rs: Record<string, Per[]> };
type Tel = { mlc: (Per & { n: string; p: string; of: string; d: string[] })[]; ac: [string, number, string, number[][]][]; body: Record<string, { b: string; t: string; u: string }> };
type Cm = { n: string; p: string | null; seat: string | null; two: number; u: string; src?: string };
/** r: read from the sworn paper. np: no paper exists or none is published, and why. b: how we know they sit there. */
type Mlc = { n: string; p: string; of: string; a: string; d: string[]; c?: number; v?: number; y?: number; u?: string; np?: string; b?: string; t?: number; w?: string };
type States = { asof: string; st: Record<string, { cm?: Cm; mlc?: Mlc[]; note?: { t: string; u: string }; nm?: Record<string, [string, string]>; nv?: Record<string, string> }> };
type AcFile = { ex: number; grp: Record<string, string[]>; ac: [string, number, string, string, number[][]][] };
type Seats = Record<string, Record<string, [number, string, string?]>>;
type Near = { seat: string; pc: string; m: number };
type Row = [string, string, string, string, string, number | null, string, number, number, number, number, string | null, string[], [string, string] | 0 | null, string | null, number, number | null, number];
type StFile = { st: string; seats: Row[]; vac: [string, string, string, string, string, string?][] };
/** ask: the map cannot tell these seats apart here, so the voter picks. alt: sure, but a border is close. */
type Spot = { pc: string; st: string; slug: string; seat: string; ask: Near[]; alt: Near[]; saved?: boolean; at?: [number, number] };
const SURE = 3000, REACH = 2500, KEEP = "oye-seat";   // metres: measured against four official state maps
const money = (v: number) => (v >= 1e7 ? `₹${(v / 1e7).toLocaleString("en-IN", { maximumFractionDigits: v >= 1e9 ? 0 : 1 })} crore` : v >= 1e5 ? `₹${(v / 1e5).toLocaleString("en-IN", { maximumFractionDigits: 1 })} lakh` : v ? `₹${v.toLocaleString("en-IN")}` : "Nothing");
const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const J = <T,>(u: string): Promise<T> => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });
/** Is the point inside, and how far is the nearest edge, in metres. */
function test(rings: number[][], x: number, y: number) {
  let inside = false, d = Infinity; const kx = 111320 * Math.cos((y * Math.PI) / 180), ky = 110574;
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const ax = r[i], ay = r[i + 1], bx = r[j], by = r[j + 1];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    const px = (ax - x) * kx, py = (ay - y) * ky, qx = (bx - ax) * kx, qy = (by - ay) * ky, l = qx * qx + qy * qy, t = l ? Math.max(0, Math.min(1, -(px * qx + py * qy) / l)) : 0; d = Math.min(d, Math.hypot(px + t * qx, py + t * qy));
  }
  return { inside, d };
}

/** The remembered seat keeps a point rounded to about a kilometre, never the exact spot. */
const near2 = (v: number) => Math.round(v * 100) / 100;
const bare = (s: string) => key(s).replace("and", "");
const recall = (slug: string, x: number, y: number, among: Near[]) => { try { const k = JSON.parse(localStorage.getItem(KEEP) ?? "null"); return k && k.slug === slug && among.some((n) => n.seat === k.seat) && Math.hypot((k.x - x) * 105000, (k.y - y) * 111000) < 3000 ? (k.seat as string) : ""; } catch { return ""; } };

export default function Here({ states, offence, parties }: { states: Region[]; offence: Record<string, string>; parties: Record<string, [string, string]> }) {
  const [spot, setSpot] = useState<Spot | null>(null), [nat, setNat] = useState<Nat | null>(null), [tel, setTel] = useState<Tel | null>(null), [sts, setSts] = useState<States | null>(null), [cur, setCur] = useState<Current | null>(null), [seats, setSeats] = useState<Seats | null>(null), [sf, setSf] = useState<StFile | null>(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [ps, setPs] = useState("");
  const res = useRef<HTMLDivElement>(null), started = useRef(false);
  const pn = (k?: string) => (!k ? "" : k === "IND" ? "Independent" : k === "NOM" ? "Nominated" : parties[k]?.[0] ?? k), pc = (k?: string) => parties[k ?? ""]?.[1] ?? "#8a8a8a";
  const pendingSeat = useRef("");
  const region = states.find(s=>s.slug===ps);
  const direct = !!region?.direct.length;
  const slugOf = useCallback((st: string) => states.find((s) => !s.direct.length && bare(s.st) === bare(st))?.slug ?? "", [states]);
  const place = useCallback(async (x: number, y: number, acc: number) => {
    const [N, P, I, S, T] = await Promise.all([J<Nat>("/data/here/national.json"), J<[number, number[][]][]>("/data/here/pc.json"), J<Record<string, number[]>>("/data/here/ac/index.json"), J<States>("/data/here/states.json"), J<Seats>("/data/here/ac/seats.json")]); setNat(N); setSts(S); setSeats(T);
    const done = (s: Spot) => {
      const slug = s.slug || states.find(r=>r.direct.some(p=>p.id===s.pc))?.slug || "";
      setMsg(""); setSpot({ ...s, slug, at: [x, y] }); setPs(slug);
    };
    let hit = P.find(([, r]) => test(r, x, y).inside); if (!hit) { const near = P.map((p) => ({ p, d: test(p[1], x, y).d })).sort((a, b) => a.d - b.d)[0]; if (near.d < 5000) hit = near.p; }
    const home = hit ? slugOf(N.mp[hit[0]].st) : "", box = Object.entries(I).filter(([, b]) => x > b[0] - 0.03 && x < b[2] + 0.03 && y > b[1] - 0.03 && y < b[3] + 0.03).sort((a, b) => b[1][4] - a[1][4] || Number(b[0] === home) - Number(a[0] === home));
    const ut = !!hit && !home && test(hit[1], x, y).inside;      // union territories with no assembly of their own
    let near: { slug: string; q: { a: AcFile["ac"][0]; inside: boolean; d: number }[]; f: AcFile } | null = null;
    for (const [slug, b] of ut ? box.filter(([, b]) => b[4]) : box) {      // states with their own official map first, then the state the national map suggests
      let f: AcFile; if (slug === "telangana") { const t = await J<Tel>("/data/here/telangana.json"); setTel(t); f = { ex: 1, grp: {}, ac: t.ac.map((a) => [a[0], a[1], "", a[2], a[3]]) }; } else f = await J<AcFile>(`/data/here/ac/${slug}.json`);
      const q = f.ac.filter((a) => a[4].length).map((a) => ({ a, ...test(a[4], x, y) })).sort((m, n) => Number(n.inside) - Number(m.inside) || m.d - n.d);
      if (q[0]?.inside) { near = { slug, q, f }; break; }
      if (!b[4] && q[0]?.d < 5000 && (!near || q[0].d < near.q[0].d)) near = { slug, q, f };
    }
    if (!near) {
      if (!hit) { setSpot(null); setMsg("That spot is outside India, so we have nobody to show. Choose a state below."); return; }
      done({ pc: String(hit[0]), st: N.mp[hit[0]].st, slug: home, seat: "", ask: [], alt: [] }); return;
    }
    const { slug, q, f } = near, st = states.find((s) => s.slug === slug)?.st ?? "", own = q[0], n = (i: typeof own): Near => ({ seat: i.a[0], pc: String(i.a[1]), m: Math.round(i.d / 50) * 50 }), base = { st, slug, ask: [] as Near[], alt: [] as Near[] };
    if (f.ex) { done({ ...base, seat: own.a[0], pc: String(own.a[1]), alt: q.slice(1).filter((i) => i.d < Math.max(700, Math.min(acc, 3000))).slice(0, 3).map(n) }); return; }
    const grp = f.grp[own.a[0]];        // the national map draws some inner-city seats as one
    if (own.inside && own.d >= Math.max(SURE, acc) && !grp) { done({ ...base, seat: own.a[0], pc: String(own.a[1]) }); return; }
    const ask = [n(own), ...(grp ?? []).map((g) => ({ seat: g, pc: String(f.ac.find((a) => a[0] === g)![1]), m: 0 })), ...q.slice(1).filter((i) => i.d < Math.max(REACH, Math.min(acc, 5000))).slice(0, grp ? 4 : 6).map(n)];
    const known = recall(slug, x, y, ask), k = ask.find((a) => a.seat === known);
    done(k ? { ...base, seat: k.seat, pc: k.pc, saved: true, alt: ask.filter((a) => a !== k) } : { ...base, seat: "", pc: ask.every((a) => a.pc === ask[0].pc) ? ask[0].pc : "", ask });
  }, [slugOf, states]);
  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) { setMsg("This browser cannot share a location. Choose your state below."); return; }
    pendingSeat.current=""; setBusy(true); setMsg("");
    navigator.geolocation.getCurrentPosition((p) => { place(p.coords.longitude, p.coords.latitude, p.coords.accuracy).catch(() => setMsg("The map did not load. Check your connection and try again.")).finally(() => setBusy(false)); },
      (e) => { setBusy(false); setMsg(e.code === 1 ? "Location is turned off for this app. Allow it in your phone’s settings, or choose your state below." : "Your phone could not find its position. Try again near a window, or choose your state below."); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  }, [place]);
  const pickState = useCallback((slug: string) => {
    pendingSeat.current=""; setPs(slug); setSf(null); setSpot(null); setMsg("");
    const r = states.find(s=>s.slug===slug);
    if (r?.direct.length === 1) setSpot({pc:r.direct[0].id, st:r.st, slug, seat:"", ask:[],alt:[]});
  }, [states]);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const q = new URLSearchParams(location.search);
    if (q.has("auto")) { queueMicrotask(locate); return; }
    const r = states.find(s=>s.slug===q.get("state")), seat=q.get("seat");
    if (!r) return;
    queueMicrotask(() => {
      pickState(r.slug);
      if (seat && !r.direct.length) pendingSeat.current=seat;
    });
  }, [locate,pickState,states]);
  useEffect(()=>{
    const seat=pendingSeat.current;
    if (!region || !seat || !seats) return;
    pendingSeat.current="";
    const pc=seats[region.slug]?.[seat]?.[0];
    if (typeof pc==="number") queueMicrotask(()=>setSpot(prev=>prev ?? {st:region.st,slug:region.slug,seat,pc:String(pc),ask:[],alt:[]}));
  },[region,seats]);
  // the state's MLAs, once we know the state
  useEffect(() => {
    if (!ps) return; let dead = false; if (!direct) J<StFile>(`/data/m/${ps}.json`).then((f) => !dead && setSf(f)).catch(() => !dead && setMsg("This state did not load. Try again."));
    if (!nat) J<Nat>("/data/here/national.json").then((n) => !dead && setNat(n)).catch(() => !dead && setMsg("Member list unavailable. Please reload the page."));
    if (!sts) J<States>("/data/here/states.json").then((n) => !dead && setSts(n)).catch(() => {});
    if (!direct && !seats) J<Seats>("/data/here/ac/seats.json").then((n) => !dead && setSeats(n)).catch(() => !dead && setMsg("Seat list unavailable. Please reload the page."));
    if (ps === "telangana" && !tel) J<Tel>("/data/here/telangana.json").then((t) => !dead && setTel(t)).catch(() => {});
    return () => { dead = true; };
  }, [ps, nat, tel, sts, seats, direct]);
  useEffect(() => { let dead = false; J<Current>("/data/current.json").then((c) => !dead && setCur(c)).catch(() => !dead && setMsg("The list of empty seats did not load, so we cannot show who holds a seat now. Please reload the page.")); return () => { dead = true; }; }, []);
  useEffect(() => { if (spot && nat) res.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [spot, nat]);
  const pick = (a: Near) => { if (!spot) return; try { if (spot.at) localStorage.setItem(KEEP, JSON.stringify({ slug: spot.slug, seat: a.seat, x: near2(spot.at[0]), y: near2(spot.at[1]) })); } catch { /* private mode: we simply ask again next time */ } setSpot({ ...spot, seat: a.seat, pc: a.pc, ask: [], alt: spot.ask.filter((q) => q.seat !== a.seat), saved: true }); };
  const choose = (seat: string) => { const q = seats?.[ps]?.[seat]; if (!seat) return; setSpot({ st: sf?.st ?? "", slug: ps, seat, pc: q ? String(q[0]) : "", ask: [], alt: [], at: spot?.at }); if (spot?.at && spot.slug === ps) try { localStorage.setItem(KEEP, JSON.stringify({ slug: ps, seat, x: near2(spot.at[0]), y: near2(spot.at[1]) })); } catch { /* as above */ } };


  const forget = () => { pendingSeat.current=""; let ok = true; try { localStorage.removeItem(KEEP); localStorage.removeItem(KEEP_WARD); } catch { ok = false; } setSpot(null); setSf(null); setPs(""); setMsg(ok ? "Done. This device no longer remembers your seat, ward or village." : "This browser did not let us clear it. Please clear this site’s data in your browser settings."); };
  const file = sf && slugOf(sf.st) === ps ? sf : null, me = spot ? sts?.st[spot.slug] : undefined, at = spot?.seat ? seats?.[spot.slug]?.[spot.seat] : undefined;
  const mla = spot && file?.seats.find((r) => r[0] === spot.seat), mp = spot?.pc && nat ? nat.mp[spot.pc] : null;
  const now = spot ? cur?.ac[`${spot.slug}/${spot.seat}`] : undefined, gone = now && now.k !== "nopaper" ? now : undefined, noPaper = now?.k === "nopaper" ? now : undefined, later = spot?.pc ? cur?.ls[spot.pc] : undefined;
  const own = noPaper?.w, paper: Per | undefined = spot && noPaper && own && own.c !== null ? { nk: mlaKey(spot.slug, spot.seat, own.n), n: noPaper.n, p: own.p, c: own.c, v: own.v, y: own.y, own: true } : undefined;
  const pcName = mp && spot ? seatLabel(spot.pc,mp.seat) : "";
  const rec = (r: Row): Per => ({ nk: mlaKey(ps, r[0], r[3]), n: r[3], p: r[4], c: r[9], s: r[10], t: r[7], off: r[12], v: Array.isArray(r[13]) && r[13][0] !== "aside" ? 1 : 0 });
  const seatName = (i: string) => file?.seats.find((r) => r[0] === i)?.[1] ?? file?.vac.find((v) => v[0] === i)?.[1] ?? seats?.[ps]?.[i]?.[2] ?? acLabel(i);
  const cm = me?.cm, cmRow = cm?.seat && file ? file.seats.find((r) => r[0] === cm.seat) : undefined, rs = nat && spot ? nat.rs[key(spot.st)] ?? nat.rs[bare(spot.st)] ?? [] : [];
  const td = spot?.slug === "telangana" && tel ? tel.ac.find((q) => q[0] === spot.seat)?.[2] : undefined, mlcT = td ? tel!.mlc.filter((m) => m.d.includes(td)) : [], council = me?.mlc ?? [], mine = at ? council.filter((m) => m.d.includes(at[1])) : [], body = spot?.slug === "telangana" ? tel?.body[spot.seat] : undefined;
  const mlcRow = (m: Mlc) => <li key={m.n + m.a}><b>{m.n}</b> {m.p && <span className="chip small" style={{ "--c": pc(m.p) } as React.CSSProperties}>{pn(m.p)}</span>}
    <span className="small soft">{m.of === "Nominated" ? "Nominated by the Governor" : `Elected by ${m.of === "MLAs" ? "MLAs" : m.of.toLowerCase()}${m.a ? ` in ${m.a}` : ""}`}</span>
    <span className="small" style={{ display: "block" }}>{m.c !== undefined ? <><b className={m.c ? "red" : ""}>{m.c === 0 ? "No criminal cases" : m.c === 1 ? "1 criminal case" : `${m.c} criminal cases`}</b>{!!m.v && <b className="red">, {m.v === 1 ? "1 conviction" : `${m.v} convictions`}</b>} <a href={m.u}>declared{m.y ? ` in ${m.y}` : ""}</a>{m.w && <span className="soft" style={{ display: "block" }}>{m.w}</span>}{spot && <Since small k={mlcKey(spot.slug, m.n)} />}</> : <span className="soft">{m.np}{m.u && <> <a href={m.u}>See the paper</a></>}</span>}</span></li>;
  const card = (x: Per, href?: string, sub?: string) => (
    <article key={x.n} className={`pol${x.c ? " bad" : ""}`} style={{ "--c": pc(x.p) } as React.CSSProperties}>
      <div className="who"><h3>{href ? <a href={href}>{x.n}</a> : x.n}</h3><p><span className="chip">{pn(x.p)}</span>{sub && <span className="soft"> {sub}</span>}</p></div>
      {x.c === undefined ? <p className="none">We hold no sworn record for this person yet.</p> : <dl>
        <div className={x.c ? "red" : ""}><dt>Criminal cases declared</dt><dd>{x.c}</dd></div>{x.s !== undefined && <div className={x.s ? "red" : ""}><dt>Serious charges, ADR classification</dt><dd>{x.s}</dd></div>}{x.t !== undefined && <div><dt>Declared assets</dt><dd>{money(x.t)}</dd></div>}</dl>}
      {x.k && <p className="off">{x.k}.</p>}
      {x.u && <p className="more"><a href={x.u}>Sworn in {x.y}. See the affidavit</a></p>}
      {x.own && <p className="more">Sworn in {x.y}. <a href={PORTAL}>Find the paper by name on the Election Commission’s portal</a></p>}
      {!!x.off && open(x.id, x.off).length > 0 && <p className="off">Types of case declared: {open(x.id, x.off).map((k) => offence[k]).join(", ")}.</p>}
      {!!x.v && courtOf(x.id) ? <p className="off"><b>Conviction: {courtOf(x.id)!.head.toLowerCase()}.</b> {courtOf(x.id)!.out}</p> : !!x.v && <p className="off"><b>{x.v === 1 ? "Declared a conviction." : `Declared ${x.v} convictions.`}</b> {x.own ? "The paper gives the punishment for each." : "The report card gives the punishment. Many are small fines."}</p>}
      {(x.nk || x.id) && <Since small k={x.nk ?? mpKey(x.id!)} />}
      {href && <p className="more"><a href={href}>Full report card</a></p>}
    </article>);
  const all: Per[] = [...(mla && !gone ? [rec(mla)] : []), ...(paper ? [paper] : []), ...mlcT, ...mine, ...(mp && !mp.vac ? [mp] : []), ...rs, ...(cmRow ? [rec(cmRow)] : []), ...(nat ? [nat.pm] : [])], uniq = [...new Map(all.map((x) => [x.n, x])).values()], known = uniq.filter((x) => x.c !== undefined), accused = known.filter((x) => x.c);
  return (
    <div className="here">
      <div className="here-ask"><button className="btn big" onClick={locate} disabled={busy}>{busy ? "Finding you…" : spot ? "Find me again" : "Use my location"}</button>
        <p className="small soft">Your exact position is used only in your browser. If you choose a seat, ward or village, this device may remember it. Our host receives requests for map and directory files, which can show the state or district you looked up. <a href="/privacy/#location">Privacy policy</a>.</p>
        <button className="link" style={{ marginTop: 0, paddingTop: 6 }} onClick={forget}>Forget my area</button></div>
      {msg && <p className="note" role="status">{msg}</p>}
      <div className="pick"><label htmlFor="here-st">Or choose</label><div className="pick-or" style={{ marginTop: 8 }}>
        <select id="here-st" value={ps} onChange={(e) => pickState(e.target.value)}><option value="">State or union territory</option>{states.map((s) => <option key={s.slug} value={s.slug}>{s.st}</option>)}</select>
        {direct && region.direct.length > 1 && <select aria-label="Lok Sabha seat" value={spot?.pc ?? ""} onChange={(e)=>{
          const pc=e.target.value;
          setSpot(pc ? {pc,st:region.st,slug:ps,seat:"",ask:[],alt:[]} : null);
        }}><option value="">Choose your Lok Sabha seat</option>{region.direct.map(p=><option key={p.id} value={p.id}>{p.n}</option>)}</select>}
        {file && seats?.[ps] && <select aria-label="Assembly seat" value={spot?.seat ?? ""} onChange={(e) => choose(e.target.value)}><option value="">Choose your assembly seat</option>{Object.keys(seats[ps]).map(i=>[i,seatName(i)]).sort((a,b)=>a[1].localeCompare(b[1])).map(([i,n])=><option key={i} value={i}>{n}</option>)}</select>}
      </div></div>
      {region && <p className="small soft" style={{marginTop:16}}>{direct && "This union territory has no legislative assembly. "}<a href={`/places/?state=${ps}`}>Browse local bodies and villages in {region.st}</a></p>}

      {spot && nat && cur && <div aria-live="polite" ref={res} className="here-r">
        <h2 className="here-t">{spot.seat ? seatName(spot.seat) : pcName || spot.st}<small>{spot.st}</small></h2>
        {spot.ask.length > 0 && <div className="edge"><p><b>Which of these is your seat?</b> The public map is not exact enough here to say. It is printed on your voter ID card. We will remember your answer on this phone.</p>{spot.ask.map((a) => <button key={a.seat} onClick={() => pick(a)}>{seatName(a.seat)}</button>)}<p className="small soft">Not here? Choose it from the list above.</p></div>}
        {spot.alt.length > 0 && <div className="edge"><p>{spot.saved ? "Not your seat? Switch:" : "You are close to a border. If this is not where you vote, switch:"}</p>{spot.alt.filter((a) => a.seat !== spot.seat).map((a) => <button key={a.seat} onClick={() => { try { if (spot.saved && spot.at) localStorage.setItem(KEEP, JSON.stringify({ slug: spot.slug, seat: a.seat, x: near2(spot.at[0]), y: near2(spot.at[1]) })); } catch { /* as above */ } setSpot({ ...spot, seat: a.seat, pc: a.pc, alt: [...spot.alt.filter((q) => q.seat !== a.seat), { seat: spot.seat, pc: spot.pc, m: a.m }] }); }}>{seatName(a.seat)}</button>)}</div>}
        <p className="here-sum"><b className={accused.length ? "red" : ""}>{accused.length}</b> of the {known.length} people we hold a sworn record for have declared criminal cases.</p>
        <ol className="ladder">
          {spot.slug && <li><h4>Your ward<small>Town or village council</small></h4><a href={`/places/?state=${spot.slug}`}>Check the local directory</a>{body && <div className="gap" style={{ marginBottom: 18 }}><b>{body.b}</b><p>{body.t} <a href={body.u}>Official site</a></p></div>}<Ward key={spot.slug} slug={spot.slug} state={spot.st} at={spot.at} pn={pn} pc={pc} /></li>}
          {spot.slug && !direct && <li><h4>Your MLA<small>{spot.seat ? `${seatName(spot.seat)}, state assembly` : "State assembly"}</small></h4>{gone ? <><div className="gap"><b>{gone.k === "vacant" ? "This seat is empty" : gone.n}</b><p>{gone.k === "changed" && gone.p ? `${pn(gone.p)}. ` : ""}{told(gone)}{gone.src && <> <a href={gone.src[1]}>{gone.src[0]}</a>.</>}{gone.k === "changed" && " We hold no sworn record for the new MLA yet."}</p></div>{mla && <p className="off"><a href={`/mlas/?state=${ps}&seat=${spot.seat}`}>What {mla[3]} swore when elected in {mla[17]}</a></p>}</> : mla ? card(rec(mla), `/mlas/?state=${ps}&seat=${spot.seat}`, `Elected ${mla[17]}`) : paper ? <>{card(paper)}<p className="small soft">{told(noPaper!)}{noPaper!.src && <> <a href={noPaper!.src[1]}>{noPaper!.src[0]}</a>.</>} {own!.s}{own!.u && <> <a href={own!.u[1]}>{own!.u[0]}</a>.</>} A later change may be missing.</p></> : noPaper ? <div className="gap"><b>{noPaper.n}</b><p>{noPaper.t && `${noPaper.t}. `}{own?.s && <><b>{own.s}</b> <a href={PORTAL}>Election Commission’s portal</a>. </>}{told(noPaper)}{noPaper.src && <> <a href={noPaper.src[1]}>{noPaper.src[0]}</a>.</>} A later change may be missing.</p></div> : spot.seat ? <div className="gap"><b>No record</b><p>ADR’s list of sitting MLAs has no entry for this seat.</p></div> : <div className="gap"><b>Pick your seat above</b><p>Then we can show your MLA.</p></div>}</li>}
          {mlcT.length > 0 && <li><h4>Your MLCs<small>State council. Graduates, teachers or local bodies vote for them, not everyone.</small></h4>{mlcT.map((m) => card(m, undefined, `Elected by ${m.of.toLowerCase()}`))}</li>}
          {council.length > 0 && <li><h4>State council<small>{council.length} members (MLCs). Graduates, teachers, local bodies or MLAs vote for them, not everyone.</small></h4>
            {(() => { const k = council.filter((m) => m.c !== undefined), x = k.filter((m) => m.c); return k.length ? <p className="here-sum" style={{ marginTop: 0 }}><b className={x.length ? "red" : ""}>{x.length}</b> of the {k.length} whose sworn papers we could read declared criminal cases.</p> : null; })()}
            {mine.length > 0 && <ul className="mlcs">{mine.map(mlcRow)}</ul>}
            <details><summary>{mine.length ? `The other ${council.length - mine.length} members` : `All ${council.length} members`}</summary><ul className="mlcs">{council.filter((m) => !mine.includes(m)).sort((m, n) => (n.c ?? -1) - (m.c ?? -1)).map(mlcRow)}</ul></details>
            <p className="small soft">Case counts are what each member swore in their own affidavit, read off the scanned page by AI. New papers are shown only if two reads of the page agree and match the list of cases, a check of the latest news finds nothing that contradicts them, and a person approves every count above zero. Open the paper to check it yourself. A pending case is an accusation, not a conviction. {mine.length > 0 && "Some graduate and teacher seats that cover you may be in the longer list."}</p>
            {me?.note && <p className="small soft">{me.note.t} <a href={me.note.u}>Official source</a></p>}</li>}
          {me?.note && !council.length && <li><h4>State council</h4><div className="gap"><b>Not loaded</b><p>{me.note.t} <a href={me.note.u}>Official site</a></p></div></li>}
          <li><h4>Your MP<small>{mp ? `${pcName}, Lok Sabha` : "Lok Sabha"}</small></h4>{!mp ? <div className="gap"><b>Pick your seat above</b><p>Then we can show your MP. You can also <a href="/compare/">find your constituency by name</a>.</p></div> : mp.vac ? <div className="gap"><b>This seat is empty</b><p>{later ? told(later, "MP") : mp.vac}{later?.src && <> <a href={later.src[1]}>{later.src[0]}</a>.</>}</p></div> : card(mp, mp.id ? `/politicians/${mp.id}/` : undefined, mp.id ? "Elected 2024" : "Elected at a by-election")}{later?.k === "member" && <p className="off">{told(later)}{later.src && <> <a href={later.src[1]}>{later.src[0]}</a>.</>}</p>}</li>
          {rs.length > 0 && <li><h4>Your state in the Rajya Sabha<small>{rs.length} {rs.length === 1 ? "member" : "members"}, chosen by MLAs</small></h4><div className="tw"><table><thead><tr><th>Name</th><th className="n">Cases</th><th className="n">Serious charges</th><th className="n">Wealth</th></tr></thead><tbody>{[...rs].sort((a, b) => (b.c ?? -1) - (a.c ?? -1)).map((r) => <tr key={r.n}><td><b>{r.u ? <a href={r.u}>{r.n}</a> : r.n}</b><br /><span className="chip small" style={{ "--c": pc(r.p) } as React.CSSProperties}>{pn(r.p)}</span>{r.k && <span className="small soft" style={{ display: "block" }}>{r.k}</span>}<Since small k={rsKey(r.n ?? "")} /></td>{r.c === undefined ? <td colSpan={3} className="soft">No sworn record loaded</td> : <><td className={`n${r.c ? " red" : ""}`}><b>{r.c}</b></td><td className="n">{r.s ?? ""}</td><td className="n">{r.t === undefined ? "" : money(r.t)}</td></>}</tr>)}</tbody></table></div></li>}
          {spot.slug && !direct && <li><h4>Chief Minister<small>{spot.st}</small></h4>{cm ? <>{cmRow ? card({ ...rec(cmRow), n: cm.n }, `/mlas/?state=${ps}&seat=${cm.seat}`, `MLA for ${cmRow[1]}`) : <div className="gap"><b>{cm.n}</b><p>We hold no sworn record for this Chief Minister yet.</p></div>}{cm.src === "house" && <p className="small soft">Named by <a href={cm.u}>the state legislature’s site</a>. We could not confirm it on a second official site.</p>}</> : <div className="gap"><b>Not loaded yet</b></div>}</li>}
          <li><h4>Prime Minister<small>India</small></h4>{card(nat.pm, `/politicians/${nat.pm.id}/`, `MP for ${nat.pm.seat}`)}</li>
        </ol>
        <p className="src">Members as listed by Parliament on {new Date(nat.asof).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}. Chief Ministers and state councils as listed by official state sites{sts ? ` on ${new Date(sts.asof).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}` : ""}. Seat borders: official state maps in Telangana, Karnataka, Andhra Pradesh and Delhi; a public copy of the government’s national map elsewhere, with volunteer copies of the redrawn maps for Assam and Jammu and Kashmir. <a href="/sources/">How exact are they?</a></p>
      </div>}
    </div>
  );
}
