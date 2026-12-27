import { cons, states } from "@/lib/data";
import type { Metadata } from "next";
import Here from "@/components/Here";
import { Head, Src } from "@/components/ui";
import { mlaStates } from "@/lib/mla";
import { compareProps } from "@/lib/props";
export const metadata: Metadata = { title: "Who runs the place you stand in", description: "Use your location to see everyone who represents you, from your ward to the Prime Minister, with the criminal cases and wealth each one swore to." };
export default function Page() {
  const regions = states.map((s) => ({
    st: s.n, slug: s.slug,
    direct: mlaStates.some(a => a.slug === s.slug) ? [] : cons.filter(c => c.s === s.n).map(c => ({ id: String(c.id), n: c.n }))
  }));
  return (<>
    <Head t="Who runs this place?"><p className="lead">Choose your area to see the representatives we could verify and what they declared. <a href="/places/">Find a village, panchayat or ward</a> even where member names are missing.</p></Head>
    <section className="w" style={{ paddingBottom: 96 }}><Here states={regions} {...compareProps} />
      <Src>MPs: the official member lists of the <a href="https://sansad.in/ls/members">Lok Sabha</a> and <a href="https://sansad.in/rs/members">Rajya Sabha</a>. Seats: the <a href="https://voters.eci.gov.in">Election Commission’s</a> list. Chief Ministers: each legislature’s page on <a href="https://www.neva.gov.in">NeVA</a>, checked against a second state government site. Ward members: State Election Commissions, municipalities including the <a href="https://chennaicorporation.gov.in/gcc/council/council-address/">Greater Chennai Corporation</a>, and <a href="https://egramswaraj.gov.in">eGramSwaraj</a> for villages. State councils: NeVA, the councils’ own lists, and the <a href="https://www.telangana.gov.in/legislature/members-of-legislative-council/">Telangana government</a>. Cases and assets: sworn affidavits filed with the Election Commission, as compiled by <a href="https://adrindia.org">ADR</a>. A pending case is an accusation, not a conviction.</Src></section>
  </>);
}
