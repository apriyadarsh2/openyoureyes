import { STATUS, type Promise_ } from "@/lib/record";
import { Chip } from "@/components/ui";
export default function Promises({ rows, full = false }: { rows: Promise_[]; full?: boolean }) {
  return <ul className="prom">{rows.map((r) => (
    <li key={r.p + r.t + r.y} className={r.st}>
      <div className="said"><Chip k={r.p} /> <span className="soft">{r.gov}, {r.y}</span><p className="big">{r.t}</p>{full && <p className="src">{r.surl ? <a href={r.surl}>{r.src}</a> : r.src}. {r.due !== "No date given" ? `Due: ${r.due}.` : "No date was given."}</p>}</div>
      <div className="did"><b className="stamp">{STATUS[r.st]}</b><p>{r.what}</p>{full && <p className="src"><a href={r.url}>{r.os}</a>{r.url2 && <>. <a href={r.url2}>{r.os2}</a></>}</p>}</div>
    </li>))}</ul>;
}
