import type { Metadata } from "next";
import StateTable from "@/components/StateTable";
import { Head, Src } from "@/components/ui";
import { states } from "@/lib/data";
export const metadata: Metadata = { title: "States", description: "Compare India’s states and union territories side by side, then open one for its elections, budget, crime and housing record." };
export default function Page() {
  return (
    <>
      <Head t="States, side by side"><p className="lead">Pick a column to sort. Open a state for its elections, budget, crime and housing record.</p></Head>
      <div className="w" style={{ paddingBottom: 80 }}>
        <StateTable rows={states.map((s) => ({ n: s.n, slug: s.slug, pcs: s.pcs, pc: s.pc?.[13] ?? null, debtp: s.debtp?.at(-1) ?? null, edu: s.edu?.at(-1) ?? null, hlth: s.hlth?.at(-1) ?? null, cases: s.mp.n ? (s.mp.cases / s.mp.n) * 100 : null }))} />
        <Src>RBI, State Finances, Statements 20, 26 and 27. Debt is the budget estimate for end March 2026 and spending shares are 2025-26 budget estimates. Income is per capita net state domestic product at current prices from the state GDP workbook dated 15 April 2026. Cases from ADR 2024. RBI does not report union territories without a legislature.</Src>
      </div>
    </>
  );
}
