import type { Metadata } from "next";
import Lines from "@/components/Lines";
import { Head, Src } from "@/components/ui";
import { india, states } from "@/lib/data";
import { num } from "@/lib/fmt";
export const metadata: Metadata = { title: "Riots and crime, 2001 to 2012", description: "Riots and other crimes that police registered in India’s states from 2001 to 2012, from official crime records." };
const T: [string, string][] = [["RIOTS", "Riots"], ["CRUELTY BY HUSBAND OR HIS RELATIVES", "Cruelty by husband or relatives"], ["RAPE", "Rape"], ["DOWRY DEATHS", "Dowry deaths"], ["KIDNAPPING & ABDUCTION", "Kidnapping and abduction"], ["MURDER", "Murder"], ["THEFT", "Theft"], ["CHEATING", "Cheating"]];
export default function Page() {
  const xs = Array.from({ length: 12 }, (_, i) => 2001 + i), t = india.crime["TOTAL IPC CRIMES"];
  const rows = states.filter((s) => s.crime?.["TOTAL IPC CRIMES"].some(Boolean)).sort((a, b) => b.crime!["TOTAL IPC CRIMES"][11] - a.crime!["TOTAL IPC CRIMES"][11]);
  return (
    <>
      <Head t="Riots and crime"><p className="lead">Police registered {num(t[11])} crimes under the Indian Penal Code in 2012, against {num(t[0])} in 2001. The district files behind this page stop at 2012. For the whole country, see <a href="/record/#riots">riots from 1953 to 2023</a>.</p></Head>
      <section className="w" style={{ paddingBottom: 72 }}>
        <div className="grid2" style={{ marginTop: 0 }}>{T.map(([k, n]) => <div key={k}><h3>{n}</h3><div style={{ marginTop: 10 }}><Lines h={220} dec={0} label={`${n}, cases registered in India 2001 to 2012`} xs={xs} series={[{ name: n, c: k === "RIOTS" ? "#ff4a52" : "#f2f2f2", v: india.crime[k] }]} /></div></div>)}</div>
        <Src>National Crime Records Bureau, district-wise IPC crimes 2001 to 2012, summed from state totals. These are cases registered by police. A rise can mean more crime, or more people able to report it.</Src>
      </section>
      <section className="sec"><h2>By state, 2012</h2><div className="tw"><table><thead><tr><th>State or UT</th><th className="n">All IPC crimes</th><th className="n">Murder</th><th className="n">Rape</th><th className="n">Dowry deaths</th><th className="n">Riots</th></tr></thead><tbody>{rows.map((s) => <tr key={s.slug}><td><a href={`/states/${s.slug}/`}>{s.n}</a></td>{["TOTAL IPC CRIMES", "MURDER", "RAPE", "DOWRY DEATHS", "RIOTS"].map((k) => <td key={k} className="n">{num(s.crime![k][11])}</td>)}</tr>)}</tbody></table></div><Src>As above. Counts are not adjusted for population, so large states sit at the top. Telangana was part of Andhra Pradesh.</Src></section>
    </>
  );
}
