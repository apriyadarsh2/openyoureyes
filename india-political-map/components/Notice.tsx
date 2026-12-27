import { checkedOn } from "@/lib/checked";
import { NOTICE, disputeOf, onDay } from "@/lib/news";
/** Stands above every report card: what the figures are, and how fresh each part is. */
export default function Notice({ y, k }: { y: number; k: string }) {
  const c = checkedOn(k), d = disputeOf(k);
  return (
    <aside className="fresh" aria-label="About this record">
      {d && <p className="disputed"><b>Under review since {onDay(d.on)}.</b> {d.t}</p>}
      <p>{NOTICE(y)}</p>
      <dl>
        <div><dt>Affidavit</dt><dd>{y} election</dd></div>
        <div><dt>Court status last checked</dt><dd>{c?.news ? `${onDay(c.news)}, against news reports` : "No dated check on record"}</dd></div>
        <div><dt>Last reviewed by a person</dt><dd>{c?.person ? onDay(c.person) : "No dated review on record"}</dd></div>
      </dl>
    </aside>
  );
}
