import type { Metadata } from "next";
import MostTable from "@/components/MostTable";
import Sworn from "@/components/Sworn";
import Tally from "@/components/Tally";
import { Bars, Head, Src } from "@/components/ui";
import { conById, pcHref, people } from "@/lib/data";
import { chargeList, chargeTotals, marks, topRows } from "@/lib/props";
import { mlaStates } from "@/lib/mla";
import { CAND24, OFFENCE, PEOPLE24, accused, houses } from "@/lib/record";
export const metadata: Metadata = { title: "Declared criminal cases", description: "Declared criminal cases, serious cases and convictions by election, constituency, MP, MLA and MLC, with sources." };
export default function Page() {
  const sworn = people.filter((p) => p.e.some((e) => !e.na && e.cases !== undefined)), ever = sworn.filter((p) => p.e.some((e) => e.cases)).length;
  const { mla, mlc } = houses, seats = accused.seats.map((s) => ({ id: s[0], n: s[1], s: s[2], h: pcHref(conById.get(s[0])!), a: s[3], c: s[4], x: s[5], v: s[6], t: s[7] }));
  return (<>
    <Head t="Declared cases and convictions"><p className="lead">What candidates swore about their own criminal cases, as compiled by ADR. We grouped the sections of law into types.</p></Head>

    <section className="w" style={{ paddingBottom: 72 }}>
      <h2>Lok Sabha winners since 1951</h2>
      <Sworn />
      <p style={{ marginTop: 28 }}>Candidates did not have to declare cases before 2004. The <a href="https://indiankanoon.org/doc/15059075/">Supreme Court</a> settled in March 2003 that voters must be told. So nobody can say how many earlier winners had cases.</p>
      <Src>ADR, counted by seat, from winners’ affidavits. The <a href="https://www.adrindia.org/content/record-46-of-indian-mps-face-criminal-cases">2004 figure</a> is ADR’s printed total of 125, or 23%. ADR does not say how many of the other 418 papers were checked, so we show them as not known. ADR could check 542 winners in 2014 and 539 in 2019.</Src>
      <h3 style={{ marginTop: 64 }}>Declared, and did not declare</h3>
      <div className="tw"><table><thead><tr><th>Who</th><th className="n">Checked</th><th className="n">Declared a case</th><th className="n">Declared none</th><th className="n">Share that declared</th></tr></thead><tbody>
        {([["People elected to the Lok Sabha, 2009 to 2024", sworn.length, ever], ["Candidates for the Lok Sabha, 2024", CAND24.n, CAND24.c], ["Rajya Sabha members, March 2026", accused.rsT[0], accused.rsT[1]], ["MLAs, December 2026", mla.n, mla.c]] as [string, number, number][]).map(([t, n, c]) => <tr key={t}><td>{t}</td><td className="n">{n.toLocaleString("en-IN")}</td><td className="n"><b className="red">{c.toLocaleString("en-IN")}</b></td><td className="n"><b>{(n - c).toLocaleString("en-IN")}</b></td><td className="n">{Math.round((c / n) * 100)}%</td></tr>)}
      </tbody></table></div>
      <Src>ADR reports, and for the first row the affidavits we hold. In that row each person counts once, and “declared” means at any of those elections. “Declared none” means none in the papers we hold: for a few people one paper is missing. We do not rank parties by cases, because a party that wins more seats would always come out on top.</Src>
    </section>

    <section className="sec" id="wall"><h2>251 of 543 seats in 2024</h2>
      <p className="lead">Every scratch on this wall is one seat. Touch one to see who won it. Counted as people, that is {PEOPLE24.c} of {PEOPLE24.people}, because Rahul Gandhi won two seats. 27 seats went to someone who declared a conviction.</p>
      <Tally marks={marks} totals={[543, 251, 170, 27]} />
      <Src>ADR, winning candidates, Lok Sabha 2024, from their own sworn affidavits. Of all candidates, {CAND24.v} declared a conviction. In 17 of the 27 seats the affidavit lists only fines or a warning, and in two it lists fines with custody until the court rose for the day. In eight it was a prison term. Where a court has since set a conviction aside or put it on hold, the report card says so.</Src></section>

    <section className="sec red-sec" id="odds"><h2>Did declaring a case matter to voters?</h2>
      <div className="odds"><div><b>15.3%</b><span>of candidates who declared criminal cases won</span></div><div className="lo"><b>4.4%</b><span>of candidates who declared none won</span></div></div>
      <p className="lead">This does not show that the cases helped anyone win.</p>
      <Src>ADR, Lok Sabha 2024, {CAND24.n.toLocaleString("en-IN")} candidates checked. Big parties field more candidates with declared cases and also win more seats, which is part of the gap.</Src></section>

    <section className="sec black" id="charges"><h2>By type of allegation</h2><p className="lead">How many of the MPs elected in 2024 declared at least one case of each kind.</p>
      <Bars lab={230} rows={[...chargeList, ["rob", OFFENCE.rob], ["elec", OFFENCE.elec]].map(([k, t]) => ({ t, v: chargeTotals[k], d: chargeTotals[k], c: "var(--red)" })).sort((a, b) => b.v - a.v)} />
      <Src>Counted from the cases in ADR’s 2024 annexures. One person can appear in several rows. These are the cases sworn in 2024. One of the four murder cases had already ended in an acquittal, which is under appeal.</Src></section>

    <section className="sec" id="mps"><h2>By MP and by constituency</h2>
      <MostTable mps={topRows} seats={seats} offence={OFFENCE} />
      <Src>ADR, Lok Sabha 2024. Many cases against leaders of protests are for blocking roads or defying orders, so read the list of cases, not only the number.</Src></section>

    <section className="sec black" id="mlas"><h2>MLAs</h2>
      <p className="lead">{mla.c.toLocaleString("en-IN")} of {mla.n.toLocaleString("en-IN")} sitting MLAs have declared criminal cases. {mla.murder} declared a murder case, {mla.att} attempt to murder and {mla.women} crimes against women, {mla.rape} of them rape.</p>
      <p style={{ marginTop: 26 }}><a className="btn" href="/mlas/">Find your MLA</a></p>
      <div className="tw"><table><thead><tr><th>State</th><th className="n">MLAs checked</th><th className="n">Declared cases</th><th className="n">Share</th><th className="n">Serious</th></tr></thead><tbody>
        {mla.state.map((r) => <tr key={r[0]}><td><a href={`/mlas/?state=${mlaStates.find((x) => x.st === r[0])!.slug}`}>{r[0]}</a> <span className="soft">{r[1]}</span></td><td className="n">{r[2]}</td><td className="n"><b>{r[3]}</b></td><td className="n">{Math.round((r[3] / r[2]) * 100)}%</td><td className="n">{r[4]}</td></tr>)}
      </tbody></table></div>
      <Src><a href={mla.url}>ADR, sitting MLAs, December 2026</a>. The year is when each assembly was elected.</Src></section>

    <section className="sec" id="mlcs"><h2>MLCs</h2><p className="lead">Six states have a legislative council. We found one published count, for {mlc.where} in {mlc.d}: {mlc.s} of {mlc.n} members checked had declared serious cases, {mlc.murder} of them murder.</p><Src><a href={mlc.url}>ADR, Uttar Pradesh Legislative Council</a>. No report was found for Bihar, Maharashtra, Karnataka, Telangana or Andhra Pradesh.</Src></section>

    <section className="sec" id="sections"><h2>What we counted</h2><p className="lead">“Serious” is ADR’s definition: crimes that carry five years or more, that are non-bailable, or that involve murder, rape, kidnapping, corruption, bribery or harm to women.</p>
      <div className="tw"><table><thead><tr><th>Type</th><th>Sections of the Indian Penal Code</th></tr></thead><tbody>{accused.offences.map(([k, n, s]) => <tr key={k}><td>{n}</td><td>{s.length ? s.join(", ") : "Prevention of Corruption Act"}</td></tr>)}</tbody></table></div>
      <p style={{ marginTop: 28 }}>Looking for riots and crime in each state? <a href="/crime/">See police records by state</a>.</p></section>
  </>);
}
