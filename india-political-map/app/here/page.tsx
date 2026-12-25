import type { Metadata } from "next";
import Here from "@/components/Here";
import { Head, Src } from "@/components/ui";
import { mlaStates } from "@/lib/mla";
import { compareProps } from "@/lib/props";
export const metadata: Metadata = { title: "Who runs the place you stand in", description: "Use your location to see everyone who represents you, from your ward to the Prime Minister, with the criminal cases and wealth each one swore to." };
export default function Page() {
  return (<>
    <Head t="Who runs this place?"><p className="lead">Stand anywhere in India. See everyone who holds power over that spot, from the bottom up, and what each one swore about their own cases and money.</p></Head>
    <section className="w" style={{ paddingBottom: 96 }}><Here states={mlaStates} {...compareProps} />
      <Src>MPs: the official member lists of the <a href="https://sansad.in/ls/members">Lok Sabha</a> and <a href="https://sansad.in/rs/members">Rajya Sabha</a>. MLCs and the Chief Minister: <a href="https://www.telangana.gov.in/legislature/members-of-legislative-council/">Telangana government</a>. Assembly borders: <a href="https://data.telangana.gov.in/dataset/telangana-assembly-constituency-shape-files">Chief Electoral Officer, Telangana</a>. Cases and assets: sworn affidavits filed with the Election Commission, as compiled by <a href="https://adrindia.org">ADR</a>. A declared case is an accusation, not a conviction.</Src></section>
  </>);
}
