import type { Metadata } from "next";
import PcMap from "@/components/PcMap";
import { Bars, Chip, Head, Src, Stack } from "@/components/ui";
import { type Close, assetTotals, caseTotals, colour, elections } from "@/lib/data";
import { num } from "@/lib/fmt";
type P = { params: Promise<{ year: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => elections.map((e) => ({ year: String(e.y) }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const y = (await params).year; return { title: `${y} Lok Sabha election`, description: `The ${y} Lok Sabha election: seats won by each party, turnout, the closest contests and the largest margins.` }; }

function Contests({ rows }: { rows: Close[] }) {
  const ru = rows.some((c) => c[5]);
  return <div className="tw"><table><thead><tr><th>Seat</th><th>Winner</th>{ru && <th>Runner-up</th>}<th className="n">Margin, votes</th></tr></thead><tbody>{rows.map((c) => <tr key={c[1] + c[2]}><td>{c[1]}, <span className="soft">{c[2]}</span></td><td>{c[3]} <Chip k={c[4]} after /></td>{ru && <td>{c[5] ?? "Not recorded"} {c[6] && <Chip k={c[6]} after />}</td>}<td className="n">{num(c[0])}</td></tr>)}</tbody></table></div>;
}
export default async function Page({ params }: P) {
  const y = +(await params).year, i = elections.findIndex((e) => e.y === y), e = elections[i], prev = elections[i - 1], next = elections[i + 1];
  const [p, n] = e.party[0], half = Math.floor(e.seats / 2) + 1, cs = caseTotals.find((c) => c[0] === y), as = assetTotals.find((c) => c[0] === y);
  const top = e.party.slice(0, 14), rest = e.party.slice(14);
  return (
    <>
      <Head t={`${y} general election`}>
        <dl className="facts">
          <div><dt>Largest party</dt><dd><Chip k={p} /><small>{n} of {e.seats} seats, {n >= half ? "a majority on its own" : `${half - n} short of a majority`}</small></dd></div>
          <div><dt>Turnout</dt><dd>{e.turnout.toFixed(1)}%{e.electors && <small>{num(e.electors)} registered voters in the seats recorded</small>}</dd></div>
          <div><dt>Parties that won a seat</dt><dd>{e.party.filter(([k]) => k !== "IND" && k !== "OTH").length}</dd></div>
          {cs && <div><dt>Winners who declared a case</dt><dd>{cs[2]}<small>of {cs[1]} analysed, {cs[3]} serious</small></dd></div>}
          {as && <div><dt>Average declared assets</dt><dd>₹{as[1].toFixed(2)} crore<small>{as[2]} winners at ₹1 crore or more</small></dd></div>}
        </dl>
      </Head>
      <section className="w" style={{ paddingBottom: 72 }}>
        {y === 1991 && <p className="lead" style={{ marginBottom: 28 }}>These are the 521 seats that voted in May and June 1991. Punjab’s 13 seats voted in February 1992, and are not counted here. Jammu and Kashmir did not vote.</p>}
        <Stack parts={e.party} />
        <Bars lab={170} rows={top.map(([k, v]) => ({ t: <Chip k={k} />, v, d: v, c: colour(k) }))} />
        {rest.length > 0 && <p className="small" style={{ marginTop: 20, maxWidth: "90ch" }}>Also won: {rest.map(([k, v], j) => <span key={k}><Chip k={k} /> {v}{j < rest.length - 1 ? ", " : ""}</span>)}</p>}
        <Src>{y >= 2009 ? `ADR report on Lok Sabha ${y} winners.` : `Election Commission of India, statistical report on the ${y} general election.`} Turnout from the ECI Atlas 2024.</Src>
      </section>
      {y >= 2009 && <section className="sec split rev" style={{ alignItems: "center" }}><PcMap fixedYear={String(y)} /><div><h2>The {y} map</h2><p className="lead">Click a seat to open its full record.</p></div></section>}
      {e.closest.length > 0 && <section className="sec"><h2>Closest contests</h2><Contests rows={e.closest} /><h2 style={{ marginTop: 72 }}>Largest margins</h2><Contests rows={e.widest} /><Src>Election Commission of India, statistical report on the {y} general election.</Src></section>}
      <nav className="sec" aria-label="Other elections" style={{ display: "flex", justifyContent: "space-between", gap: 24, paddingBlock: 40 }}>
        <span>{prev && <a href={`/elections/${prev.y}/`}>Previous: {prev.y}</a>}</span><span>{next && <a href={`/elections/${next.y}/`}>Next: {next.y}</a>}</span>
      </nav>
    </>
  );
}
