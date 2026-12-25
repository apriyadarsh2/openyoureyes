import { NEXT, mlaStates } from "@/lib/mla";
export default function NextStates() {
  return <ul className="nexts">{NEXT.map((n) => { const s = mlaStates.find((x) => x.slug === n.slug)!; return (
    <li key={n.slug}><a href={`/next/?state=${n.slug}#seat`}><h3>{s.st}</h3><span className="meter" aria-hidden><i style={{ width: `${(s.c / s.n) * 100}%` }} /><i className="s" style={{ width: `${(s.s / s.n) * 100}%` }} /></span>
      <p><b>{s.c}</b> of {s.n} MLAs accused, <em>{s.s} of something serious</em></p><p className="soft">{s.ann ? `${s.ann} candidates announced for ${n.seats} seats` : `No party list found yet for ${n.seats} seats`}</p><p className="soft">Assembly ends {n.ends}</p></a></li>); })}</ul>;
}
