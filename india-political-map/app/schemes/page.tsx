import type { Metadata } from "next";
import { Bars, Head, Src } from "@/components/ui";
import { people, states } from "@/lib/data";
import { cr, num, num1 } from "@/lib/fmt";
export const metadata: Metadata = { title: "Schemes: rural housing and MPLADS", description: "Rural houses finished against the target under PMAY-G, and the MPLADS limits for members of the 18th Lok Sabha." };
export default function Page() {
  const h = states.filter((s) => s.pmay && s.pmay[0] > 0).map((s) => ({ s, t: s.pmay![0], d: s.pmay![11] })), T = h.reduce((a, b) => a + b.t, 0), D = h.reduce((a, b) => a + b.d, 0);
  const m = people.flatMap((p) => p.e.filter((t) => t.mpl !== undefined).map((t) => ({ p, v: t.mpl! / 1e7 }))).sort((a, b) => b.v - a.v);
  return (
    <>
      <Head t="Schemes"><p className="lead">Two national programmes with state or MP level figures in the public record.</p></Head>
      <section className="sec split" style={{ borderTop: "1px solid var(--ink)" }}>
        <div><h2>Rural housing, PMAY-G</h2><p className="lead">{num1(D / 1e7)} crore houses finished against a target of {num1(T / 1e7)} crore. That is {Math.round((D / T) * 100)}% done.</p></div>
        <div><h3>Houses completed as a share of the target</h3><Bars lab={190} max={100} rows={h.sort((a, b) => b.d / b.t - a.d / a.t).map((x) => ({ t: <a href={`/states/${x.s.slug}/`}>{x.s.n}</a>, v: Math.min(100, (x.d / x.t) * 100), d: `${Math.round((x.d / x.t) * 100)}% of ${num(x.t)}` }))} /><Src>Ministry of Rural Development, PMAY-G progress report, all India.</Src></div>
      </section>
      <section className="sec split">
        <div><h2>MPLADS</h2><p className="lead">Each MP can recommend local works up to a limit. For the 18th Lok Sabha the limits add up to ₹8,248.40 crore across 543 seats.</p><p style={{ marginTop: 16 }}>The basic limit is {cr(14.7)}. Some MPs have more, which the list does not explain.</p></div>
        <div><h3>Highest limits</h3><Bars lab={230} rows={m.slice(0, 15).map((x) => ({ t: <a href={`/politicians/${x.p.id}/`}>{x.p.n}</a>, v: x.v, d: cr(x.v) }))} /><Src>MPLADS allocated limit list, 18th Lok Sabha. {num(m.length)} of 543 rows were matched to an MP on this site.</Src></div>
      </section>
    </>
  );
}
