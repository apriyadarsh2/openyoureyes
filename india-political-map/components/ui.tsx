import type { ReactNode } from "react";
import { colour, hasPartyPage, party, short } from "@/lib/data";

export function Chip({ k, link = true, long = false, after = false }: { k: string; link?: boolean; long?: boolean; after?: boolean }) {
  const p = party(k), t = long ? p.n : short(p.k);
  return <span className="chip" style={{ "--c": colour(k), whiteSpace: long ? "normal" : undefined, marginLeft: after ? 8 : undefined } as React.CSSProperties} title={p.n}>{link && hasPartyPage(k) ? <a href={`/parties/${p.slug}/`}>{t}</a> : t}</span>;
}

/** Horizontal bars with the value printed at the end of each one. */
export function Bars({ rows, lab, max }: { rows: { t: ReactNode; v: number; d: ReactNode; c?: string }[]; lab?: number; max?: number }) {
  const m = max ?? Math.max(...rows.map((r) => r.v));
  return (
    <ul className="bars" style={{ "--lab": lab ? `${lab}px` : undefined } as React.CSSProperties}>
      {rows.map((r, i) => <li key={i}><span>{r.t}</span><span className="t"><span className="f" style={{ width: `calc((100% - 150px) * ${r.v / m})`, "--b": r.c } as React.CSSProperties} />{r.d}</span></li>)}
    </ul>
  );
}

/** One strip per election, split by party. */
export function Stack({ parts }: { parts: [string, number][] }) {
  return <div className="stack" aria-hidden>{parts.map(([p, n]) => <i key={p} title={`${party(p).n}: ${n}`} style={{ flex: `${n} 0 0`, background: colour(p) }} />)}</div>;
}

export const Src = ({ children }: { children: ReactNode }) => <p className="src">Source: {children}</p>;

export function Head({ t, hi, children }: { t: ReactNode; hi?: string; children?: ReactNode }) {
  return <header className="head"><h1>{t}</h1>{hi && <span className="hi" lang="hi">{hi}</span>}{children}</header>;
}

