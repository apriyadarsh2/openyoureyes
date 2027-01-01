"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Since from "@/components/Since";
import type { MlaState } from "@/lib/mla";
import { filedKey, mlaKey, newsOf } from "@/lib/news";
import { hits } from "@/lib/find";
import { PORTAL, told, type Current, type Now } from "@/lib/seat";
const label = (i: string) => i.replace(/-(sc|st)$/, "").split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
type Link = { ls: string; c: number; s: number; v: number; t: number; off: string[]; won: number; id: string | null; a: number | null };
type Row = [string, string, string, string, string, number | null, string, number, number, number, number, string | null, string[], [string, string] | 0 | null, string | null, number, number | null, number];
type Ann = [string, string, string, number, Link | null];
type Filed = { asof: string; rows: Record<string, [string, string, string, { c: number; v: number; t?: number; nc?: string; ok?: string }?][]> };
type File = { st: string; seats: Row[]; vac: [string, string, string, string, string, string?][]; ann: Record<string, Ann[]>; src: Record<string, [string, string]> };
const money = (v: number) => (v >= 1e7 ? `₹${(v / 1e7).toLocaleString("en-IN", { maximumFractionDigits: v >= 1e9 ? 0 : 1 })} crore` : v >= 1e5 ? `₹${(v / 1e5).toLocaleString("en-IN", { maximumFractionDigits: 1 })} lakh` : v ? `₹${v.toLocaleString("en-IN")}` : "Nothing");

export default function MlaTool({ states, offence, parties, path }: { states: MlaState[]; offence: Record<string, string>; parties: Record<string, [string, string]>; path: string }) {
  const [st, setSt] = useState(""), [id, setId] = useState(""), [d, setD] = useState<File | null>(null), [q, setQ] = useState(""), [by, setBy] = useState<"c" | "t" | "n">("c"), [n, setN] = useState(25), [err, setErr] = useState(false), [filed, setFiled] = useState<Filed | null>(null), [cur, setCur] = useState<Current | null>(null), [go, setGo] = useState(0);
  const card = useRef<HTMLDivElement>(null), jump = useRef(false);
  useEffect(() => {
    const read = () => { const u = new URLSearchParams(location.search), s = u.get("state") ?? ""; if (states.some((x) => x.slug === s)) { setSt(s); setId(u.get("seat") ?? ""); } };
    read(); addEventListener("popstate", read); return () => removeEventListener("popstate", read);
  }, [states]);
  // without this file the page could call a former MLA “your MLA”, so nothing is shown until it is here
  useEffect(() => { let dead = false; fetch("/data/current.json").then((r) => { if (!r.ok) throw 0; return r.json(); }).then((x) => !dead && setCur(x)).catch(() => !dead && setErr(true)); return () => { dead = true; }; }, [go]);
  useEffect(() => {
    if (!st) return; let dead = false;
    fetch(`/data/m/${st}.json`).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((x) => { if (!dead) { setD(x); setErr(false); } }).catch(() => !dead && setErr(true));
    if (states.find((x) => x.slug === st)?.next) fetch(`/data/filed/${st}.json`).then((r) => (r.ok ? r.json() : null)).then((x) => !dead && setFiled(x)).catch(() => !dead && setFiled(null));
    return () => { dead = true; };
  }, [st, states, go]);
  useEffect(() => { if (jump.current && d && id) { jump.current = false; card.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } }, [d, id]);
  const url = (s: string, i: string) => history.replaceState(null, "", `${path}?state=${s}${i ? `&seat=${i}` : ""}`);
  const pickState = (s: string) => { if (s === st) return; setSt(s); setId(""); setD(null); setFiled(null); setQ(""); setN(25); url(s, ""); };
  const pick = (i: string) => { jump.current = true; setId(i); setQ(""); url(st, i); };
  const S = states.find((x) => x.slug === st), pn = (k: string) => (k === "IND" ? "Independent" : parties[k]?.[0] ?? k), pc = (k: string) => parties[k]?.[1] ?? "#8a8a8a";
  // sitting MLAs who are not in ADR’s report: we read their papers ourselves
  const ours = useMemo(() => Object.entries(cur?.ac ?? {}).filter(([k, x]) => st && k.startsWith(`${st}/`) && x.k === "nopaper" && x.w).map(([k, x]) => [k.slice(st.length + 1), x] as [string, Now]), [cur, st]);
  const names = useMemo(() => (d ? [...ours.map(([i]) => ({ i, s: label(i), r: "" })), ...d.seats.map((r) => ({ i: r[0], s: r[1], r: r[2] })), ...d.vac.map((v) => ({ i: v[0], s: v[1], r: "" }))].sort((a, b) => a.s.localeCompare(b.s)) : []), [d, ours]);
  const list = useMemo(() => { if (!d) return []; const r = d.seats.filter((x) => hits(q, x[1], x[3]) || (d.ann[x[0]] ?? []).some((a) => hits(q, a[0]))); return r.sort((a, b) => (by === "n" ? a[1].localeCompare(b[1]) : by === "t" ? b[7] - a[7] : b[9] - a[9] || b[10] - a[10])); }, [d, q, by]);
  const row = d?.seats.find((r) => r[0] === id), vac = d?.vac.find((v) => v[0] === id), now = cur?.ac[`${st}/${id}`], gone = now && now.k !== "nopaper" ? now : undefined, nowOf = (i: string) => { const x = cur?.ac[`${st}/${i}`]; return x && x.k !== "nopaper" ? x : undefined; }, empty = Object.entries(cur?.ac ?? {}).filter(([k, x]) => k.startsWith(`${st}/`) && x.k === "vacant").length, ann = d?.ann[id] ?? [], other = ann.filter((a) => !a[3]);
  const of = (r: Row) => { const t = r[12].map((k) => offence[k]).join(", "); return !r[9] ? "Nothing declared" : r[13] !== null ? t || "Other offences" : t ? `${t}, and maybe more` : "Not named in our source"; };
  return (
    <div className="mla">
      <div className="pick">
        <label htmlFor="mla-st">Your state</label>
        <div className="pick-or" style={{ marginTop: 8 }}>
          <select id="mla-st" value={st} onChange={(e) => pickState(e.target.value)}><option value="">Choose your state</option>{states.map((s) => <option key={s.slug} value={s.slug}>{s.st}</option>)}</select>
          {d && <select aria-label="Assembly seat" value={id} onChange={(e) => pick(e.target.value)}><option value="">Choose your assembly seat</option>{names.map((s) => <option key={s.i} value={s.i}>{s.s}{s.r ? ` (${s.r})` : ""}</option>)}</select>}
        </div>
      </div>
      {err && <p className="note" role="alert">{st ? "This state" : "The list of seats"} did not load. Check your connection. <button type="button" className="link" style={{ marginTop: 0 }} onClick={() => { setErr(false); setGo(go + 1); }}>Try again</button></p>}
      {st && !(d && cur) && !err && <p className="soft" style={{ marginTop: 24 }}>Loading {S?.st}…</p>}
      <div ref={card} style={{ scrollMarginTop: 84 }}>{d && cur && id && !row && !vac && ours.filter(([i]) => i === id).map(([i, x]) => <div key={i}>
        <div className="cmp-h"><h2>{label(i)}<small>{d.st}</small></h2></div>
        <div className="cards" style={{ "--n": 1 } as React.CSSProperties}><article className="card won" style={{ "--c": pc(x.w!.p) } as React.CSSProperties}>
          <header><span className="pty">{pn(x.w!.p)}</span><h3>{x.n}</h3><b className="stamp">Your MLA</b></header>
          <dl><div className={x.w!.c ? "bad" : ""}><dt>Criminal cases declared</dt><dd className={x.w!.c === null ? "sm" : undefined}>{x.w!.c ?? "Declared, number not known"}</dd></div>
            <div className={x.w!.v ? "bad" : ""}><dt>Convictions declared</dt><dd>{x.w!.v || "None"}</dd></div></dl>
          <Since small k={mlaKey(st, i, x.w!.n)} />
          <p className="src">Sworn in {x.w!.y}. {told(x)}{x.src && <> <a href={x.src[1]}>{x.src[0]}</a>.</>} {x.w!.s}{x.w!.u && <> <a href={x.w!.u[1]}>{x.w!.u[0]}</a>.</>} <a href={PORTAL}>Find the paper by name</a>.</p>
        </article></div></div>)}
      {d && cur && id && (row || vac) && <>
        <div className="cmp-h"><h2>{row?.[1] ?? vac![1]}<small>{d.st}{row?.[2] ? `, reserved (${row[2]})` : ""}</small></h2></div>
        {gone && <p className="note"><b>{gone.k === "vacant" ? "This seat is empty." : `The MLA is now ${gone.n}${gone.p ? `, ${pn(gone.p)}` : ""}.`}</b> {told(gone)}{gone.src && <> <a href={gone.src[1]}>{gone.src[0]}</a>.</>} {row ? "The record below is what the last MLA swore. It says nothing about anyone who comes next." : ""}</p>}
        <div className="cards" style={{ "--n": Math.max(1, (row ? 1 : 0) + other.length) } as React.CSSProperties}>
          {row && <article className={`card${gone ? "" : " won"}`} style={{ "--c": pc(row[4]) } as React.CSSProperties}>
            <header><span className="pty">{pn(row[4])}</span><h3>{row[3]}</h3><b className="stamp">{gone ? "Former MLA" : "Your MLA"}</b>{ann.some((a) => a[3]) && <b className="stamp red">Standing again</b>}</header>
            <dl>
              <div className={row[9] ? "bad" : ""}><dt>Criminal cases declared</dt><dd>{row[9]}</dd></div>
              <div className={row[10] ? "bad" : ""}><dt>Serious charges, ADR classification</dt><dd>{row[10] || "None"}</dd></div>
              {Array.isArray(row[13]) && <div className={row[13][0] === "aside" ? "" : "bad"}><dt>Conviction declared</dt><dd className="sm">{row[13][1]}</dd></div>}
              <div><dt>Types of case declared</dt><dd className="sm">{of(row)}</dd></div>
              <div><dt>Assets declared</dt><dd>{money(row[7])}</dd></div>
              <div><dt>Liabilities declared</dt><dd className="sm">{row[8] ? money(row[8]) : "None"}</dd></div>
              <div><dt>Age and education</dt><dd className="sm">{row[5] ?? "Age not given"}{row[11] ? `, ${row[11]}` : ""}</dd></div>
            </dl>
            <Since small k={mlaKey(st, row[0], row[3])} />
            <p className="src">Sworn when elected in {row[17]}{row[14] ? " (by-election)" : ""}. ADR 2026, page {row[15]}{row[16] ? `; ADR 2022, page ${row[16]}` : ""}.</p>
          </article>}
          {other.map((a) => <article key={a[0]} className="card" style={{ "--c": pc(a[1]) } as React.CSSProperties}>
            <header><span className="pty">{pn(a[1])}</span><h3>{a[4]?.id ? <a href={`/politicians/${a[4].id}/`}>{a[0]}</a> : a[0]}</h3><b className="stamp">Announced</b></header>
            {a[4] ? <><dl>
              <div className={a[4].c ? "bad" : ""}><dt>Criminal cases declared</dt><dd>{a[4].c}</dd></div>
              <div className={a[4].s ? "bad" : ""}><dt>Serious charges, ADR classification</dt><dd>{a[4].s || "None"}</dd></div>
              <div><dt>Types of case declared</dt><dd className="sm">{a[4].off.length ? a[4].off.map((k) => offence[k]).join(", ") : a[4].c ? "Other offences" : "Nothing declared"}</dd></div>
              <div><dt>Assets declared</dt><dd>{money(a[4].t)}</dd></div>
            </dl><p className="src">Sworn in 2024, when {a[4].won ? "elected to" : "standing for"} the Lok Sabha from {a[4].ls}. ADR 2024, Annexures 1 and 2.</p></>
              : <div className="nosworn"><b>Nothing on record yet.</b><p>We found no earlier affidavit we could safely tie to this person. They must swear one when they file their papers. Ask them now.</p></div>}
          </article>)}
        </div>
        {filed?.rows[id]?.length ? <><h3 style={{ marginTop: 36 }}>They have filed their papers</h3><p className="small soft" style={{ marginTop: 6 }}>From the Election Commission, {filed.asof}. Cases are read from each sworn affidavit by machine, and shown only when two readings and the list of cases agree. Each count is checked against the latest news, and a person approves every count above zero before it goes live. You can <a href="https://affidavit.eci.gov.in/">read the affidavit itself</a>.</p>
          <div className="tw" style={{ marginTop: 10 }}><table><thead><tr><th>Name</th><th>Party</th><th>Status</th><th className="n">Cases</th></tr></thead><tbody>{filed.rows[id].map((r, i) => <tr key={i}><td><b>{r[0]}</b><Since small k={filedKey(st, id, r[0], r[1])} /></td><td><span className="chip" style={{ "--c": pc(r[1]), whiteSpace: "normal" } as React.CSSProperties}>{pn(r[1])}</span></td><td>{r[2]}</td>{r[3] ? <><td className={`n${r[3].c ? " red" : ""}`}><b>{r[3].c}</b>{r[3].v ? <><br /><span className="small">{r[3].v} convicted</span></> : null}</td></> : <td className="n soft">Not read yet</td>}</tr>)}</tbody></table></div></> : null}
        {!ann.length && !filed?.rows[id]?.length && S?.next && <p className="soft" style={{ marginTop: 16 }}>No party list we could read names a candidate here yet.</p>}
        {ann.length > 0 && <p className="src">Announced names: <a href={d.src[ann[0][2]][1]}>{d.src[ann[0][2]][0]}</a>. Parties can still change them.{filed && !Object.keys(filed.rows).length ? " Nobody has filed nomination papers." : ""}</p>}
      </>}</div>
      {d && cur && S && <>
        <h2 style={{ marginTop: 64 }}>All of {S.st}</h2>
        <p className="cmp-sum"><b className="red">{S.c}</b> of {S.n} MLAs in ADR’s December 2026 report declared criminal cases, <b className="red">{S.s}</b> of them serious.{empty ? ` ${empty} ${empty === 1 ? "seat is" : "seats are"} empty now.` : ""}{S.ann ? <> <b>{S.ann}</b> candidates announced for 2027.</> : null}</p>
        <div className="ctrls"><input className="in" style={{ flex: "1 1 240px", width: "auto" }} aria-label="Find a seat or a name" placeholder="Find a seat or a name" value={q} onChange={(e) => { setQ(e.target.value); setN(25); }} />
          <div className="seg" role="group" aria-label="Sort by">{([["c", "Most cases"], ["t", "Highest assets"], ["n", "Seat name"]] as const).map(([k, t]) => <button key={k} aria-pressed={by === k} onClick={() => setBy(k)}>{t}</button>)}</div></div>
        <div className="tw" style={{ marginTop: 14 }}><table><thead><tr><th>Seat</th><th>MLA</th><th className="n">Cases</th><th className="n">Assets</th>{S.ann > 0 && <th>Announced for 2027</th>}</tr></thead><tbody>
          {list.slice(0, n).map((r) => <tr key={r[0]} className={r[0] === id ? "on" : ""}><td><button className="rowb" onClick={() => pick(r[0])}>{r[1]}</button></td><td>{r[3]}{nowOf(r[0]) && <span className="small soft"> {nowOf(r[0])!.k === "vacant" ? "Former MLA, seat empty" : `Former MLA, now ${nowOf(r[0])!.n}`}</span>}<br /><span className="chip small" style={{ "--c": pc(r[4]), whiteSpace: "normal" } as React.CSSProperties}>{pn(r[4])}</span></td><td className={`n${r[9] ? " red" : ""}`}><b>{r[9]}</b></td><td className="n">{money(r[7])}</td>{S.ann > 0 && <td>{(d.ann[r[0]] ?? []).map((a) => <span key={a[0]} style={{ display: "block" }}>{a[3] ? "The same MLA" : a[0]} <span className="soft">{a[1]}</span></span>)}</td>}</tr>)}
        </tbody></table></div>
        {ours.length > 0 && <><h3 style={{ marginTop: 36 }}>Not in ADR’s report</h3><p className="small soft" style={{ marginTop: 6 }}>{ours.length === 1 ? "This MLA has" : "These MLAs have"} no profile there, so we read the sworn {ours.length === 1 ? "paper" : "papers"} on the <a href={PORTAL}>Election Commission’s portal</a>. They are not part of the totals above. A pending case is an accusation, not a conviction.</p>
          <div className="tw" style={{ marginTop: 10 }}><table><thead><tr><th>Seat</th><th>MLA</th><th className="n">Cases declared</th><th className="n">Convictions declared</th></tr></thead><tbody>
            {ours.map(([i, x]) => <tr key={i} className={i === id ? "on" : ""}><td><button className="rowb" onClick={() => pick(i)}>{label(i)}</button></td><td>{x.n}{newsOf(mlaKey(st, i, x.w!.n)).some((e) => e.e === "convicted") && <span className="small soft"> Convicted in a case since then</span>}<br /><span className="chip small" style={{ "--c": pc(x.w!.p), whiteSpace: "normal" } as React.CSSProperties}>{pn(x.w!.p)}</span></td><td className={`n${x.w!.c !== 0 ? " red" : ""}`}>{x.w!.c === null ? <span className="small">Not known</span> : <b>{x.w!.c}</b>}</td><td className={`n${x.w!.v ? " red" : ""}`}>{x.w!.v}</td></tr>)}
          </tbody></table></div></>}
        {!list.length && <p style={{ marginTop: 16 }}>Nothing matches “{q}”.</p>}
        {list.length > n && <button className="link" onClick={() => setN(n + 100)}>Show more of {list.length} seats</button>}
      </>}
    </div>
  );
}
