import type { Metadata } from "next";
import MlaTool from "@/components/MlaTool";
import { Head, Src } from "@/components/ui";
import { mlaStates } from "@/lib/mla";
import { compareProps } from "@/lib/props";
import { houses } from "@/lib/record";
import { num } from "@/lib/fmt";
export const metadata: Metadata = { title: "Your MLA", description: "Every sitting MLA in 31 assemblies: criminal cases, serious charges, assets, debts and education, as they swore themselves." };
export default function Page() {
  const { mla } = houses;
  return (<>
    <Head t="Who is your MLA?"><p className="lead">{num(mla.n)} people sit in India’s 31 state assemblies. {num(mla.c)} of them declared criminal cases. Find yours.</p></Head>
    <div className="w" style={{ paddingBottom: 88 }}><MlaTool states={mlaStates} path="/mlas/" {...compareProps} />
      <Src><a href={mla.url}>ADR, sitting MLAs, December 2026</a>, from each MLA’s own affidavit at their last election. Outside the five states that vote next, ADR names only murder, attempt to murder and rape, so other charges are not listed. 20 seats are empty or were not checked. A declared case is an accusation, not a conviction.</Src></div>
  </>);
}
