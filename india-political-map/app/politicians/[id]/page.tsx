import type { Metadata } from "next";
import Lines from "@/components/Lines";
import Since from "@/components/Since";
import { Chip } from "@/components/ui";
import { SRC, conById, pcHref, people, personById, type Term } from "@/lib/data";
import { courtOf, open, stands, type Court } from "@/lib/court";
import { OFFENCE, accused, caseFiles, type CaseFile } from "@/lib/record";
import { cr, inr } from "@/lib/fmt";
import { mpKey } from "@/lib/news";
type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => people.map((p) => ({ id: p.id }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = personById.get((await params).id)!, t = p.e[0], c = conById.get(t.pc);
  return { title: p.n, description: `${p.n}, elected to the Lok Sabha from ${c?.n} in ${t.y}. Declared cases, declared assets and record in Parliament, with sources.` };
}
const last = (n: number) => `${n} ${n === 1 ? "case" : "cases"}`;
/** Plain questions, plain answers. */
function Answers({ t, f, after, jail }: { t: Term; f?: CaseFile; after?: Court; jail?: string }) {
  const pf = t.perf, minister = !!pf && pf.att === 0 && pf.q === 0, house = t.y === 2019 ? "17th" : "16th", v = f?.conv.length ?? 0, court = v ? after : undefined;
  if (t.na) return <p className="note">ADR could not analyse this affidavit, so cases and assets are not available for {t.y}.</p>;
  return (
    <dl className="answers">
      <div className={t.cases ? "bad" : ""}><dt>Accused of a crime?</dt><dd>{t.cases === undefined ? "Not in our source" : t.cases ? `Yes, ${last(t.cases)}` : "None declared"}{t.cases !== undefined && <small>As sworn in {t.y}</small>}</dd></div>
      <div className={t.ser ? "bad" : ""}><dt>Anything serious?</dt><dd>{t.ser === undefined ? (t.cases === 0 ? "No" : "Not in our source") : t.ser ? `Yes, ${t.ser} ${t.ser === 1 ? "charge" : "charges"}` : "No"}</dd></div>
      {(f || (t.y === 2024 && !t.cases)) && <div className={v && (court ? stands(court) : jail) ? "bad" : ""}><dt>Convicted?</dt><dd>{court ? court.head : v ? (jail ? "Prison term" : v === 1 ? "Fined or warned" : `Fined ${v} times`) : "None declared"}{v > 0 && <small>{court ? <>{court.out}{court.url && <> <a href={court.url}>{court.src}</a></>}</> : jail ? `${jail} As sworn in 2024.` : "No prison term. As sworn in 2024."}</small>}</dd></div>}
      <div><dt>How rich?</dt><dd>{inr(t.tot)}{t.li ? <small>Owes {inr(t.li)}</small> : null}</dd></div>
      {pf && !minister && <div className={pf.att / pf.held < 0.5 ? "bad" : ""}><dt>Turned up to Parliament?</dt><dd>{Math.round((pf.att / pf.held) * 100)}% of days<small>{pf.att} of {pf.held}, {house} Lok Sabha</small></dd></div>}
      {pf && !minister && <div className={pf.q === 0 ? "bad" : ""}><dt>Asked questions?</dt><dd>{pf.q || "Not one"}</dd></div>}
      {t.edu && <div><dt>Education</dt><dd className="sm">{t.edu}</dd></div>}
      {t.mpl !== undefined && <div><dt>Local development money</dt><dd className="sm">{cr(t.mpl / 1e7)}<small>The limit this MP can recommend</small></dd></div>}
    </dl>
  );
}
function Cases({ f, id }: { f: CaseFile; id: string }) {
  const court = courtOf(id), known = open(id, f.off).map((k) => OFFENCE[k]), over = f.pend.filter((_, i) => court?.done?.includes(i)), pend = f.pend.filter((_, i) => !court?.done?.includes(i));
  const row = (s: string, o: string, c: string) => <>{s && <>IPC {s}</>}{s && o ? "; " : ""}{o}{c && <span className="soft"> {c}</span>}</>;
  return (
    <section className="sec"><h2>Cases declared in 2024</h2>
      {known.length > 0 && <p className="lead">Accused of: {known.join(", ").toLowerCase()}.</p>}
      {f.conv.length > 0 && <><h3 style={{ marginTop: 32 }}>{court?.k === "cleared" ? "Conviction, set aside" : court?.k === "stayed" ? "Conviction, paused by court" : "Convicted"}</h3>{court && <p>{court.out}{court.url && <> <a href={court.url}>{court.src}</a>.</>}</p>}<ol className={`sheet${!court || stands(court) ? " red" : ""}`}>{f.conv.map((c, i) => <li key={i}>{row(c[0], c[1], c[2])}{c[3] && <p>Punishment: {c[3]}</p>}<p className="soft">{c[4] && `Ordered ${c[4]}. `}{c[6] ? `Appeal: ${c[6]}` : c[5] ? "Appeal filed." : "No appeal listed."}</p></li>)}</ol></>}
      {over.length > 0 && <><h3 style={{ marginTop: 32 }}>Acquitted</h3><p>{court!.doneOut}{court!.url && <> <a href={court!.url}>{court!.src}</a>.</>}</p><ol className="sheet">{over.map((c, i) => <li key={i}>{row(c[0], c[1], c[2])}</li>)}</ol></>}
      {pend.length > 0 && <><h3 style={{ marginTop: 32 }}>Waiting for a verdict when sworn in 2024</h3><ol className="sheet">{pend.slice(0, 12).map((c, i) => <li key={i}>{row(c[0], c[1], c[2])}{c[3] ? <b className="tag">Charges framed</b> : null}</li>)}</ol>
        {pend.length > 12 && <details className="moreCases"><summary>Show {pend.length - 12} more</summary><ol className="sheet" start={13}>{pend.slice(12).map((c, i) => <li key={i}>{row(c[0], c[1], c[2])}{c[3] ? <b className="tag">Charges framed</b> : null}</li>)}</ol></details>}</>}
      <p className="src">Source: ADR, Lok Sabha 2024, Annexure 2, from page {f.pg}. Copied from the candidate’s own affidavit, filed in 2024. Cases may have ended since. IPC numbers are sections of the Indian Penal Code.</p>
    </section>
  );
}
export default async function Page({ params }: P) {
  const p = personById.get((await params).id)!, t = p.e[0], c = conById.get(t.pc)!, asc = [...p.e].reverse().filter((x, i, a) => x.tot !== undefined && a.findIndex((z) => z.y === x.y) === i);
  const f = caseFiles[p.id]?.["2024"], old = p.e.filter((x) => x.y !== t.y), n = new Set(p.e.map((x) => x.y)).size, x0 = asc[0]?.tot, x1 = asc.at(-1)?.tot, grow = x0 && x1 && asc.length > 1 ? x1 / x0 : 0;
  return (
    <>
      <header className="rc">
        <p className="rc-k">Report card</p>
        <h1>{p.n}</h1>
        <p className="lead"><Chip k={t.p} long /> <span>{t.y === 2024 ? "Elected in 2024" : `Last elected in ${t.y}`} from {p.e.filter((x) => x.y === t.y).map((x, i) => { const k = conById.get(x.pc)!; return <span key={k.id}>{i ? " and " : ""}<a href={pcHref(k)}>{k.n}, {k.s}</a></span>; })}</span>{t.age ? <span>Age {t.age} then</span> : null}<span>{n === 1 ? "One win" : `${n} wins`} since 2009</span></p>
        <Answers t={t} f={f} after={t.y === 2024 ? courtOf(p.id) : undefined} jail={accused.prison[p.id]} />
        {t.y === 2024 && <Since k={mpKey(p.id)} />}
        <p style={{ marginTop: 32 }}><a className="btn" href={`/compare/?seat=${c.id}&year=${t.y}`}>Compare with everyone who stood in {c.n}</a></p>
        <p className="src">Source: {SRC[t.src]}{t.pg ? `, assets on page ${t.pg}` : ""}{t.cpg ? `, cases on page ${t.cpg}` : ""}.{t.perf ? ` ADR, performance of MPs, page ${t.perf.pg}.` : ""} Sworn by the candidate. An accusation is not a conviction.</p>
      </header>
      {f && (f.pend.length > 0 || f.conv.length > 0) && <Cases f={f} id={p.id} />}
      {asc.length > 1 && <section className="sec"><h2>{grow >= 1.05 ? `${grow >= 2 ? `${grow.toFixed(1)} times` : `${Math.round((grow - 1) * 100)}%`} richer since ${asc[0].y}` : `Declared wealth since ${asc[0].y}`}</h2><div style={{ marginTop: 28, maxWidth: 1000 }}><Lines h={280} dec={2} label={`Declared assets of ${p.n}, in crore rupees`} pre="₹" unit=" cr" xs={asc.map((x) => x.y)} series={[{ name: "Assets", c: "#ff4a52", v: asc.map((x) => x.tot! / 1e7), w: 4 }]} /></div><p className="src">As declared at each election, not adjusted for inflation.</p></section>}
      {old.map((x) => { const k = conById.get(x.pc); return <section className="sec" key={x.y + "-" + x.pc}><h2>{x.y}</h2><p style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: "4px 20px" }}>{k && <a href={pcHref(k)}>{k.n}, {k.s}</a>}<Chip k={x.p} long /></p><Answers t={x} /><p className="src">Source: {SRC[x.src]}{x.pg ? `, page ${x.pg}` : ""}.</p></section>; })}
      <div className="w" style={{ paddingBottom: 72, paddingTop: 40 }}><p>See something wrong? <a href="/sources/#corrections">Ask for a correction</a>.</p></div>
    </>
  );
}
