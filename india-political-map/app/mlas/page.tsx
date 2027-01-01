import type { Metadata } from "next";
import MlaTool from "@/components/MlaTool";
import { Head, Src } from "@/components/ui";
import { mlaStates } from "@/lib/mla";
import { compareProps } from "@/lib/props";
import { houses } from "@/lib/record";
import { num } from "@/lib/fmt";
import { current, emptySeats } from "@/lib/now";
import { day } from "@/lib/seat";
export const metadata: Metadata = { title: "Your MLA", description: "Affidavit profiles in 31 assemblies, including criminal cases, serious charges, assets, debts and education, as they swore themselves." };
export default function Page() {
  const { mla } = houses;
  return (<>
    <Head t="Who is your MLA?"><p className="lead">ADR covers {num(mla.n)} MLAs across 31 assemblies. {num(mla.c)} declared criminal cases. <a href="/here/">Look up any of the 4,123 seats</a>, including those without an affidavit profile.</p></Head>
    <div className="w" style={{ paddingBottom: 88 }}><MlaTool states={mlaStates} path="/mlas/" {...compareProps} />
      <Src><a href={mla.url}>ADR, sitting MLAs, December 2026</a>, from each MLA’s own affidavit at their last election. Outside the five states that vote next, ADR names only murder, attempt to murder and rape, so other charges are not listed. ADR’s report has 4,084 of the 4,123 seats. Of the other 39, 20 were empty and 19 have no profile there. For those 19 we read the sworn papers ourselves, on the <a href="https://affidavit.eci.gov.in/">Election Commission’s portal</a>. {emptySeats} seats are empty by our check of {day(current.asof)}, and each one says so. A pending case is an accusation, not a conviction.</Src></div>
  </>);
}
