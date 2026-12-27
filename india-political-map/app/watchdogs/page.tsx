import type { Metadata } from "next";
import Lines from "@/components/Lines";
import { Bars, Head, Src } from "@/components/ui";
import { cag, india, states } from "@/lib/data";
import { num } from "@/lib/fmt";
export const metadata: Metadata = { title: "Watchdogs: RTI, Lokayukta and CAG", description: "How often RTI requests are turned down, how many complaints wait at an ombudsman, and the CAG audit reports on file for each state." };
export default function Page() {
  const r = india.rti, xs = r.map((x) => `${String(x[0]).slice(2)}-${String(x[0] + 1).slice(2)}`), by = Object.entries(cag.by).sort((a, b) => b[1][0] - a[1][0]);
  return (
    <>
      <Head t="Watchdogs"><p className="lead">Three ways to hold a government to account: ask it a question, complain to an ombudsman, or read its auditor.</p></Head>
      <section className="sec split" style={{ borderTop: "1px solid var(--ink)" }}>
        <div><h2>Right to information</h2><p className="lead">Central offices turned down {num(r.at(-1)![2])} of {num(r.at(-1)![1])} requests in 2023-24, or {((r.at(-1)![2] / r.at(-1)![1]) * 100).toFixed(1)}%. In 2006-07 it was {((r[0][2] / r[0][1]) * 100).toFixed(1)}%.</p></div>
        <div><h3>Requests received, lakh</h3><Lines h={280} dec={2} label="RTI requests received" xs={xs} series={[{ name: "Received", c: "#f2f2f2", v: r.map((x) => x[1] / 1e5) }]} />
          <h3 style={{ marginTop: 40 }}>Share turned down</h3><Lines h={240} unit="%" label="Share of RTI requests rejected" xs={xs} series={[{ name: "Rejected", c: "#f2f2f2", v: r.map((x) => (x[2] / x[1]) * 100) }]} />
          <Src>Central Information Commission, Annual Report 2023-24, Table 2.3.</Src></div>
      </section>
      <section className="sec split">
        <div><h2>Lokayukta, Andhra Pradesh</h2><p className="lead">The ombudsman began 2024 with {num(india.lok[1][1])} complaints waiting and ended it with {num(india.lok[1][4])}.</p></div>
        <div className="tw" style={{ marginTop: 0 }}><table><thead><tr><th>Year</th><th className="n">Waiting at start</th><th className="n">Received</th><th className="n">Closed</th><th className="n">Waiting at end</th></tr></thead><tbody>{india.lok.map((l) => <tr key={l[0]}>{l.map((v, i) => <td key={i} className={i ? "n" : ""}>{i ? num(v) : v}</td>)}</tr>)}</tbody></table><Src>Andhra Pradesh Lokayukta annual reports. No other state&rsquo;s reports are in the source folder.</Src></div>
      </section>
      <section className="sec split">
        <div><h2>The auditor&rsquo;s shelf</h2><p className="lead">The collection behind this site holds {num(cag.total)} report files from the Comptroller and Auditor General. {num(cag.unlabelled)} of them do not name a state in the file name.</p><p style={{ marginTop: 16 }}>This is a count of files, not of findings. A tall bar does not mean a badly run state.</p></div>
        <div><Bars lab={190} rows={by.map(([n, v]) => { const s = states.find((x) => x.n === n); return { t: s ? <a href={`/states/${s.slug}/`}>{n}</a> : `${n} government`, v: v[0], d: `${v[0]}, ${v[1]} to ${v[2]}` }; })} /><Src>File names in the CAG folder of the OpenYourEyes collection.</Src></div>
      </section>
    </>
  );
}
