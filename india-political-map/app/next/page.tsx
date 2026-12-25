import { readFileSync } from "node:fs";
import type { Metadata } from "next";
import MlaTool from "@/components/MlaTool";
import NextStates from "@/components/NextStates";
import { Head, Src } from "@/components/ui";
import { mlaStates } from "@/lib/mla";
import { compareProps } from "@/lib/props";
export const metadata: Metadata = { title: "2027 elections: who is asking for your vote", description: "Punjab, Uttar Pradesh, Uttarakhand, Goa and Manipur vote next. See your MLA's criminal cases and wealth and everyone who files against them." };
export default function Page() {
  const S = mlaStates.filter((s) => s.next);
  const filed = S.reduce((a, s) => a + Object.values(JSON.parse(readFileSync(`public/data/filed/${s.slug}.json`, "utf8")).rows as Record<string, unknown[]>).flat().length, 0);
  return (<>
    <Head t="They want your vote in 2027."><p className="lead">Five states choose new governments early next year. See what your MLA swore last time. Everyone who files to replace them will appear beside them, straight from the Election Commission.</p></Head>
    <section className="w" style={{ paddingBottom: 64 }}><NextStates /><p className="note">{filed ? `${filed.toLocaleString("en-IN")} people have filed nomination papers so far. Choose your seat to see them. The cases and assets shown are still from each person’s last affidavit, until the new ones are read and checked.` : "Expected in February and March 2027. Nobody has filed nomination papers yet, so there are no new affidavits. What you see is from the last one."}</p></section>
    <section className="sec" id="seat"><MlaTool states={S} path="/next/" {...compareProps} />
      <Src>MLAs: <a href="https://adrindia.org/content/Analysis-of-Sitting-MLAs-from-28-State-Assemblies-and-3-Union-Territories-of-India-2026">ADR, sitting MLAs, December 2026</a>, and its 2022 reports on winners in these five states. Candidates: the Election Commission’s affidavit portal, once nominations open. We do not list names reported by parties or the press. A declared case is an accusation, not a conviction.</Src></section>
  </>);
}
