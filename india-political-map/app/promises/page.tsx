import type { Metadata } from "next";
import Promises from "@/components/Promises";
import Scoreboard from "@/components/Scoreboard";
import Tracker from "@/components/Tracker";
import { Chip, Head, Src } from "@/components/ui";
import { promises } from "@/lib/record";
import { manifestos } from "@/lib/data";
import { num } from "@/lib/fmt";
import { LABEL, ORDER, SECTOR, counts, missing, others, terms } from "@/lib/union";
export const metadata: Metadata = { title: "Promise tracker", description: "How many of its manifesto promises each Union government fulfilled, counted one by one, with a source for each result." };
export default function Page() {
  const { terms: words, docs } = manifestos, rate = (d: (typeof docs)[number], i: number) => (d[3][i] / d[2]) * 1000;
  const mx = Math.max(...docs.flatMap((d) => words.map((_, i) => rate(d, i)))), state = promises.filter((p) => !p.gov.includes("Union"));
  const all = counts.reduce((a, c) => a + c.n + c.vague, 0);
  return (
    <>
      <Head t="Promise tracker"><p className="lead">What each Union government promised in its manifesto, and how much of it was done. We went through {all} promises one by one.</p></Head>
      <section className="w" style={{ paddingBottom: 72 }}><Scoreboard rows={counts} link="/promises/" />
        <p className="note"><b>How to read this.</b> The percentage is the promises fulfilled, on time or late, out of all the promises that can be checked. A small promise counts the same as a big one. “No proof found” means we could not find a public record either way, so the true share could be higher. Older records are harder to find, so 2004 may be undercounted most. The lists differ in kind, so small gaps between governments mean little.</p></section>

      <section className="sec" id="list"><h2>Every promise</h2>
        {counts.map((c) => <span key={c.y} id={`t${c.y}`} />)}
        <Tracker terms={terms.map((t) => ({ y: t.y, gov: t.gov, rows: t.rows }))} label={LABEL} sector={SECTOR} order={ORDER} />
      </section>

      <section className="sec split" id="rules"><h2>How we counted</h2><div className="prose">
        <p>A promise counts if it names something you can look up: a law, a body, a scheme, a number or a date.</p>
        <ul><li><b>Fulfilled.</b> Done by its date, or by the end of the term.</li><li><b>Fulfilled late.</b> Done after that.</li><li><b>Partly.</b> Some of what was promised was done. Where there is a number, at least half of it.</li><li><b>Not fulfilled.</b> Not done, or less than half of the number.</li><li><b>No proof found.</b> We found no public record that settles it.</li><li><b>Under way, or no sign yet.</b> Only for the government now in office, whose term runs to 2029.</li></ul>
        <ul>{counts.map((c) => <li key={c.y}><b>{c.y}.</b> {c.list}. <a href={c.url}>{c.src}</a>.{c.vague ? ` ${c.vague} were too vague to check and are left out of the percentage.` : ""}</li>)}</ul>
        <p>Claude, an AI model by Anthropic, listed the promises, suggested the labels and matched each source by computer. The publisher relied on that work and has not checked every label. Think a label is wrong? <a href="/corrections/">Tell us</a>.</p></div></section>

      <section className="sec split" id="others"><h2>What others counted</h2><div><p className="lead" style={{ marginTop: 0 }}>Others have scored the same manifestos with other lists and rules, so their numbers differ from ours.</p>
        <div className="tw"><table><thead><tr><th>Manifesto</th><th>Counted by</th><th>Result</th></tr></thead><tbody>{others.map((o) => <tr key={o.y + o.by}><td><b>{o.y}</b></td><td><a href={o.url}>{o.by}</a></td><td>{o.t}</td></tr>)}</tbody></table></div>
        <Src>As published by each group. For many BJP promises we used Audit India’s work to find the official document, and link to its check.</Src></div></section>

      <section className="sec split" id="missing"><h2>Governments we cannot score yet</h2><div><p className="lead" style={{ marginTop: 0 }}>To count promises fairly we need the whole manifesto. We could not find a full public copy for these {missing.length} elections, so we give no number. Have one? <a href="/contact/">Send it to us</a>.</p>
        <ul className="miss">{missing.map(([y, p, pm]) => <li key={y}><b>{y}</b> <Chip k={p} /><small>{pm}</small></li>)}</ul></div></section>

      <section className="sec" id="states"><h2>State governments</h2><p className="lead">Three promises checked so far. This is not a count of any state’s manifesto.</p><Promises full rows={state} /></section>

      <section className="sec" style={{ paddingBottom: 0 }}><h2>What manifestos talk about</h2><p className="lead">How often each manifesto uses words about jobs, prices, corruption and nine other subjects, for every 1,000 words. Darker means more.</p></section>
      <div className="w" style={{ paddingBottom: 80, paddingTop: 28 }}>
        <div className="tw" style={{ marginTop: 0 }}><table style={{ minWidth: 1040 }}>
          <thead><tr><th>Manifesto</th><th className="n">Words</th>{words.map(([t]) => <th key={t} style={{ textAlign: "center", paddingInline: 4 }}>{t}</th>)}</tr></thead>
          <tbody>{docs.map((d) => <tr key={d[0] + d[1]}><td style={{ whiteSpace: "nowrap" }}><Chip k={d[0]} /> {d[1]}</td><td className="n">{num(d[2])}</td>{words.map(([t], i) => { const r = rate(d, i), a = Math.min(1, r / mx), v = Math.round(255 - a * 235); return <td key={t} title={`${t}: used ${d[3][i]} times`} style={{ textAlign: "center", padding: "10px 4px", border: "1px solid #fff", background: `rgb(${v},${v},${v})`, color: v < 118 ? "#fff" : "#000" }}>{r.toFixed(1)}</td>; })}</tr>)}</tbody>
        </table></div>
        <Src>English manifestos in the source folder. Counting words shows attention, not whether a promise is good or was kept. Scanned files with no readable text, including BJP 2009, are not counted.</Src>
        <h2 style={{ marginTop: 72 }}>Words counted</h2>
        <ul className="cols">{words.map(([t, w]) => <li key={t}><b>{t}</b><br /><span className="small soft">{w}</span></li>)}</ul>
      </div>
    </>
  );
}
