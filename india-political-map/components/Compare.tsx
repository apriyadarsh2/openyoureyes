"use client";
import { seatLabel } from "@/lib/pc";
import { useEffect, useMemo, useRef, useState } from "react";
import { courtOf, custodyOf, open, stands, type Court, type Custody } from "@/lib/court";
import Since from "@/components/Since";
import { mpKey } from "@/lib/news";
import { alsoStood, type Other } from "@/lib/twice";
import { coverage, kinds } from "@/lib/count";
import SeatPicker, { loadSeats, type Seat } from "@/components/SeatPicker";
type C = [string, string, number | null, string | null, number | null, number | null, number | null, number | null, number | null, string[], number, string | null, number | null, number];
type F = Record<string, C[]>;
const YRS = ["2024", "2019", "2014", "2009"];
const money = (v: number | null) => (v === null ? "Not in our source" : v >= 1e7 ? `₹${(v / 1e7).toLocaleString("en-IN", { maximumFractionDigits: v >= 1e9 ? 0 : 1 })} crore` : v >= 1e5 ? `₹${(v / 1e5).toLocaleString("en-IN", { maximumFractionDigits: 1 })} lakh` : `₹${v.toLocaleString("en-IN")}`);
const SRC: Record<string, string> = { "2024": "ADR, Lok Sabha 2024, Annexures 1 and 2", "2019": "ADR, Lok Sabha 2019, Annexure II, and the 2004 to 2019 affidavit file", "2014": "2004 to 2019 affidavit file and ADR’s winners report", "2009": "2004 to 2019 affidavit file and ADR’s winners report" };

export default function Compare({ seat, offence, parties, embedded = false }: { seat?: number; offence: Record<string, string>; parties: Record<string, [string, string]>; embedded?: boolean }) {
  const [id, setId] = useState<number | null>(seat ?? null), [y, setY] = useState("2024"), [d, setD] = useState<F | null>(null), [sel, setSel] = useState<number[]>([]), [seats, setSeats] = useState<Seat[]>([]), [all, setAll] = useState(false), [err, setErr] = useState(false), [go, setGo] = useState(0), [two, setTwo] = useState<Record<string, Record<string, Record<string, Other>>>>({});
  const want = useRef<number[] | null>(null), top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!embedded) loadSeats().then(setSeats).catch(() => {});      // the picker says so, and offers another try
    const read = () => { const q = new URLSearchParams(location.search); if (q.get("seat") && !seat) setId(+q.get("seat")!); if (YRS.includes(q.get("year") ?? "")) setY(q.get("year")!); if (q.get("who")) want.current = q.get("who")!.split(",").map(Number); };
    if (!embedded) { read(); addEventListener("popstate", read); return () => removeEventListener("popstate", read); }
  }, [embedded, seat]);
  useEffect(() => {
    if (!id) return; let dead = false;
    fetch(`/data/c/${id}.json`).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((x) => { if (!dead) { setErr(false); setD(x); setAll(false); } }).catch(() => !dead && setErr(true));
    return () => { dead = true; };
  }, [id, go]);
  useEffect(() => { fetch("/data/twice.json").then((r) => (r.ok ? r.json() : {})).then(setTwo).catch(() => {}); }, []);
  const list = useMemo(() => d?.[y] ?? [], [d, y]);
  // start with the winner and the two other candidates from the biggest parties
  useEffect(() => {
    if (!list.length) return;
    if (want.current) { setSel(want.current.filter((i) => i < list.length).slice(0, 4)); want.current = null; return; }
    const big = ["BJP", "INC", "AAP", "SP", "AITC", "DMK", "AIADMK", "TDP", "YSRCP", "BRS", "BJD", "RJD", "JD(U)", "SHS", "SHS(UBT)", "NCP", "NCP(SP)", "CPI(M)", "CPI", "JMM", "SAD", "JKNC", "JKPDP", "JD(S)", "AIUDF", "AGP", "IUML", "NPP", "LJP(RV)", "LJP", "RLD", "VCK", "PMK", "BSP"], rk = (c: C) => { const i = big.indexOf(c[1]); return i < 0 ? 99 : i; };
    setSel([0, ...list.map((c, i) => [rk(c), i] as const).slice(1).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 2).map((x) => x[1])].filter((i) => i < list.length));
  }, [list]);
  useEffect(() => { if (!embedded && id && sel.length) history.replaceState(null, "", `?seat=${id}&year=${y}&who=${sel.join(",")}`); }, [id, y, sel, embedded]);
  const s = seats.find((x) => x[0] === id), pn = (k: string) => parties[k]?.[0] ?? (k === "IND" ? "Independent" : k), pc = (k: string) => parties[k]?.[1] ?? "#8a8a8a";
  const tog = (i: number) => setSel((v) => (v.includes(i) ? v.filter((x) => x !== i) : v.length >= 4 ? [...v.slice(1), i] : [...v, i]));
  const acc = list.filter((c) => c[4]).length, dark = list.filter((c) => c[4] === null).length, shown = all ? list : list.slice(0, 12), mxA = Math.max(1, ...sel.map((i) => list[i]?.[7] ?? 0));
  const ct = (c: C): Court | undefined => (y === "2024" && c[6] ? courtOf(c[11]) : undefined), hd = (c: C): Custody | undefined => (y === "2024" && c[6] ? custodyOf(c[11]) : undefined), offs = (c: C) => (y === "2024" ? open(c[11], c[9]) : c[9]);
  const cards = sel.map((i) => [i, list[i]] as const).filter((x) => x[1]);
  return (
    <div className="cmp" ref={top}>
      {!embedded && <SeatPicker label={id ? "Change the constituency" : "Where do you vote?"} go={(n) => { setD(null); setId(n); setY("2024"); }} />}
      {err && <p className="note" role="alert">This seat’s file did not load. Check your connection. <button type="button" className="link" style={{ marginTop: 0 }} onClick={() => { setErr(false); setGo(go + 1); }}>Try again</button></p>}
      {id && !d && !err && <p className="soft" style={{ marginTop: 32 }}>Loading the candidates…</p>}
      {d && <>
        <div className="cmp-h">
          {!embedded && s && <h2><a href={`/constituencies/${s[4]}/`}>{seatLabel(s[0], s[1], +y)}</a><small>{s[2]}{y !== "2024" || s[3] === "GEN" ? "" : `, reserved (${s[3]})`}</small></h2>}
          <div className="seg" role="group" aria-label="Election">{YRS.filter((k) => d[k]?.length).map((k) => <button key={k} aria-pressed={k === y} onClick={() => setY(k)}>{k}</button>)}</div>
        </div>
        <p className="cmp-sum">We hold <b>{list.length}</b> candidates for {y}. <b className={acc ? "red" : ""}>{acc}</b> declared criminal cases in their affidavits.{dark ? ` For ${dark} we have no count, so we cannot say.` : ""}</p>
        <div className="cards" style={{ "--n": cards.length } as React.CSSProperties}>
          {cards.map(([i, c]) => (
            <article key={i} className={`card${c[10] ? " won" : ""}`} style={{ "--c": pc(c[1]) } as React.CSSProperties}>
              <header><span className="pty">{pn(c[1])}</span><button onClick={() => tog(i)} aria-label={`Remove ${c[0]}`}>×</button><h3>{c[11] ? <a href={`/politicians/${c[11]}/`}>{c[0]}</a> : c[0]}</h3>{c[10] ? <b className="stamp win">Won</b> : null}</header>
              <dl>
                <div className={c[4] ? "bad" : ""}><dt>Criminal cases declared</dt><dd>{c[4] ?? "Not in our source"}</dd></div>
                <div className={c[5] ? "bad" : ""}><dt>Serious charges or cases</dt><dd>{c[5] === null ? (c[4] ? "Not in our source" : c[4] === 0 ? 0 : "Not in our source") : c[5] ? "Yes" : "None"}</dd></div>
                {y === "2024" && <div className={(ct(c) ? stands(ct(c)!) : c[6] && !c[13]) ? "bad" : ""}><dt>Conviction declared</dt><dd>{ct(c) ? <>{ct(c)!.head}<small style={{ display: "block", fontSize: 15, fontWeight: 400, lineHeight: 1.35, marginTop: 6 }}>{ct(c)!.out}</small></> : hd(c) ? <>{hd(c)!.head}<small style={{ display: "block", fontSize: 15, fontWeight: 400, lineHeight: 1.35, marginTop: 6 }}>{hd(c)!.out}</small></> : c[6] ? c[13] ? c[11] ? `Fined, ${c[6]} ${c[6] === 1 ? "case" : "cases"}` : <>{`Yes, ${c[6]} ${c[6] === 1 ? "case" : "cases"}`}<small style={{ display: "block", fontSize: 15, fontWeight: 400, lineHeight: 1.35, marginTop: 6 }}>ADR’s table seems to list only fines. We have not checked it against the affidavit.</small></> : `Yes, ${c[6]} ${c[6] === 1 ? "case" : "cases"}` : "No"}</dd></div>}
                <div><dt>Types of case declared</dt><dd className="sm">{kinds(c[4], offs(c).map((k) => offence[k]), y === "2024" || y === "2019")}</dd></div>
                <div><dt>Assets declared</dt><dd>{money(c[7])}{c[7] !== null && <i className="bar" style={{ width: `${Math.max(1, (c[7] / mxA) * 100)}%` }} />}</dd></div>
                {c[8] !== null && <div><dt>Liabilities declared</dt><dd className="sm">{c[8] ? money(c[8]) : "None"}</dd></div>}
                <div><dt>Age</dt><dd className="sm">{c[2] ?? "Not in our source"}</dd></div>
                {y !== "2024" && <div><dt>Education</dt><dd className="sm">{c[3] ?? "Not in our source"}</dd></div>}
              </dl>
              {id && two[y]?.[id]?.[i] && <p className="also">{alsoStood(two[y][id][i], c[4])} <a href={`/compare/?seat=${two[y][id][i][0]}&year=${y}`}>See {two[y][id][i][1]}</a></p>}
              {y === "2024" && c[11] && <Since small k={mpKey(c[11])} />}
              {c[11] && <a className="more" href={`/politicians/${c[11]}/`}>Full report card</a>}
            </article>))}
          {cards.length < 2 && <p className="empty">Pick someone from the list below to compare.</p>}
        </div>
        <h3 style={{ marginTop: 44 }}>All the candidates we hold</h3>
        <p className="soft small" style={{ marginTop: 6 }}>Tick up to four people to put them side by side.</p>
        <div className="tw" style={{ marginTop: 12 }}><table className="cand">
          <thead><tr><th><span className="sr">Compare</span></th><th>Candidate</th><th>Party</th><th className="n">Cases</th><th className="n">Assets</th></tr></thead>
          <tbody>{shown.map((c, i) => <tr key={i} className={sel.includes(i) ? "on" : ""}><td><input type="checkbox" id={`c${i}`} checked={sel.includes(i)} onChange={() => tog(i)} aria-label={`Compare ${c[0]}`} /></td><td><label htmlFor={`c${i}`}>{c[0]}</label>{c[10] ? <b className="tag">Won</b> : null}{c[6] ? <b className={`tag${(ct(c) ? stands(ct(c)!) : !c[13]) ? " red" : ""}`}>{ct(c) ? (ct(c)!.k === "cleared" ? "Conviction set aside" : ct(c)!.k === "stayed" ? "Conviction paused" : ct(c)!.head) : hd(c) ? hd(c)!.head : c[13] && c[11] ? "Fined" : "Declared a conviction"}</b> : null}</td><td><span className="chip" style={{ "--c": pc(c[1]), whiteSpace: "normal" } as React.CSSProperties}>{pn(c[1])}</span></td><td className={`n${c[4] ? " red" : ""}`}><b>{c[4] ?? "Not known"}</b></td><td className="n">{money(c[7])}</td></tr>)}</tbody>
        </table></div>
        {list.length > shown.length && <button className="link" onClick={() => setAll(true)}>Show all {list.length} candidates</button>}
        <p className="src">Source: {SRC[y]}. {coverage(y)} These figures come from the candidates’ own affidavits at that election. The count is ADR’s total and can include convictions as well as pending cases. Winner first, then by assets. Votes per candidate are not in these files. A pending case is an accusation, not a conviction, and it may have ended since. Some candidates share a name with a bigger one, so check the party.{id === 922 && y === "2009" && " In Etah in 2009, two other independents had nearly the same name as the winner. ADR’s list gives the figures of one of them as the winner’s, so we show none for him."}</p>
      </>}
    </div>
  );
}
