import type { Metadata } from "next";
import { share } from "@/lib/site";
import Lines from "@/components/Lines";
import PcMap from "@/components/PcMap";
import { Bars, Chip, Head, Src, Stack } from "@/components/ui";
import { cag, cons, india, pcHref, personById, states } from "@/lib/data";
import { cr, inr, num, plural } from "@/lib/fmt";
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => states.map((s) => ({ slug: s.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const g = (await params).slug; const n = states.find((s) => s.slug === g)!.n; return { title: n, description: `${n}: its Lok Sabha seats and who holds them, what they declared, and the state’s public record, with sources.`, openGraph: share(`states/${g}`, `${n}, on OpenYourEyes`) }; }
const CR: Record<string, string> = { MURDER: "Murder", RAPE: "Rape", "KIDNAPPING & ABDUCTION": "Kidnapping and abduction", RIOTS: "Riots", THEFT: "Theft", "DOWRY DEATHS": "Dowry deaths", "CRUELTY BY HUSBAND OR HIS RELATIVES": "Cruelty by husband or relatives", CHEATING: "Cheating", "TOTAL IPC CRIMES": "All IPC crimes" };
const fy = (y: number) => `${String(y).slice(2)}-${String(y + 1).slice(2)}`;
export default async function Page({ params }: P) {
  const g = (await params).slug, s = states.find((x) => x.slug === g)!, all = { c: "#8c8c8c" };
  const cs = cons.filter((c) => c.s === s.n).map((c) => { const m = c.mp.find((x) => x[0] === 2024), p = m && personById.get(m[1]); return { c, p, t: p?.e.find((t) => t.y === 2024 && t.pc === c.id) }; }).sort((a, b) => a.c.n.localeCompare(b.c.n));
  const k = s.pc ? s.pc.map((v, i) => (v !== null ? i : -1)).filter((i) => i >= 0).at(-1)! : 0, audit = cag.by[s.n];
  const crime = s.crime && s.crime["TOTAL IPC CRIMES"].some(Boolean) ? s.crime : null;
  return (
    <>
      <Head t={s.n}>
        <p className="lead"><a href={`/places/?state=${s.slug}`}>Districts, villages and wards</a> · <a href={`/here/?state=${s.slug}`}>Find my representatives</a></p>
        <dl className="facts">
          <div><dt>Lok Sabha seats</dt><dd>{s.pcs}</dd></div>
          {s.pc && <div><dt>Income per person</dt><dd>₹{num(s.pc[k]!)}<small>{2011 + k}-{12 + k}, current prices</small></dd></div>}
          {s.debt && <div><dt>State debt</dt><dd>{cr(s.debt.at(-1)!)}<small>{s.debtp?.at(-1)}% of state GDP, budget estimate for March 2026</small></dd></div>}
          <div><dt>MPs with a declared case</dt><dd>{s.mp.cases} of {s.mp.n}<small>elected in 2024, {s.mp.ser} serious</small></dd></div>
          {s.mp.avg !== null && <div><dt>{s.mp.n === 1 ? "Declared assets of its MP" : "Average assets of its MPs"}</dt><dd>{inr(s.mp.avg)}</dd></div>}
        </dl>
      </Head>
      <section className="sec split" style={{ borderTop: "1px solid var(--ink)" }}>
        <div><h2>Who it sent to Parliament</h2>
          <ul className="rows" style={{ marginTop: 28 }}>{Object.entries(s.ls).reverse().map(([y, p]) => <li key={y} style={{ padding: "12px 0" }}><span className="yr">{y}</span><Stack parts={p} /><span className="sub" style={{ display: "flex", flexWrap: "wrap", gap: "2px 18px" }}>{p.map(([q, n]) => <span key={q}><Chip k={q} /> {n}</span>)}</span></li>)}</ul>
          <Src>ADR reports on Lok Sabha winners.{s.n === "Telangana" || s.n === "Andhra Pradesh" ? " Seats are grouped by today's state, including for 2009 and 2014, before and as Telangana was formed." : ""}</Src></div>
        {s.pcs > 1 ? <PcMap state={s.n} /> : null}
      </section>
      {s.debtp && <section className="sec"><h2>Budget</h2><div className="grid2">
        <div><h3>Debt as a share of state GDP</h3><Lines h={280} unit="%" label={`Debt of ${s.n} as a share of GDP`} xs={s.debtp.map((_, i) => 2008 + i)} series={[{ name: "All states", ...all, v: india.debtp }, { name: "This state", c: "#f2f2f2", v: s.debtp }]} /></div>
        {s.pck && s.pc && <div><h3>Income per person, ₹ thousand</h3><Lines h={280} dec={0} label={`Income per person in ${s.n}`} xs={s.pc.map((_, i) => fy(2011 + i))} series={[{ name: "At 2011-12 prices", c: "#8c8c8c", v: s.pck.map((v) => v && v / 1e3) }, { name: "Current prices", c: "#f2f2f2", v: s.pc.map((v) => v && v / 1e3) }]} /></div>}
        {s.edu && <div><h3>Education as a share of spending</h3><Lines h={280} unit="%" label={`Education share of spending in ${s.n}`} xs={s.edu.map((_, i) => fy(2008 + i))} series={[{ name: "All states", ...all, v: india.edu }, { name: "This state", c: "#f2f2f2", v: s.edu }]} /></div>}
        {s.hlth && <div><h3>Health as a share of spending</h3><Lines h={280} unit="%" label={`Health share of spending in ${s.n}`} xs={s.hlth.map((_, i) => fy(2008 + i))} series={[{ name: "All states", ...all, v: india.hlth }, { name: "This state", c: "#f2f2f2", v: s.hlth }]} /></div>}
      </div><Src>RBI, State Finances, Statements 19, 20, 26 and 27. The last year is a budget estimate and the one before it a revised estimate. Income from the state GDP workbook dated 15 April 2026.</Src></section>}
      {!s.debtp && s.pc && <section className="sec"><h2>Income per person, ₹ thousand</h2><Lines h={280} dec={0} label={`Income per person in ${s.n}`} xs={s.pc.map((_, i) => fy(2011 + i))} series={[{ name: "Income", c: "#f2f2f2", v: s.pc.map((v) => v && v / 1e3) }]} /><Src>State GDP workbook dated 15 April 2026, current prices.</Src></section>}
      {s.pmay && s.pmay[0] > 0 && <section className="sec split"><div><h2>Rural housing</h2><p className="lead">Under PMAY-G, {num(s.pmay[11])} houses are complete out of a target of {num(s.pmay[0])}. That is {Math.round((s.pmay[11] / s.pmay[0]) * 100)}%.</p></div><div><Bars lab={110} max={Math.max(s.pmay[0], s.pmay[11])} rows={[{ t: "Target", v: s.pmay[0], d: num(s.pmay[0]), c: "#8c8c8c" }, { t: "Completed", v: s.pmay[11], d: num(s.pmay[11]) }]} /><Src>Ministry of Rural Development, PMAY-G progress report.</Src></div></section>}
      {crime && <section className="sec"><h2>Recorded crime, 2001 to 2012</h2><div className="tw"><table><thead><tr><th>Offence</th><th className="n">2001</th><th className="n">2006</th><th className="n">2012</th></tr></thead><tbody>{Object.entries(CR).map(([h, t]) => <tr key={h}><td>{t}</td>{[0, 5, 11].map((i) => <td key={i} className="n">{num(crime[h][i])}</td>)}</tr>)}</tbody></table></div><Src>National Crime Records Bureau, district tables. These are cases registered by police, so a rise can mean more crime or better reporting.</Src></section>}
      <section className="sec"><h2>{plural(cs.length, "seat")}, 2024</h2><div className="tw"><table><thead><tr><th>Constituency</th><th>MP</th><th>Party</th><th className="n">Declared cases</th><th className="n">Declared assets</th></tr></thead><tbody>{cs.map(({ c, p, t }) => <tr key={c.id}><td><a href={pcHref(c)}>{c.n}</a></td><td>{p ? <a href={`/politicians/${p.id}/`}>{p.n}</a> : "Not matched"}</td><td>{t && <Chip k={t.p} />}</td><td className="n">{t?.cases ?? "Not available"}</td><td className="n">{inr(t?.tot)}</td></tr>)}</tbody></table></div><Src>ADR report on Lok Sabha 2024 winners.</Src></section>
      {audit && <section className="sec"><h2>Audit reports on file</h2><p className="lead">{plural(audit[0], "CAG report file")} dated {audit[1]} to {audit[2]} in the collection behind this site. They are listed by count only. Their findings have not been read into the site yet.</p></section>}
    </>
  );
}
