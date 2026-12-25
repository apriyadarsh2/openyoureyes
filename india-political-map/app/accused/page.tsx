import type { Metadata } from "next";
import Charges from "@/components/Charges";
import MostTable from "@/components/MostTable";
import PartyBars from "@/components/PartyBars";
import { Chip, Head, Src } from "@/components/ui";
import { conById, pcHref } from "@/lib/data";
import { chargeList, chargeSets, partyHouses, topRows } from "@/lib/props";
import { mlaStates } from "@/lib/mla";
import { CAND24, OFFENCE, WINNERS, accused, convicted, houses } from "@/lib/record";
export const metadata: Metadata = { title: "Who is accused of what", description: "Declared criminal cases, serious cases and convictions by party, constituency, MP, MLA and MLC, with sources." };
const K = { stands: "Still stands", cleared: "Cleared", stayed: "Conviction paused", unknown: "No later result found" };
export default function Page() {
  const { mla, mlc } = houses, seats = accused.seats.map((s) => ({ id: s[0], n: s[1], s: s[2], h: pcHref(conById.get(s[0])!), a: s[3], c: s[4], x: s[5], v: s[6], t: s[7] }));
  return (<>
    <Head t="Accused, and convicted"><p className="lead">What candidates swore about their own criminal cases. Nobody else wrote this about them. They signed it.</p></Head>

    <section className="w" style={{ paddingBottom: 72 }}>
      <div className="years">{WINNERS.map(([y, n, c, s]) => <a key={y} href={`/elections/${y}/`}><b>{y}</b><span className="col" aria-hidden><i style={{ height: `${(c / n) * 100}%` }} /><i className="s" style={{ height: `${(s / n) * 100}%` }} /></span><span><strong>{c}</strong> accused<br /><em>{s} serious</em><small>of {n} winners checked</small></span></a>)}</div>
      <Src>ADR, Lok Sabha winners 2009 to 2024. In 2024, {CAND24.v} of all {CAND24.n.toLocaleString("en-IN")} candidates declared a conviction, and 27 of the 543 seats went to one of them. In 8 of those seats it was a prison term. The rest were fines or warnings.</Src>
    </section>

    <section className="sec" id="party"><h2>By party</h2><PartyBars houses={partyHouses} more={14} /></section>

    <section className="sec black" id="charges"><h2>By type of crime</h2><p className="lead">How many people from each party face at least one charge of each kind.</p><Charges offences={[...chargeList, ["rob", OFFENCE.rob], ["elec", OFFENCE.elec]]} sets={chargeSets} /><Src>Counted from the cases in ADR’s 2024 annexures. One person can appear in several columns.</Src></section>

    <section className="sec" id="mps"><h2>By MP and by constituency</h2>
      <MostTable mps={topRows} seats={seats} offence={OFFENCE} />
      <Src>ADR, Lok Sabha 2024. Many cases against leaders of protests are for blocking roads or defying orders, so read the list of charges, not only the number.</Src></section>

    <section className="sec black" id="mlas"><h2>MLAs</h2>
      <p className="lead">{mla.c.toLocaleString("en-IN")} of {mla.n.toLocaleString("en-IN")} sitting MLAs have declared criminal cases. {mla.murder} face murder charges, {mla.att} attempt to murder and {mla.women} crimes against women, {mla.rape} of them rape.</p>
      <p style={{ marginTop: 26 }}><a className="btn" href="/mlas/">Find your MLA</a></p>
      <div className="tw"><table><thead><tr><th>State</th><th className="n">MLAs checked</th><th className="n">Accused</th><th className="n">Share</th><th className="n">Serious</th></tr></thead><tbody>
        {mla.state.map((r) => <tr key={r[0]}><td><a href={`/mlas/?state=${mlaStates.find((x) => x.st === r[0])!.slug}`}>{r[0]}</a> <span className="soft">{r[1]}</span></td><td className="n">{r[2]}</td><td className="n"><b>{r[3]}</b></td><td className="n">{Math.round((r[3] / r[2]) * 100)}%</td><td className="n">{r[4]}</td></tr>)}
      </tbody></table></div>
      <Src><a href={mla.url}>ADR, sitting MLAs, December 2026</a>. The year is when each assembly was elected.</Src></section>

    <section className="sec" id="mlcs"><h2>MLCs</h2><p className="lead">Six states have a legislative council. We found one published count, for {mlc.where} in {mlc.d}: {mlc.s} of {mlc.n} members checked had declared serious cases, {mlc.murder} of them murder.</p><Src><a href={mlc.url}>ADR, Uttar Pradesh Legislative Council</a>. No report was found for Bihar, Maharashtra, Karnataka, Telangana or Andhra Pradesh.</Src></section>

    <section className="sec" id="convicted"><h2>They lost their seats. Then what?</h2><p className="lead">MPs and MLAs who lost a seat after a conviction since 2013, and what the courts did next, as far as we could confirm it.</p>
      <div className="tw"><table className="conv"><thead><tr><th>Name</th><th>Seat</th><th>Convicted of</th><th>What happened next</th></tr></thead><tbody>{convicted.map((c) => <tr key={c.n + c.y}><td><b>{c.n}</b><br /><Chip k={c.p} /></td><td>{c.h}, {c.seat}</td><td>{c.off}<br /><span className="soft">{c.sen === "Life" ? "Life in prison" : c.sen}, {c.y}</span></td><td><b className={`tag ${c.k}`}>{K[c.k]}</b><br />{c.out} <a href={c.url}>Report</a></td></tr>)}</tbody></table></div>
      <Src>News reports linked in each row, starting from <a href="https://en.wikipedia.org/wiki/Disqualification_of_convicted_representatives_in_India">Wikipedia’s list of 28</a>. Ten are left out because we could not confirm their current court status. Party is the one at the time.</Src></section>

    <section className="sec" id="sections"><h2>What we counted</h2><p className="lead">“Serious” is ADR’s definition: crimes that carry five years or more, that are non-bailable, or that involve murder, rape, kidnapping, corruption, bribery or harm to women.</p>
      <div className="tw"><table><thead><tr><th>Type</th><th>Sections of the Indian Penal Code</th></tr></thead><tbody>{accused.offences.map(([k, n, s]) => <tr key={k}><td>{n}</td><td>{s.length ? s.join(", ") : "Prevention of Corruption Act"}</td></tr>)}</tbody></table></div>
      <p style={{ marginTop: 28 }}>Looking for riots and crime in each state? <a href="/crime/">See police records by state</a>.</p></section>
  </>);
}
