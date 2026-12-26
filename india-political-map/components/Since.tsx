import { did, newsOf, onDay } from "@/lib/news";
/** Court results reported since a person swore their affidavit, with the reports. Nothing at all if there are none. */
export default function Since({ k, small = false }: { k: string; small?: boolean }) {
  const L = newsOf(k); if (!L.length) return null;
  return (
    <div className={`since${small ? " small" : ""}`}><b>Reported since then</b>
      <ul>{L.map((n) => <li key={n.e + n.d}>{did(n)}, {onDay(n.d)}. {n.src.map(([h, u], i) => <span key={u}>{i > 0 && ", "}<a href={u}>{h}</a></span>)}</li>)}</ul>
      <p className="soft">The count is what was sworn, so it may still include {L.length > 1 ? "these cases" : "this case"}.</p></div>
  );
}
