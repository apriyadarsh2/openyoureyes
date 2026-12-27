import { did, disputeOf, newsOf, noteOf, onDay } from "@/lib/news";
/** Court results reported since a person swore their affidavit, with the reports. Nothing at all if there are none. */
export default function Since({ k, small = false }: { k: string; small?: boolean }) {
  const L = newsOf(k), q = small ? disputeOf(k) : undefined;      // the report card shows a dispute at the top instead
  if (!L.length) return q ? <p className="since small disputed"><b>Under review since {onDay(q.on)}.</b> {q.t}</p> : null;
  return (
    <div className={`since${small ? " small" : ""}`}>{q && <p className="disputed"><b>Under review since {onDay(q.on)}.</b> {q.t}</p>}<b>Reported since then</b>
      <ul>{L.map((n) => <li key={n.e + n.d}>{did(n)}, {onDay(n.d)}. {noteOf(k, n) && <>{noteOf(k, n)} </>}{n.src.map(([h, u], i) => <span key={u}>{i > 0 && ", "}<a href={u}>{h}</a></span>)}</li>)}</ul>
      <p className="soft">The count is what was sworn, so it may still include {L.length > 1 ? "these cases" : "this case"}.</p></div>
  );
}
