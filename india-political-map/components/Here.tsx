"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MlaState } from "@/lib/mla";
type Per = { n?: string; p?: string; id?: string; c?: number; s?: number; v?: number; t?: number; off?: string[]; vac?: string; u?: string; y?: number; k?: string };
type Mp = Per & { seat: string; st: string; slug: string };
type Nat = { asof: string; pm: Mp; mp: Record<string, Mp>; rs: Record<string, Per[]> };
type Tel = { ac: [string, number, string, number[][]][]; mlc: (Per & { n: string; p: string; of: string; d: string[] })[]; cm: { n: string; p: string; seat: string }; body: Record<string, { b: string; t: string; u: string }> };
type Row = [string, string, string, string, string, number | null, string, number, number, number, number, string | null, string[], [string, string] | 0 | null, string | null, number, number | null, number];
type StFile = { st: string; seats: Row[]; vac: [string, string, string, string, string][] };
type Spot = { pc: string; st: string; seat: string; alt: { seat: string; pc: string; m: number }[]; acc: number | null };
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

export default function Here({ states, offence, parties }: { states: MlaState[]; offence: Record<string, string>; parties: Record<string, [string, string]> }) {
  const [spot, setSpot] = useState<Spot | null>(null), [nat, setNat] = useState<Nat | null>(null), [tel, setTel] = useState<Tel | null>(null), [sf, setSf] = useState<StFile | null>(null), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [ps, setPs] = useState("");
  const res = useRef<HTMLDivElement>(null), started = useRef(false);
  const pn = (k?: string) => (!k ? "" : k === "IND" ? "Independent" : parties[k]?.[0] ?? k), pc = (k?: string) => parties[k ?? ""]?.[1] ?? "#8a8a8a";
  const slugOf = useCallback((st: string) => states.find((s) => key(s.st).replace("and", "") === key(st).replace("and", ""))?.slug ?? "", [states]);
  const place = useCallback(async (x: number, y: number, acc: number) => {
    const [N, P] = await Promise.all([J<Nat>("/data/here/national.json"), J<[number, number[][]][]>("/data/here/pc.json")]); setNat(N);
    let hit = P.find(([, r]) => test(r, x, y).inside); if (!hit) { const near = P.map((p) => ({ p, d: test(p[1], x, y).d })).sort((a, b) => a.d - b.d)[0]; if (near.d < 5000) hit = near.p; }
    if (!hit) { setMsg("That spot is outside India, so we have nobody to show. Choose a state below."); return; }
    let s: Spot = { pc: String(hit[0]), st: N.mp[hit[0]].st, seat: "", alt: [], acc };
    const T = await J<Tel>("/data/here/telangana.json"); const A = T.ac.map((a) => ({ a, ...test(a[3], x, y) })), own = A.find((q) => q.inside);     // the state's own map decides here
    if (own) { setTel(T); s = { ...s, st: "Telangana", seat: own.a[0], pc: String(own.a[1]), alt: A.filter((q) => q !== own && q.d < Math.max(700, Math.min(acc, 3000))).sort((a, b) => a.d - b.d).slice(0, 3).map((q) => ({ seat: q.a[0], pc: String(q.a[1]), m: Math.round(q.d / 50) * 50 })) }; }
    setMsg(""); setSpot(s); setPs(slugOf(s.st));
  }, [slugOf]);
  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) { setMsg("This browser cannot share a location. Choose your state below."); return; }
    setBusy(true); setMsg("");
    navigator.geolocation.getCurrentPosition((p) => { place(p.coords.longitude, p.coords.latitude, p.coords.accuracy).catch(() => setMsg("The map did not load. Check your connection and try again.")).finally(() => setBusy(false)); },
      (e) => { setBusy(false); setMsg(e.code === 1 ? "Location is turned off for this app. Allow it in your phone’s settings, or choose your state below." : "Your phone could not find its position. Try again near a window, or choose your state below."); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  }, [place]);
  useEffect(() => { if (started.current) return; started.current = true; const q = new URLSearchParams(location.search); if (q.has("auto")) queueMicrotask(locate); }, [locate]);
  // the state's MLAs, once we know the state
  useEffect(() => {
    if (!ps) return; let dead = false; J<StFile>(`/data/m/${ps}.json`).then((f) => !dead && setSf(f)).catch(() => !dead && setMsg("This state did not load. Try again."));
    if (!nat) J<Nat>("/data/here/national.json").then((n) => !dead && setNat(n)).catch(() => {});
    if (ps === "telangana" && !tel) J<Tel>("/data/here/telangana.json").then((t) => !dead && setTel(t)).catch(() => {});
    return () => { dead = true; };
  }, [ps, nat, tel]);
  useEffect(() => { if (spot && nat) res.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [spot, nat]);
  const choose = (seat: string) => { const a = tel?.ac.find((q) => q[0] === seat); setSpot((s) => ({ pc: ps === "telangana" && a ? String(a[1]) : s && slugOf(s.st) === ps ? s.pc : "", st: sf?.st ?? "", seat, alt: s?.alt ?? [], acc: s?.acc ?? null })); };
  const pickState = (s: string) => { setPs(s); setSf(null); setSpot(null); };

  const file = sf && slugOf(sf.st) === ps ? sf : null, isT = ps === "telangana" && !!tel, ac = isT && spot ? tel!.ac.find((q) => q[0] === spot.seat) : undefined;
  const mla = spot && file?.seats.find((r) => r[0] === spot.seat), vac = spot && file?.vac.find((v) => v[0] === spot.seat), mp = spot?.pc && nat ? nat.mp[spot.pc] : null;
  const rec = (r: Row): Per => ({ n: r[3], p: r[4], c: r[9], s: r[10], t: r[7], off: r[12], v: Array.isArray(r[13]) && r[13][0] !== "aside" ? 1 : 0 });
  const seatName = (i: string) => file?.seats.find((r) => r[0] === i)?.[1] ?? file?.vac.find((v) => v[0] === i)?.[1] ?? i.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
  const cmRow = isT && file ? file.seats.find((r) => r[0] === tel!.cm.seat) : undefined, rs = nat && spot ? nat.rs[key(spot.st)] ?? nat.rs[key(spot.st).replace("and", "")] ?? [] : [], mlc = ac ? tel!.mlc.filter((m) => m.d.includes(ac[2])) : [];
  const card = (x: Per, href?: string, sub?: string) => (
    <article key={x.n} className={`pol${x.c ? " bad" : ""}`} style={{ "--c": pc(x.p) } as React.CSSProperties}>
      <div className="who"><h3>{href ? <a href={href}>{x.n}</a> : x.n}</h3><p><span className="chip">{pn(x.p)}</span>{sub && <span className="soft"> {sub}</span>}</p></div>
      {x.c === undefined ? <p className="none">We hold no sworn record for this person yet.</p> : <dl>
        <div className={x.c ? "red" : ""}><dt>Criminal cases</dt><dd>{x.c}</dd></div>{x.s !== undefined && <div className={x.s ? "red" : ""}><dt>Serious charges</dt><dd>{x.s}</dd></div>}{x.t !== undefined && <div><dt>Declared wealth</dt><dd>{money(x.t)}</dd></div>}</dl>}
      {x.k && <p className="off">{x.k}.</p>}
      {x.u && <p className="more"><a href={x.u}>Sworn in {x.y}. See the affidavit</a></p>}
      {!!x.off?.length && <p className="off">Accused of: {x.off.map((k) => offence[k]).join(", ")}.</p>}
      {!!x.v && <p className="off"><b>{x.v === 1 ? "Declared a conviction." : `Declared ${x.v} convictions.`}</b> The report card gives the punishment. Many are small fines.</p>}
      {href && <p className="more"><a href={href}>Full report card</a></p>}
    </article>);
  const all: Per[] = [...(mla ? [rec(mla)] : []), ...mlc, ...(mp && !mp.vac ? [mp] : []), ...rs, ...(cmRow ? [rec(cmRow)] : []), ...(nat ? [nat.pm] : [])], uniq = [...new Map(all.map((x) => [x.n, x])).values()], known = uniq.filter((x) => x.c !== undefined), accused = known.filter((x) => x.c);
  return (
    <div className="here">
      <div className="here-ask"><button className="btn big" onClick={locate} disabled={busy}>{busy ? "Finding you…" : spot ? "Find me again" : "Use my location"}</button>
        <p className="small soft">Your location stays on this device. We never receive it.</p></div>
      {msg && <p className="note" role="status">{msg}</p>}
      <div className="pick"><label htmlFor="here-st">Or choose</label><div className="pick-or" style={{ marginTop: 8 }}>
        <select id="here-st" value={ps} onChange={(e) => pickState(e.target.value)}><option value="">Choose your state</option>{states.map((s) => <option key={s.slug} value={s.slug}>{s.st}</option>)}</select>
        {file && <select aria-label="Assembly seat" value={spot?.seat ?? ""} onChange={(e) => choose(e.target.value)}><option value="">Choose your assembly seat</option>{[...file.seats.map((r) => [r[0], r[1]]), ...file.vac.map((v) => [v[0], v[1]])].sort((a, b) => a[1].localeCompare(b[1])).map(([i, n]) => <option key={i} value={i}>{n}</option>)}</select>}
      </div></div>

      {spot && nat && <div aria-live="polite" ref={res} className="here-r">
        <h2 className="here-t">{spot.seat ? seatName(spot.seat) : mp?.seat}<small>{spot.st}</small></h2>
        {spot.alt.length > 0 && <div className="edge"><p>You are close to a border. If this is not where you vote, switch:</p>{spot.alt.filter((a) => a.seat !== spot.seat).map((a) => <button key={a.seat} onClick={() => setSpot({ ...spot, seat: a.seat, pc: a.pc, alt: [...spot.alt.filter((q) => q.seat !== a.seat), { seat: spot.seat, pc: spot.pc, m: a.m }] })}>{seatName(a.seat)}</button>)}</div>}
        <p className="here-sum"><b className={accused.length ? "red" : ""}>{accused.length}</b> of the {known.length} people we hold a sworn record for have declared criminal cases.</p>
        <ol className="ladder">
          <li><h4>Your ward</h4>{ac && tel!.body[spot.seat] ? <div className="gap"><b>{tel!.body[spot.seat].b}</b><p>{tel!.body[spot.seat].t} <a href={tel!.body[spot.seat].u}>Official site</a></p></div> : <div className="gap"><b>Not loaded yet</b><p>We have not found an official list of ward members, with sworn records, for this place.</p></div>}</li>
          <li><h4>Your MLA<small>{spot.seat ? `${seatName(spot.seat)}, state assembly` : "State assembly"}</small></h4>{mla ? card(rec(mla), `/mlas/?state=${ps}&seat=${spot.seat}`, `Elected ${mla[17]}`) : vac ? <div className="gap"><b>This seat is empty</b></div> : spot.seat ? <div className="gap"><b>No record</b><p>ADR’s list of sitting MLAs has no entry for this seat.</p></div> : <div className="gap"><b>One more step</b><p>Choose your assembly seat above to see your MLA. We only have exact assembly borders for Telangana so far.</p></div>}</li>
          {mlc.length > 0 && <li><h4>Your MLCs<small>State council. Graduates, teachers or local bodies vote for them, not everyone.</small></h4>{mlc.map((m) => card(m, undefined, `Elected by ${m.of.toLowerCase()}`))}</li>}
          {(mp || !spot.pc) && <li><h4>Your MP<small>{mp ? `${mp.seat}, Lok Sabha` : "Lok Sabha"}</small></h4>{!mp ? <div className="gap"><b>We need your location for this</b><p>Tap “Use my location”, or <a href="/compare/">find your constituency by name</a>.</p></div> : mp.vac ? <div className="gap"><b>This seat is empty</b><p>{mp.vac}</p></div> : card(mp, mp.id ? `/politicians/${mp.id}/` : undefined, mp.id ? "Elected 2024" : "Elected after 2024")}</li>}
          {rs.length > 0 && <li><h4>Your state in the Rajya Sabha<small>{rs.length} {rs.length === 1 ? "member" : "members"}, chosen by MLAs</small></h4><div className="tw"><table><thead><tr><th>Name</th><th className="n">Cases</th><th className="n">Serious charges</th><th className="n">Wealth</th></tr></thead><tbody>{[...rs].sort((a, b) => (b.c ?? -1) - (a.c ?? -1)).map((r) => <tr key={r.n}><td><b>{r.u ? <a href={r.u}>{r.n}</a> : r.n}</b><br /><span className="chip small" style={{ "--c": pc(r.p) } as React.CSSProperties}>{pn(r.p)}</span>{r.k && <span className="small soft" style={{ display: "block" }}>{r.k}</span>}</td>{r.c === undefined ? <td colSpan={3} className="soft">No sworn record loaded</td> : <><td className={`n${r.c ? " red" : ""}`}><b>{r.c}</b></td><td className="n">{r.s ?? ""}</td><td className="n">{r.t === undefined ? "" : money(r.t)}</td></>}</tr>)}</tbody></table></div></li>}
          <li><h4>Chief Minister<small>{spot.st}</small></h4>{cmRow ? card(rec(cmRow), `/mlas/?state=telangana&seat=${tel!.cm.seat}`, `MLA for ${cmRow[1]}`) : <div className="gap"><b>Not loaded yet</b><p>We have an official source for Telangana’s Chief Minister only, so far.</p></div>}</li>
          <li><h4>Prime Minister<small>India</small></h4>{card(nat.pm, `/politicians/${nat.pm.id}/`, `MP for ${nat.pm.seat}`)}</li>
        </ol>
        <p className="src">Members as listed by Parliament on {new Date(nat.asof).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}. Telangana’s council list carries no date.</p>
      </div>}
    </div>
  );
}
