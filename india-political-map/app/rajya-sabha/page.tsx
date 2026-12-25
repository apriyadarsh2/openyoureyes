import type { Metadata } from "next";
import { Chip, Head, Src } from "@/components/ui";
import { rs } from "@/lib/data";
import { inr } from "@/lib/fmt";
export const metadata: Metadata = { title: "Rajya Sabha members" };
export default function Page() {
  const c = rs.filter((r) => r.cases > 0).length, s = rs.filter((r) => r.ser > 0).length;
  return (
    <>
      <Head t="Rajya Sabha"><p className="lead">{c} of the {rs.length} members ADR analysed in March 2026 declared a criminal case. {s} declared a serious one.</p></Head>
      <div className="w" style={{ paddingBottom: 80 }}>
        <div className="tw" style={{ marginTop: 0 }}><table><thead><tr><th>Member</th><th>Party</th><th>State or UT</th><th>Term</th><th className="n">Declared cases</th><th className="n">Declared assets</th></tr></thead><tbody>{rs.map((r) => <tr key={r.n + r.s}><td>{r.n}</td><td><Chip k={r.p} /></td><td>{r.s}</td><td style={{ whiteSpace: "nowrap" }}>{r.term}</td><td className="n">{r.cases}{r.ser ? <span className="soft">, {r.ser} serious</span> : null}</td><td className="n">{inr(r.tot)}</td></tr>)}</tbody></table></div>
        <Src>ADR, analysis of sitting Rajya Sabha MPs, March 2026. A declared case is not a conviction.</Src>
      </div>
    </>
  );
}
