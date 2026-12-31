import { seatLabel } from "@/lib/pc";
import type { Metadata } from "next";
import Lines from "@/components/Lines";
import Since from "@/components/Since";
import { Chip } from "@/components/ui";
import { SRC, SRC_URL, conById, pcHref, people, personById, type Term } from "@/lib/data";
import { courtOf, custodyOf, open, stands, type Court, type Custody } from "@/lib/court";
import { OFFENCE, accused, READ_AT, caseFiles, declaredConv, readOf, type CaseFile } from "@/lib/record";
import { cr, inr } from "@/lib/fmt";
import { mpKey } from "@/lib/news";
import { seatNow } from "@/lib/now";
import { told } from "@/lib/seat";
import Notice from "@/components/Notice";
import { alsoStood } from "@/lib/twice";
import { otherSeat } from "@/lib/won";
import { share } from "@/lib/site";
import { Crumbs, PersonLd } from "@/components/Ld";
type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => people.map((p) => ({ id: p.id }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = personById.get((await params).id)!, t = p.e[0], c = conById.get(t.pc);
  return { title: p.n, description: `${p.n}, elected to the Lok Sabha from ${c?.n} in ${t.y}. Declared cases, declared assets and record in Parliament, with sources.`, openGraph: share(`politicians/${p.id}`, `${p.n}, on OpenYourEyes`) };
}
const Report = ({ k }: { k: string }) => (SRC_URL[k] ? <a href={SRC_URL[k]}>{SRC[k]}</a> : <>{SRC[k]}</>);
/** The law lets one person stand in two constituencies. Say so, and show the other figure if it differs. */
const Also = ({ t }: { t: Term }) => { const o = otherSeat(t.y, t.pc); return o ? <p className="also">{alsoStood(o, t.cases)} <a href={`/compare/?seat=${o[0]}&year=${t.y}`}>See {o[1]}</a></p> : null; };
const last = (n: number) => `${n} ${n === 1 ? "case" : "cases"}`;
/** What the affidavit says, in neutral words. */
function Answers({ t, f, after, jail, held, adr = 0 }: { t: Term; f?: CaseFile; after?: Court; jail?: string; held?: Custody; adr?: number }) {
  const pf = t.perf, minister = !!pf && pf.att === 0 && pf.q === 0, house = t.y === 2019 ? "17th" : "16th", v = f?.conv.length ?? adr, court = v ? after : undefined;
  if (t.na) return <p className="note">ADR could not analyse this affidavit for {t.y}.{t.alt ? <> The 2004 to 2019 affidavit file, a second source, lists {last(t.alt.cases)} and assets of {inr(t.alt.tot)}. ADR’s report does not confirm them, so they are not in our totals.</> : " So cases and assets are not available."}</p>;
  if (t.mix) return <p className="note"><b>No figures for {t.y}.</b> Two other independents with nearly the same name stood in this seat. ADR’s list of winners gives the age and assets of one of them. We removed those figures. We have not found the winner’s own affidavit yet.</p>;
  return (
    <dl className="answers">
      <div className={t.cases ? "bad" : ""}><dt>Criminal cases declared in the election affidavit</dt><dd>{t.cases === undefined ? "Not in our source" : t.cases ? last(t.cases) : "None declared"}{t.cases !== undefined && <small>As sworn in {t.y}</small>}</dd></div>
      <div className={t.ser ? "bad" : ""}><dt>Serious criminal cases under ADR classification</dt><dd>{t.ser === undefined ? (t.cases === 0 ? "None declared" : "Not in our source") : t.ser ? `${t.ser} ${t.ser === 1 ? "charge" : "charges"}` : "None declared"}</dd></div>
      {(f || adr > 0 || (t.y === 2024 && !t.cases)) && <div className={v && (court ? stands(court) : jail) ? "bad" : ""}><dt>Convictions disclosed in the affidavit</dt><dd>{court ? court.head : v ? (jail ? "Prison term" : held ? held.head : !f ? `${v} declared` : v === 1 ? "Fined or warned" : `Fined ${v} times`) : "None declared"}{v > 0 && <small>{court ? <>{court.out}{court.url && <> <a href={court.url}>{court.src}</a></>}</> : jail ? `${jail} As sworn in 2024.` : held ? `${held.out} As sworn in 2024. We have not seen the court orders.` : !f ? "ADR counts them in its report. We do not hold the list, so we cannot say what the punishments were. As sworn in 2024." : "No prison term listed. As sworn in 2024."}</small>}</dd></div>}
      <div><dt>Declared assets</dt><dd>{inr(t.tot)}{t.li ? <small>Declared liabilities {inr(t.li)}</small> : null}</dd></div>
      {pf && !minister && <div><dt>Attendance in Parliament</dt><dd>{Math.round((pf.att / pf.held) * 100)}% of days<small>{pf.att} of {pf.held}, {house} Lok Sabha</small></dd></div>}
      {pf && !minister && <div><dt>Questions asked in Parliament</dt><dd>{pf.q}</dd></div>}
      {t.edu && <div><dt>Education</dt><dd className="sm">{t.edu}</dd></div>}
      {t.mpl !== undefined && <div><dt>Local development money</dt><dd className="sm">{cr(t.mpl / 1e7)}<small>The limit this MP can recommend</small></dd></div>}
    </dl>
  );
}
/** ADR's total and the rows we hold do not always match. Say so, and never let the shorter list look complete. data/count-gaps.json lists every such person. */
const Gap = ({ total, rows }: { total: number; rows: number }) => <p className="note"><b>This list is not complete.</b> ADR counts {last(total)} in this affidavit. The table in its report gave us {rows}. {total - rows === 1 ? "One is" : `${total - rows} are`} missing here. One row can stand for several cases, or our copy may have missed some. We have still to check it against the affidavit.</p>;
function Cases({ f, id, total }: { f: CaseFile; id: string; total: number }) {
  const rows = f.pend.length + f.conv.length, read = readOf(id), court = courtOf(id), known = open(id, f.off).map((k) => OFFENCE[k]), over = f.pend.filter((_, i) => court?.done?.includes(i)), pend = f.pend.filter((_, i) => !court?.done?.includes(i));
  const row = (s: string, o: string, c: string) => <>{s && <>IPC {s}</>}{s && o ? "; " : ""}{o}{c && <span className="soft"> {c}</span>}</>;
  return (
    <section className="sec"><h2>Cases declared in 2024</h2>
      {rows < total && <Gap total={total} rows={rows} />}
      {read?.note && <p className="note">{read.note}</p>}
      {known.length > 0 && <p className="lead">Types of case declared: {known.join(", ").toLowerCase()}.</p>}
      {f.conv.length > 0 && <><h3 style={{ marginTop: 32 }}>{court?.k === "cleared" ? "Conviction, set aside" : court?.k === "stayed" ? "Conviction, paused by court" : "Convicted"}</h3>{court && <p>{court.out}{court.url && <> <a href={court.url}>{court.src}</a>.</>}</p>}<ol className={`sheet${!court || stands(court) ? " red" : ""}`}>{f.conv.map((c, i) => <li key={i}>{row(c[0], c[1], c[2])}{c[3] && <p>Punishment: {c[3]}</p>}<p className="soft">{c[4] && `Ordered ${c[4]}. `}{c[6] ? `Appeal: ${c[6]}` : c[5] ? "Appeal filed." : "No appeal listed."}</p></li>)}</ol></>}
      {over.length > 0 && <><h3 style={{ marginTop: 32 }}>Acquitted</h3><p>{court!.doneOut}{court!.url && <> <a href={court!.url}>{court!.src}</a>.</>}</p><ol className="sheet">{over.map((c, i) => <li key={i}>{row(c[0], c[1], c[2])}</li>)}</ol></>}
      {pend.length > 0 && <><h3 style={{ marginTop: 32 }}>Waiting for a verdict when sworn in 2024</h3><ol className="sheet">{pend.slice(0, 12).map((c, i) => <li key={i}>{row(c[0], c[1], c[2])}{c[3] ? <b className="tag">Charges framed</b> : null}</li>)}</ol>
        {pend.length > 12 && <details className="moreCases"><summary>Show {pend.length - 12} more</summary><ol className="sheet" start={13}>{pend.slice(12).map((c, i) => <li key={i}>{row(c[0], c[1], c[2])}{c[3] ? <b className="tag">Charges framed</b> : null}</li>)}</ol></details>}</>}
      <p className="src">Source: {read && read.added >= total ? <>the affidavit itself, on the <a href={READ_AT}>Election Commission’s portal</a>.</> : <>ADR, Lok Sabha 2024, Annexure 2, from page {f.pg}.{read && <> {read.added === 1 ? "One case was" : `${read.added} cases were`} missing there and added from the affidavit itself, on the <a href={READ_AT}>Election Commission’s portal</a>.</>}</>} Copied from the candidate’s own affidavit, filed in 2024. Cases may have ended since. IPC numbers are sections of the Indian Penal Code.</p>
    </section>
  );
}
export default async function Page({ params }: P) {
  const p = personById.get((await params).id)!, t = p.e[0], c = conById.get(t.pc)!, asc = [...p.e].reverse().filter((x, i, a) => x.tot !== undefined && a.findIndex((z) => z.y === x.y) === i);
  const f = caseFiles[p.id]?.["2024"], old = p.e.filter((x) => x.y !== t.y), n = new Set(p.e.map((x) => x.y)).size, x0 = asc[0]?.tot, x1 = asc.at(-1)?.tot, grow = x0 && x1 && asc.length > 1 ? x1 / x0 : 0;
  return (
    <>
      <PersonLd id={p.id} n={p.n} d={`Elected to the Lok Sabha from ${seatLabel(c.id, c.n, t.y)}, ${c.s}, in ${t.y}`} />
      <Crumbs t={[["MPs", "/politicians/"], [p.n, `/politicians/${p.id}/`]]} />
      <header className="rc">
        <p className="rc-k">Report card</p>
        <h1>{p.n}</h1>
        <p className="lead"><Chip k={t.p} long /> <span>{t.y === 2024 ? "Elected in 2024" : `Last elected in ${t.y}`} from {p.e.filter((x) => x.y === t.y).map((x, i) => { const k = conById.get(x.pc)!; return <span key={k.id}>{i ? " and " : ""}<a href={pcHref(k)}>{seatLabel(k.id, k.n, x.y)}, {k.s}</a></span>; })}</span>{t.age ? <span>Age {t.age} then</span> : null}<span>Won in {n === 1 ? "one election" : `${n} elections`} since 2009</span></p>
        {t.y === 2024 && p.e.filter((x) => x.y === 2024 && seatNow(x.pc)).map((x) => { const s = seatNow(x.pc), k = conById.get(x.pc)!; return <p className="note" key={x.pc}><b>{s.k === "vacant" ? `${seatLabel(k.id, k.n)} has no MP now.` : `${s.n} is the MP for ${seatLabel(k.id, k.n)} now.`}</b> {told(s, "MP")}{s.src && <> <a href={s.src[1]}>{s.src[0]}</a>.</>}</p>; })}
        <Notice y={t.y} k={mpKey(p.id)} />
        <Answers t={t} f={f} after={t.y === 2024 ? courtOf(p.id) : undefined} jail={accused.prison[p.id]} held={t.y === 2024 ? custodyOf(p.id) : undefined} adr={t.y === 2024 ? declaredConv(p.id) : 0} />
        <Also t={t} />
        {t.y === 2024 && <Since k={mpKey(p.id)} />}
        <p style={{ marginTop: 32 }}><a className="btn" href={`/compare/?seat=${c.id}&year=${t.y}`}>Compare with everyone who stood in {seatLabel(c.id, c.n, t.y)}</a></p>
        <p className="src">Source: <Report k={t.src} />{t.pg ? `, assets on page ${t.pg}` : ""}{t.cpg ? `, cases on page ${t.cpg}` : ""}.{t.perf ? ` ADR, performance of MPs, page ${t.perf.pg}.` : ""} Sworn by the candidate. The total can include pending cases and convictions. A pending case is an accusation, not a conviction.</p>
      </header>
      {f && (f.pend.length > 0 || f.conv.length > 0) && <Cases f={f} id={p.id} total={t.cases ?? 0} />}
      {!f && t.y === 2024 && !!t.cases && <section className="sec"><h2>Cases declared in 2024</h2><p className="note"><b>We do not hold this list.</b> ADR counts {last(t.cases)} in this affidavit{declaredConv(p.id) ? `, ${declaredConv(p.id)} of them convictions` : ""}. We could not read the list of cases from its report, so we cannot show them one by one. We have still to check it against the affidavit.</p></section>}
      {asc.length > 1 && <section className="sec"><h2>{grow >= 1.05 ? `Declared assets ${grow >= 2 ? `${grow.toFixed(1)} times as high as in` : `up ${Math.round((grow - 1) * 100)}% since`} ${asc[0].y}` : `Declared assets since ${asc[0].y}`}</h2><div style={{ marginTop: 28, maxWidth: 1000 }}><Lines h={280} dec={2} label={`Declared assets of ${p.n}, in crore rupees`} pre="₹" unit=" cr" xs={asc.map((x) => x.y)} series={[{ name: "Assets", c: "#ff4a52", v: asc.map((x) => x.tot! / 1e7), w: 4 }]} /></div><p className="src">As declared at each election, not adjusted for inflation.</p></section>}
      {old.map((x) => { const k = conById.get(x.pc); return <section className="sec" key={x.y + "-" + x.pc}><h2>{x.y}</h2><p style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: "4px 20px" }}>{k && <a href={pcHref(k)}>{seatLabel(k.id, k.n, x.y)}, {k.s}</a>}<Chip k={x.p} long /></p><Answers t={x} /><Also t={x} /><p className="src">Source: <Report k={x.src} />{x.pg ? `, page ${x.pg}` : ""}.</p></section>; })}
      <div className="w" style={{ paddingBottom: 72, paddingTop: 40 }}><p>See something wrong? <a href={`/corrections/?page=/politicians/${p.id}/`}>Ask for a correction in private</a>.</p></div>
    </>
  );
}
