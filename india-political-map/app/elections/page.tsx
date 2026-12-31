import type { Metadata } from "next";
import { Chip, Head, Src, Stack } from "@/components/ui";
import Lines from "@/components/Lines";
import { elections } from "@/lib/data";
export const metadata: Metadata = { title: "Lok Sabha elections, 1951 to 2024", description: "Every Lok Sabha general election since 1951: turnout, seats won by each party, the closest contests and the largest margins." };
export default function Page() {
  return (
    <>
      <Head t="Eighteen general elections"><p className="lead">Every seat won since 1951. Open a year for the full party count, the closest contests and the largest margins.</p></Head>
      <div className="w" style={{ paddingBottom: 80 }}>
        <ul className="rows" style={{ marginTop: 0 }}>
          {[...elections].reverse().map((e) => (
            <li key={e.y}>{!e.party.length ? <p className="soft" style={{ padding: "16px 0" }}><b style={{ color: "var(--ink)" }}>{e.y}</b>: no official party totals loaded. {e.turnout.toFixed(1)}% voted.</p> : <a href={`/elections/${e.y}/`}><span className="yr">{e.y}</span><span><Stack parts={e.party} /><span className="sub" style={{ display: "flex", flexWrap: "wrap", gap: "2px 18px" }}>{e.party.filter(([p]) => p !== "OTH").slice(0, 4).map(([p, n]) => <span key={p}><Chip k={p} link={false} /> {n}</span>)}</span></span><span className="end soft">{e.turnout.toFixed(1)}% voted</span></a>}</li>
          ))}
        </ul>
      </div>
      <section className="sec split">
        <div><h2>Turnout</h2><p className="lead">In 1951, {elections[0].turnout}% of voters cast a ballot. In 2024, {elections.at(-1)!.turnout}% did.</p></div>
        <div><Lines label="Voter turnout by general election" xs={elections.map((e) => e.y)} unit="%" series={[{ name: "Turnout", c: "#f2f2f2", v: elections.map((e) => e.turnout) }]} />
          <Src>Election Commission of India, statistical reports for 1951 to 2004, and the ECI Atlas 2024 for turnout. Winners from 2009 come from ADR reports. The 1991 figures cover the 521 seats that voted in May and June 1991. Punjab’s 13 seats voted in February 1992. Jammu and Kashmir did not vote.</Src></div>
      </section>
    </>
  );
}
