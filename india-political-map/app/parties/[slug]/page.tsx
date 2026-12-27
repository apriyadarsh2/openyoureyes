import type { Metadata } from "next";
import Lines from "@/components/Lines";
import { Bars, Chip, Head, Src } from "@/components/ui";
import { colour, conById, elections as every, manifestos, money, parties, pcHref, people } from "@/lib/data";
import { cr, inr, num, plural } from "@/lib/fmt";
const elections = every.filter((e) => e.party.length);     // 1991 is left out: no official party totals yet
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
const list = parties.filter((p) => p.k !== "IND" && p.k !== "OTH");
export const generateStaticParams = () => list.map((p) => ({ slug: p.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const s = (await params).slug; const n = list.find((p) => p.slug === s)!.n; return { title: n, description: `${n}: the Lok Sabha seats it has won since 1951, election by election, with sources.` }; }
export default async function Page({ params }: P) {
  const slug = (await params).slug, p = list.find((x) => x.slug === slug)!;
  const seats = elections.map((e) => e.party.find(([k]) => k === p.k)?.[1] ?? 0), won = seats.reduce((a, b) => a + b, 0);
  const fin = Object.entries(money.finance).filter(([, v]) => v[p.k]).map(([y, v]) => ({ y, i: v[p.k][0], e: v[p.k][1] }));
  const bond = money.bondsParty.find((b) => b[0] === p.k || (p.k === "TRS" && b[0] === "BRS"));
  const now = people.flatMap((x) => x.e.filter((t) => t.y === 2024 && t.p === p.k).map((t) => ({ x, t }))).sort((a, b) => a.x.n.localeCompare(b.x.n));
  const cs = [2009, 2014, 2019, 2024].map((y) => { const t = people.flatMap((x) => x.e.filter((q) => q.y === y && q.p === p.k && !q.na && q.cases !== undefined)); return { y, n: t.length, c: t.filter((q) => q.cases! > 0).length }; }).filter((x) => x.n);
  const docs = manifestos.docs.filter((d) => d[0] === p.k), span = seats.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  const a = Math.max(0, (span[0] ?? 0) - 1), b = Math.min(elections.length, (span.at(-1) ?? 0) + 2);
  return (
    <>
      <Head t={p.n}><p className="lead"><Chip k={p.k} link={false} /> has won {plural(won, "Lok Sabha seat")} since 1951, not counting 1991, {seats.at(-1) ? `${seats.at(-1)} of them in 2024` : `the last in ${elections[span.at(-1) ?? 0].y}`}.</p></Head>
      {won > 0 && <section className="w" style={{ paddingBottom: 72 }}><h3>Lok Sabha seats won at each election</h3>
        {b - a > 3 ? <div style={{ marginTop: 16 }}><Lines dec={0} label={`Lok Sabha seats won by ${p.n}`} xs={elections.slice(a, b).map((e) => e.y)} series={[{ name: "Seats", c: colour(p.k), v: seats.slice(a, b), w: 3 }]} /></div>
          : <Bars lab={70} rows={span.map((i) => ({ t: elections[i].y, v: seats[i], d: seats[i], c: colour(p.k) }))} max={Math.max(10, ...seats)} />}
        <Src>Election Commission of India 1951 to 2004, ADR 2009 to 2024.</Src></section>}
      {(fin.length > 0 || bond) && <section className="sec"><h2>Money</h2>
        {bond && <p className="lead">Cashed {num(bond[1])} electoral bonds worth {cr(bond[2])} between April 2019 and January 2024.</p>}
        {fin.length > 1 && <><h3 style={{ marginTop: 36 }}>Declared income and spending, ₹ crore</h3><div style={{ marginTop: 16 }}><Lines dec={0} label={`Income and spending of ${p.n}`} xs={fin.map((f) => f.y.slice(2))} series={[{ name: "Income", c: colour(p.k), v: fin.map((f) => f.i) }, { name: "Spending", c: "#a0a0a0", v: fin.map((f) => f.e) }]} /></div></>}
        <Src>{fin.length ? "ADR analysis of audited accounts of national parties. " : ""}{bond ? "ADR table of bonds encashed, from Election Commission data." : ""}{fin.length && fin.at(-1)!.y !== "2024-25" ? " The series stops when the party is no longer in ADR's report on national parties." : ""}</Src></section>}
      {cs.length > 0 && <section className="sec"><h2>Winners who declared a case</h2><Bars lab={70} max={100} rows={cs.map((x) => ({ t: x.y, v: (x.c / x.n) * 100, d: `${x.c} of ${x.n}` }))} /><Src>ADR reports on Lok Sabha winners. For 2009 the affidavit file covers 520 of 543 winners. A declared case is not a conviction.</Src></section>}
      {docs.length > 0 && <section className="sec"><h2>Manifestos read</h2><p className="lead">{docs.map((d) => `${d[1]} (${num(d[2])} words)`).join(", ")}. <a href="/promises/">Compare what they talk about</a>.</p></section>}
      {now.length > 0 && <section className="sec"><h2>MPs elected in 2024</h2><div className="tw"><table><thead><tr><th>Name</th><th>Constituency</th><th className="n">Declared cases</th><th className="n">Declared assets</th></tr></thead><tbody>{now.map(({ x, t }) => { const c = conById.get(t.pc)!; return <tr key={x.id + t.pc}><td><a href={`/politicians/${x.id}/`}>{x.n}</a></td><td><a href={pcHref(c)}>{c.n}</a>, <span className="soft">{c.s}</span></td><td className="n">{t.cases ?? "Not available"}</td><td className="n">{inr(t.tot)}</td></tr>; })}</tbody></table></div><Src>ADR report on Lok Sabha 2024 winners.</Src></section>}
    </>
  );
}
