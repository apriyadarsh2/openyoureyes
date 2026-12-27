import type { Metadata } from "next";
import { Chip, Head, Src } from "@/components/ui";
import { elections as every, parties } from "@/lib/data";
import { num } from "@/lib/fmt";
const elections = every.filter((e) => e.party.length);     // 1991 is left out: no official party totals yet
export const metadata: Metadata = { title: "Parties", description: "Every party that has won a Lok Sabha seat since 1951, and how many seats each one holds after 2024." };
export default function Page() {
  const rows = parties.filter((p) => p.k !== "IND" && p.k !== "OTH").map((p) => {
    const w = elections.map((e) => [e.y, e.party.find(([k]) => k === p.k)?.[1] ?? 0] as const).filter((x) => x[1]);
    return { p, sum: w.reduce((a, b) => a + b[1], 0), best: [...w].sort((a, b) => b[1] - a[1])[0], first: w[0]?.[0], last: w.at(-1)?.[0], now: elections.at(-1)!.party.find(([k]) => k === p.k)?.[1] ?? 0 };
  }).filter((r) => r.sum).sort((a, b) => b.now - a.now || b.sum - a.sum);
  return (
    <>
      <Head t="Parties"><p className="lead">{rows.length} parties have won a Lok Sabha seat since 1951. {rows.filter((r) => r.now).length} hold one after 2024.</p></Head>
      <div className="w" style={{ paddingBottom: 80 }}>
        <div className="tw" style={{ marginTop: 0 }}><table>
          <thead><tr><th>Party</th><th className="n">Seats in 2024</th><th className="n">Best result</th><th className="n">All seats won</th><th className="n">Years active</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.p.k}><td><Chip k={r.p.k} long /></td><td className="n">{r.now || "None"}</td><td className="n">{r.best[1]} in {r.best[0]}</td><td className="n">{num(r.sum)}</td><td className="n">{r.first === r.last ? r.first : `${r.first} to ${r.last}`}</td></tr>)}</tbody>
        </table></div>
        <Src>Election Commission of India statistical reports 1951 to 2004 and ADR reports 2009 to 2024. Parties that split or changed name are listed as they stood at each election.</Src>
      </div>
    </>
  );
}
