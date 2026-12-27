import type { Metadata } from "next";
import Lines from "@/components/Lines";
import { Bars, Chip, Head, Src } from "@/components/ui";
import { colour, money } from "@/lib/data";
import { cr, num, num1 } from "@/lib/fmt";
export const metadata: Metadata = { title: "Party money and electoral bonds", description: "What national parties declared as income and spending, and the electoral bonds each party cashed, from public records." };
export default function Page() {
  const fy = Object.keys(money.finance), last = fy.at(-1)!, tot = (y: string, j: 0 | 1) => Object.values(money.finance[y]).reduce((a, b) => a + b[j], 0);
  const ks = [...new Set(fy.flatMap((y) => Object.keys(money.finance[y])))];
  return (
    <>
      <Head t="Party money"><p className="lead">National parties declared {cr(tot(last, 0))} of income in {last}, up from {cr(tot(fy[0], 0))} in {fy[0]}.</p></Head>
      <section className="w" style={{ paddingBottom: 72 }}>
        <h3>Declared income, ₹ crore</h3>
        <div style={{ marginTop: 16 }}><Lines h={400} dec={0} label="Declared income of national parties" xs={fy.map((y) => y.slice(2))} series={["BJP", "INC"].map((k) => ({ name: k, c: colour(k), v: fy.map((y) => money.finance[y][k]?.[0] ?? null) })).concat([{ name: "Others", c: "#a0a0a0", v: fy.map((y) => tot(y, 0) - money.finance[y].BJP[0] - money.finance[y].INC[0]) }])} /></div>
        <div className="tw"><table><thead><tr><th>Income, ₹ crore</th>{fy.map((y) => <th key={y} className="n">{y}</th>)}</tr></thead><tbody>{ks.map((k) => <tr key={k}><td><Chip k={k} /></td>{fy.map((y) => <td key={y} className="n">{money.finance[y][k] ? num1(money.finance[y][k][0]) : <span className="soft">No entry</span>}</td>)}</tr>)}<tr><td><b>Total</b></td>{fy.map((y) => <td key={y} className="n"><b>{num1(tot(y, 0))}</b></td>)}</tr></tbody></table></div>
        <div className="tw"><table><thead><tr><th>Spending, ₹ crore</th>{fy.map((y) => <th key={y} className="n">{y}</th>)}</tr></thead><tbody>{ks.map((k) => <tr key={k}><td><Chip k={k} /></td>{fy.map((y) => <td key={y} className="n">{money.finance[y][k] ? num1(money.finance[y][k][1]) : <span className="soft">No entry</span>}</td>)}</tr>)}</tbody></table></div>
        <Src>ADR analysis of audited accounts filed with the Election Commission. &ldquo;No entry&rdquo; means the party was not in that year&rsquo;s report on national parties.</Src>
      </section>
      <section className="sec black" id="bonds">
        <h2>Electoral bonds</h2>
        <p className="lead">Between April 2019 and January 2024 parties cashed {num(money.bondsTotal[0])} bonds worth {cr(money.bondsTotal[1])}. The Supreme Court struck the scheme down in February 2024 and ordered the records published.</p>
        <div className="grid2">
          <div><h3>Who cashed them</h3><Bars lab={90} rows={money.bondsParty.slice(0, 16).map(([k, , v]) => ({ t: <Chip k={k} />, v, d: cr(v), c: colour(k) }))} /></div>
          <div><h3>The largest buyers</h3><Bars lab={230} rows={money.bondsDonor.slice(0, 16).map(([n, , v]) => ({ t: <span className="small">{n}</span>, v, d: cr(v) }))} /></div>
        </div>
        <Src>ADR tables of bonds encashed by party and bought by donor, from data the State Bank of India gave the Election Commission. Smaller parties: {money.bondsParty.slice(16).map(([k, , v]) => `${k} ${cr(v)}`).join(", ")}.</Src>
      </section>
    </>
  );
}
