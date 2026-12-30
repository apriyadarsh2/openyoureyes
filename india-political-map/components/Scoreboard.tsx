import { Chip } from "@/components/ui";
import { LABEL, ORDER, type Count } from "@/lib/union";
/** One bar per government. The whole bar is every promise we could check. */
export default function Scoreboard({ rows, link = "" }: { rows: Count[]; link?: string }) {
  const pc = (x: number, n: number) => Math.round((x / n) * 100);
  return (<>
    <p className="key pkey">{ORDER.map((k) => <span key={k} className={`k-${k}`}>{LABEL[k]}</span>)}</p>
    <ol className="sb">{rows.map((r) => (
      <li key={r.y}>
        <div className="who"><b className="yr">{r.y}</b><span><Chip k={r.p} /><small>{r.gov}<br />{r.pm}, {r.span}</small></span></div>
        <div className="big"><b>{pc(r.c.kept + r.c.late, r.n)}%</b><span>fulfilled{r.running ? " so far" : ""}<small>{r.c.kept + r.c.late} of {r.n} promises{r.c.late ? `, ${r.c.late} of them late` : ""}</small></span></div>
        <div className="bar"><span className="st" role="img" aria-label={ORDER.filter((k) => r.c[k]).map((k) => `${LABEL[k]} ${r.c[k]}`).join(", ")}>{ORDER.filter((k) => r.c[k]).map((k) => <i key={k} className={`k-${k}`} style={{ flexGrow: r.c[k] }}>{r.c[k]}</i>)}</span>
          {link && <a href={`${link}#t${r.y}`}>See all {r.n + r.vague} promises</a>}</div>
      </li>))}</ol>
  </>);
}
