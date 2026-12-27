import type { Metadata } from "next";
import Promises from "@/components/Promises";
import { Chip, Head, Src } from "@/components/ui";
import { promises } from "@/lib/record";
import { manifestos } from "@/lib/data";
import { num } from "@/lib/fmt";
export const metadata: Metadata = { title: "Promise tracker", description: "Promises by parties that went on to govern, with the source of each promise and what the public record shows." };
const order = ["missed", "unfulfilled", "unproven", "waiting", "part", "late", "kept", "withdrawn"];
export default function Page() {
  const { terms, docs } = manifestos, rate = (d: (typeof docs)[number], i: number) => (d[3][i] / d[2]) * 1000;
  const mx = Math.max(...docs.flatMap((d) => terms.map((_, i) => rate(d, i))));
  return (
    <>
      <Head t="Promise tracker"><p className="lead">{promises.length} promises by parties that went on to govern. Each one says where it was made and what the public record shows.</p></Head>
      <div className="w" style={{ paddingBottom: 40 }}><Promises full rows={[...promises].sort((a, b) => order.indexOf(a.st) - order.indexOf(b.st))} />
        <p className="note">How we chose: the party had to win and form the government, and the promise had to be specific enough to check. We picked these {promises.length} by hand. The list is a start, not every promise and not a fair sample of any party, so do not use it to compare parties. <a href="/methodology/#promises">What each label means</a>. Know one we should add? <a href="/corrections/">Tell us</a>.</p></div>
      <section className="sec" style={{ paddingBottom: 0 }}><h2>What manifestos talk about</h2><p className="lead">How often each manifesto uses words about jobs, prices, corruption and nine other subjects, for every 1,000 words. Darker means more.</p></section>
      <div className="w" style={{ paddingBottom: 80, paddingTop: 28 }}>
        <div className="tw" style={{ marginTop: 0 }}><table style={{ minWidth: 1040 }}>
          <thead><tr><th>Manifesto</th><th className="n">Words</th>{terms.map(([t]) => <th key={t} style={{ textAlign: "center", paddingInline: 4 }}>{t}</th>)}</tr></thead>
          <tbody>{docs.map((d) => <tr key={d[0] + d[1]}><td style={{ whiteSpace: "nowrap" }}><Chip k={d[0]} /> {d[1]}</td><td className="n">{num(d[2])}</td>{terms.map(([t], i) => { const r = rate(d, i), a = Math.min(1, r / mx), v = Math.round(255 - a * 235); return <td key={t} title={`${t}: used ${d[3][i]} times`} style={{ textAlign: "center", padding: "10px 4px", border: "1px solid #fff", background: `rgb(${v},${v},${v})`, color: v < 118 ? "#fff" : "#000" }}>{r.toFixed(1)}</td>; })}</tr>)}</tbody>
        </table></div>
        <Src>English manifestos in the source folder. Counting words shows attention, not whether a promise is good or was kept. Scanned files with no readable text, including BJP 2009, are not counted.</Src>
        <h2 style={{ marginTop: 72 }}>Words counted</h2>
        <ul className="cols">{terms.map(([t, w]) => <li key={t}><b>{t}</b><br /><span className="small soft">{w}</span></li>)}</ul>
      </div>
    </>
  );
}
