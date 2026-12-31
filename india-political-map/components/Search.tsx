"use client";
import { seatLabel } from "@/lib/pc";
import { useEffect, useMemo, useState } from "react";
import { norm, query, score } from "@/lib/find";
import type { Current } from "@/lib/seat";
/** Names voters use that are not on the affidavit. */
const ALSO: Record<string, string> = { Adityanath: "Yogi" };
type Row = { h: string; t: string; s: string; k: string; l: string; w: number };
type Built = { rows: Row[]; short: string[] };
let idx: Promise<Built> | null = null;
const slug = (s: string) => s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const get = (f: string) => fetch(`/data/${f}.json`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
/** The short names voters use for the larger parties, in Hindi. Longer names are matched by sound. */
const PARTY_HI: Record<string, string> = { BJP: "भाजपा बीजेपी", INC: "कांग्रेस", SP: "सपा", BSP: "बसपा", AAP: "आप", RJD: "राजद आरजेडी", "JD(U)": "जदयू जेडीयू", AITC: "टीएमसी तृणमूल", RLD: "रालोद", "CPI(M)": "माकपा", CPI: "भाकपा", JMM: "झामुमो", SHS: "शिवसेना", NCP: "राकांपा एनसीपी", SAD: "अकाली" };
/** Each list loads on its own. If one fails, the others still answer, and the reader is told what is missing. */
const PARTS: [string, string][] = [["search", "MPs"], ["pcs", "Lok Sabha seats and states"], ["lookup", "parties"], ["mlaindex", "MLAs"], ["places/assemblies", "assembly seats"], ["current", "MLAs"]];
async function build(): Promise<Built> {
  const got = await Promise.allSettled(PARTS.map(([f]) => get(f))), val = (i: number) => (got[i].status === "fulfilled" ? (got[i] as PromiseFulfilledResult<unknown>).value : null);
  const cur = val(5) as Current | null, pe = val(0) ?? [], pc = val(1) ?? {}, lk = (val(2) ?? { parties: [] }) as { parties: unknown }, ml = cur ? val(3) ?? [] : [], ac = val(4) ?? [];      // without the list of empty seats we could call a former MLA an MLA
  const short = [...new Set(PARTS.filter((_, i) => got[i].status === "rejected").map((p) => p[1]))]; if (got.slice(0, 5).every((g) => g.status === "rejected")) throw new Error("search");
  const out: Row[] = [];
  for (const p of pe as [string, string, string, string, number, string, string?][]) out.push({ h: p[6] ?? `/politicians/${p[0]}/`, t: p[1], s: p[2], k: norm(`${ALSO[p[1]] ?? ""} ${p[1]} ${p[3]}`), l: p[5], w: p[4] });
  const st = new Set<string>();
  for (const [id, c] of Object.entries(pc) as [string, [string, string, string]][]) { const title = seatLabel(id, c[0]); out.push({ h: `/constituencies/${c[2]}/`, t: title, s: `Lok Sabha constituency in ${c[1]}`, k: norm(`${title} ${c[0]} ${c[1]}`), l: "", w: 3000 }); st.add(c[1]); }
  for (const s of st) out.push({ h: `/states/${slug(s)}/`, t: s, s: "State or union territory", k: norm(s), l: "", w: 5000 });
  for (const p of lk.parties as [string, string][]) if (p[0] !== "IND" && p[0] !== "OTH") out.push({ h: `/parties/${slug(p[0])}/`, t: p[1], s: p[1] === p[0] ? "Party" : `Party, ${p[0]}`, k: norm(`${p[0]} ${p[1]}`), l: PARTY_HI[p[0]] ?? "", w: 4000 });
  const who = (k: string) => (k ? `, ${(lk.parties as [string, string][]).find((p) => p[0] === k)?.[1] ?? k}` : ""), where = new Map((ac as string[][]).map((a) => [`${a[0]}/${a[1]}`, `${a[2]}, ${a[3]}`]));
  for (const [k, x] of Object.entries(cur?.ac ?? {})) if (x.k !== "vacant" && x.n) { const [st0, seat] = k.split("/"); out.push({ h: `/here/?state=${st0}&seat=${seat}`, t: x.n, s: `MLA now, ${where.get(k) ?? seat}${who(x.p ?? "")}`, k: norm(`${x.n} ${where.get(k) ?? seat}`), l: "", w: 1100 }); }
  for (const m of ml as [string, string, string, string, string, number][]) out.push({ h: `/mlas/?state=${m[2]}&seat=${m[3]}`, t: m[0], s: `${cur!.ac[`${m[2]}/${m[3]}`]?.k === "vacant" ? "Former MLA, seat empty now" : cur!.ac[`${m[2]}/${m[3]}`]?.k === "changed" ? "Former MLA" : "MLA"}, ${m[1]}`, k: norm(`${ALSO[m[0]] ?? ""} ${m[0]} ${m[1]}`), l: "", w: 1000 });
  for (const [state, id, name, region, extra] of ac as string[][]) {
    out.push({ h: `/here/?state=${state}&seat=${id}`, t: name, s: `Assembly constituency in ${region}${extra ? " · " + extra : ""}`, k: norm([name, region, extra].join(" ")), l: "", w: 2000 });
  }
  return { rows: out, short };
}
export default function Search({ limit = 8, sync = false, id = "q" }: { limit?: number; sync?: boolean; id?: string }) {
  const [q, setQ] = useState(""), [rows, setRows] = useState<Row[] | null>(null), [err, setErr] = useState(false), [short, setShort] = useState<string[]>([]);
  const go = () => { idx ??= build(); idx.then((r) => { setRows(r.rows); setShort(r.short); setErr(false); if (r.short.length) idx = null; }).catch(() => { idx = null; setErr(true); }); };      // a failed load is forgotten, so the next try starts again
  useEffect(() => { if (sync) { const v = new URLSearchParams(location.search).get("q") ?? ""; setQ(v); go(); } }, [sync]); // eslint-disable-line react-hooks/set-state-in-effect
  const res = useMemo(() => {
    const t = query(q); if (!rows || t.empty) return [];
    const start = t.words.join(" ");
    return rows.map((r) => { const sc = score(t, r.k, r.l); return sc === null ? null : { r, sc: sc + (norm(r.t).startsWith(start) ? 3 : 0) }; }).filter((x): x is { r: Row; sc: number } => !!x).sort((a, b) => b.sc - a.sc || b.r.w - a.r.w || a.r.t.localeCompare(b.r.t));
  }, [q, rows]);
  return (
    <form action="/search/" role="search" onSubmit={(e) => { if (sync) e.preventDefault(); }}>
      <label htmlFor={id} className="soft">Name of an MP, MLA, constituency, state or party. You can also type names in Indian scripts.</label>
      <input id={id} name="q" className="in" style={{ height: 64, fontSize: 24, marginTop: 8 }} autoComplete="off" value={q} onFocus={go} onChange={(e) => { setQ(e.target.value); if (!err && !rows) go(); }} placeholder="Try Varanasi" />
      {err && <div className="note" role="alert">The search list did not load. Check your connection. <button type="button" className="link" style={{ marginTop: 0 }} onClick={() => { setErr(false); go(); }}>Try again</button></div>}
      {!err && short.length > 0 && <div className="note" role="alert">Some lists did not load: {short.join(", ")}. A name may be missing below. <button type="button" className="link" style={{ marginTop: 0 }} onClick={() => { idx = null; setShort([]); go(); }}>Try again</button></div>}
      {!err && !rows && q.length > 1 && <p className="soft" style={{ marginTop: 14 }} role="status">Loading the search list…</p>}
      <ul className="res" aria-live="polite">
        {res.slice(0, limit).map(({ r }) => <li key={r.h}><a href={r.h}><b>{r.t}</b><span className="soft">{r.s}</span></a></li>)}
        {q.length > 1 && rows && !res.length && <li style={{ padding: "18px 0" }}>No match for “{q}”. This record covers Lok Sabha winners from 2009, MPs elected later, MLAs, constituencies, states and parties. Try a shorter spelling or browse the <a href="/places/">village and ward directory</a>.</li>}
        {res.length > limit && !sync && <li style={{ padding: "14px 0" }}><a href={`/search/?q=${encodeURIComponent(q)}`}>See all {res.length} results</a></li>}
      </ul>
    </form>
  );
}
