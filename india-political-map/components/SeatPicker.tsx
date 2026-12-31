"use client";
import { revised } from "@/lib/pc";
import { useEffect, useMemo, useState } from "react";
import { norm, query, score } from "@/lib/find";
export type Seat = [number, string, string, string, string];
let cache: Promise<Seat[]> | null = null;
export const loadSeats = () => (cache ??= fetch("/data/seatlist.json").then((r) => { if (!r.ok) throw new Error("seatlist"); return r.json(); }).then((rows: Seat[]) => rows.map((s): Seat => {
  const v = revised[s[0]];
  return v ? [s[0], v.name, s[2], v.reserved, s[4]] : s;
}).sort((a, b) => a[1].localeCompare(b[1]))).catch((e) => { cache = null; throw e; }));      // a failed load is forgotten, so the next try starts again
/** Find your seat by typing it, or by choosing the state first. */
export default function SeatPicker({ go, label = "Where do you vote?" }: { go?: (id: number) => void; label?: string }) {
  const [seats, setSeats] = useState<Seat[]>([]), [q, setQ] = useState(""), [st, setSt] = useState(""), [on, setOn] = useState(-1), [err, setErr] = useState(false);
  const load = () => { loadSeats().then((s) => { setSeats(s); setErr(false); }).catch(() => setErr(true)); };
  useEffect(load, []);
  const to = (id: number) => { setQ(""); if (go) go(id); else location.href = `/compare/?seat=${id}`; };
  const states = useMemo(() => [...new Set(seats.map((s) => s[2]))], [seats]);
  const res = useMemo(() => { const k = query(q), st = k.words.join(" "); return k.empty ? [] : seats.map((s) => ({ s, n: score(k, norm(s[1] + " " + (revised[s[0]]?.previous ?? ""))) ?? (score(k, norm(s[2])) === null ? null : 0) })).filter((x) => x.n !== null).sort((a, b) => +!norm(a.s[1]).startsWith(st) - +!norm(b.s[1]).startsWith(st) || b.n! - a.n!).slice(0, 7).map((x) => x.s); }, [q, seats]);
  return (
    <div className="pick">
      <label htmlFor="seat-q">{label}</label>
      <div className="pick-in">
        <input id="seat-q" role="combobox" aria-expanded={res.length > 0} aria-controls="seat-l" autoComplete="off" placeholder="Type your constituency" value={q} onChange={(e) => { setQ(e.target.value); setOn(-1); }}
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setOn((o) => Math.min(res.length - 1, o + 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setOn((o) => Math.max(0, o - 1)); } if (e.key === "Enter" && res.length) to(res[Math.max(0, on)][0]); if (e.key === "Escape") setQ(""); }} />
        {res.length > 0 && <ul id="seat-l" role="listbox">{res.map((s, i) => <li key={s[0]} role="option" aria-selected={i === on}><button onClick={() => to(s[0])}>{s[1]}<span>{s[2]}</span></button></li>)}</ul>}
        {q.length > 2 && seats.length > 0 && !res.length && <p className="none">No constituency matches “{q}”. Choose your state instead.</p>}
      </div>
      {err && <p className="note" role="alert">The list of seats did not load. Check your connection. <button type="button" className="link" style={{ marginTop: 0 }} onClick={() => { setErr(false); load(); }}>Try again</button></p>}
      <div className="pick-or">
        <select aria-label="State" value={st} onChange={(e) => setSt(e.target.value)}><option value="">or choose a state</option>{states.map((s) => <option key={s}>{s}</option>)}</select>
        {st && <select aria-label="Constituency" value="" onChange={(e) => to(+e.target.value)}><option value="">then a constituency</option>{seats.filter((s) => s[2] === st).map((s) => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select>}
      </div>
    </div>
  );
}
