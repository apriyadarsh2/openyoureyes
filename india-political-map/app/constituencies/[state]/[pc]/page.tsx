import { gazette, revised } from "@/lib/pc";
import type { Metadata } from "next";
import { share } from "@/lib/site";
import Compare from "@/components/Compare";
import { Chip, Head, Src } from "@/components/ui";
import { compareProps } from "@/lib/props";
import { seatNow } from "@/lib/now";
import { told } from "@/lib/seat";
import { cons, personById, stateByName } from "@/lib/data";
import { inr, num } from "@/lib/fmt";
type P = { params: Promise<{ state: string; pc: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => cons.map((c) => ({ state: stateByName.get(c.s)!.slug, pc: c.slug }));
const get = async (p: P["params"]) => { const { state, pc } = await p; return cons.find((c) => c.slug === pc && stateByName.get(c.s)?.slug === state)!; };
export async function generateMetadata({ params }: P): Promise<Metadata> { const c = await get(params); return { title: `${c.n}, ${c.s}`, description: `Everyone elected to the Lok Sabha from ${c.n}, ${c.s}, with declared cases, assets and margins.`, openGraph: share(`constituencies/${stateByName.get(c.s)!.slug}/${c.slug}`, `${c.n}, ${c.s}, on OpenYourEyes`) }; }
export default async function Page({ params }: P) {
  const c = await get(params), st = stateByName.get(c.s)!;
  const mps = [...c.mp].reverse().map(([y, id]) => ({ y, p: personById.get(id)!, t: personById.get(id)!.e.find((t) => t.y === y && t.pc === c.id) })).filter((m) => m.t);
  const prior = revised[c.id]?.previous, changed = prior && prior !== c.n;
  const hist = [...c.hist].reverse(), now = mps.find((m) => m.y === 2024), later = seatNow(c.id);
  return (
    <>
      <Head t={c.n} hi={c.hi}>
        <p className="lead">Seat number {c.no} in <a href={`/states/${st.slug}/`}>{c.s}</a>{c.r === "SC" ? ", reserved for Scheduled Castes" : c.r === "ST" ? ", reserved for Scheduled Tribes" : ""}.</p>
        {revised[c.id] && <p className="small soft" style={{ marginTop: 12 }}>The name, number and reservation follow the <a href={gazette}>2024 election gazette</a>. {changed && <>Earlier records on this page are filed under <b>{prior}</b>. Boundaries may differ.</>}</p>}
        {later && <p className="note"><b>{later.k === "vacant" ? "This seat is empty now." : <>The MP now is {later.n}, <Chip k={later.p!} />.</>}</b> {told(later, "MP")}{later.src && <> <a href={later.src[1]}>{later.src[0]}</a>.</>} {later.k === "member" ? "We hold no sworn record for the new MP yet. " : ""}The figures below are for the winner of the 2024 general election.</p>}
        {now?.t && <dl className="facts"><div><dt>Elected in 2024</dt><dd><a href={`/politicians/${now.p.id}/`}>{now.p.n}</a><small><Chip k={now.t.p} long /></small></dd></div><div><dt>Declared cases</dt><dd>{now.t.cases ?? "Not available"}{now.t.cases ? <small>{now.t.ser ?? 0} serious {now.t.ser === 1 ? "charge" : "charges"} by ADR’s definition</small> : null}</dd></div><div><dt>Declared assets</dt><dd>{inr(now.t.tot)}</dd></div></dl>}
      </Head>
      <div className="w" style={{ paddingBottom: 80 }}>
        <h2 style={{ marginTop: 24 }}>Who asked for your vote</h2>
        <Compare seat={c.id} embedded {...compareProps} />
        <h2 style={{ marginTop: 72 }}>Winners since 2009</h2>
          {changed && <p>Rows before 2024 refer to {prior}.</p>}
        <div className="tw"><table><thead><tr><th>Year</th><th>Winner</th><th>Party</th><th className="n">Declared cases</th><th className="n">Declared assets</th></tr></thead><tbody>{mps.map((m) => <tr key={m.y}><td>{m.y}</td><td><a href={`/politicians/${m.p.id}/`}>{m.p.n}</a></td><td><Chip k={m.t!.p} /></td><td className="n">{m.t!.cases ?? (m.t!.alt ? <>{m.t!.alt.cases}*</> : "Not available")}</td><td className="n">{m.t!.alt ? <>{inr(m.t!.alt.tot)}*</> : inr(m.t!.tot)}</td></tr>)}</tbody></table></div>
        <Src>ADR reports on Lok Sabha winners. {mps.some((m) => m.t!.alt) && "* ADR could not analyse this paper. The figure is from the 2004 to 2019 affidavit file. "}By-elections are not in this table. A pending case is not a conviction.</Src>
        {hist.length > 0 ? <>
          <h2 style={{ marginTop: 72 }}>Before 2009</h2>
          <div className="tw"><table><thead><tr><th>Year</th><th>Winner</th><th>Party</th><th>Runner-up</th><th className="n">Margin, votes</th><th className="n">Turnout</th></tr></thead><tbody>{hist.map((h, i) => <tr key={i}><td>{h[0]}</td><td>{h[1]}</td><td><Chip k={h[2]} /></td><td>{h[5] ? <>{h[5]} {h[6] && <Chip k={h[6]} after />}</> : <span className="soft">Not recorded</span>}</td><td className="n">{h[4] === null ? "Not recorded" : num(h[4])}</td><td className="n">{h[7] === null ? "Not recorded" : `${h[7]}%`}</td></tr>)}</tbody></table></div>
          <Src>Election Commission of India statistical reports. Seats are matched by name. Boundaries were redrawn several times, so an older {prior ?? c.n} did not cover exactly the same area.</Src>
        </> : <p className="note">We did not match this seat to a record in the Election Commission reports for 1951 to 2004.</p>}
      </div>
    </>
  );
}
