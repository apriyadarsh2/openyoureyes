"use client";
import { useState } from "react";
export type SRow = { n: string; slug: string; pcs: number; pc: number | null; debtp: number | null; edu: number | null; hlth: number | null; cases: number | null };
const COL: [keyof SRow, string, (v: number) => string][] = [
  ["pcs", "Lok Sabha seats", (v) => String(v)], ["pc", "Income per person, 2024-25", (v) => `₹${v.toLocaleString("en-IN")}`], ["debtp", "Debt, % of state GDP, 2026", (v) => `${v.toFixed(1)}%`],
  ["edu", "Education, % of spending", (v) => `${v.toFixed(1)}%`], ["hlth", "Health, % of spending", (v) => `${v.toFixed(1)}%`], ["cases", "MPs with a declared case, 2024", (v) => `${Math.round(v)}%`],
];
export default function StateTable({ rows }: { rows: SRow[] }) {
  const [s, set] = useState<[keyof SRow, boolean]>(["n", false]);
  const r = [...rows].sort((a, b) => { const x = a[s[0]], y = b[s[0]]; if (x === null) return 1; if (y === null) return -1; return (typeof x === "string" ? x.localeCompare(y as string) : (x as number) - (y as number)) * (s[1] ? -1 : 1); });
  const go = (k: keyof SRow) => set(([p, d]) => (p === k ? [k, !d] : [k, k !== "n"]));
  const ar = (k: keyof SRow) => (s[0] === k ? (s[1] ? "descending" : "ascending") : undefined);
  return <div className="tw"><table><thead><tr><th aria-sort={ar("n")}><button onClick={() => go("n")}>State or UT</button></th>{COL.map(([k, t]) => <th key={k} className="n" style={{ whiteSpace: "normal", maxWidth: 150 }} aria-sort={ar(k)}><button onClick={() => go(k)}>{t}</button></th>)}</tr></thead>
    <tbody>{r.map((x) => <tr key={x.slug}><td><a href={`/states/${x.slug}/`}>{x.n}</a></td>{COL.map(([k, , f]) => <td key={k} className="n">{x[k] === null ? <span className="soft">No data</span> : f(x[k] as number)}</td>)}</tr>)}</tbody></table></div>;
}
