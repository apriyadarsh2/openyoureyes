import type { Metadata } from "next";
import PcMap from "@/components/PcMap";
import Search from "@/components/Search";
import { Head } from "@/components/ui";
import { cons, pcHref, states } from "@/lib/data";
export const metadata: Metadata = { title: "Constituencies", description: "Find any of the 543 Lok Sabha constituencies and see who has won it, with what each winner declared." };
export default function Page() {
  return (
    <>
      <Head t="543 constituencies"><p className="lead">Choose a Lok Sabha seat below, <a href="/here/">find an assembly seat</a> or <a href="/places/">look up a village or ward</a>.</p><div style={{ maxWidth: 760, marginTop: 32 }}><Search limit={6} /></div></Head>
      <div className="w" style={{ maxWidth: 1080, paddingBottom: 72 }}><PcMap /></div>
      <section className="sec" id="list">
        <h2>By state</h2>
        <div className="grid2">{states.map((s) => <div key={s.slug}><h3><a href={`/states/${s.slug}/`}>{s.n}</a></h3><p className="small" style={{ marginTop: 10, lineHeight: 1.9 }}>{cons.filter((c) => c.s === s.n).sort((a, b) => a.n.localeCompare(b.n)).map((c, i, a) => <span key={c.id}><a href={pcHref(c)}>{c.n}</a>{i < a.length - 1 ? ", " : ""}</span>)}</p></div>)}</div>
      </section>
    </>
  );
}
