/** Who holds a seat now, where the election result or ADR's report no longer tells the whole story. scripts/seats.mjs writes public/data/current.json before each build. */
export type Now = { k: "vacant" | "changed" | "nopaper" | "member"; n?: string; p?: string; was?: string; why?: string; on?: string; t?: string; by?: string; src?: [string, string]; house?: number; w?: Paper };
/** A sworn paper that we read ourselves, for an MLA who is not in ADR’s report. n: the name in data/mla-papers.json, which is also the key of any court result. c: pending cases, or null if the scan does not show the number. v: convictions. y: sworn in. */
export type Paper = { n: string; p: string; c: number | null; v: number; y: number; s?: string; u?: [string, string] };
export const PORTAL = "https://affidavit.eci.gov.in/";
export type Current = { asof: string; house: string; ac: Record<string, Now>; ls: Record<string, Now> };
const WHY: Record<string, string> = { died: "died", resigned: "resigned", disqualified: "was disqualified", "other seat": "gave it up to keep another seat" };
/** A day, or only the month where the reports differ on the day. */
export const when = (d?: string) => (!d ? "" : d.length > 7 ? `on ${new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}` : `in ${new Date(d + "-01T00:00:00Z").toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}`);
/** One sentence that every page uses. */
export function told(x: Now, house = "MLA"): string {
  if (x.k === "vacant") return x.why ? `The last ${house}, ${x.n}, ${WHY[x.why] ?? x.why} ${when(x.on)}.` : x.t ? (x.n && !x.t.startsWith("The last") ? `The last ${house}, ${x.n}, ${x.t.charAt(0).toLowerCase()}${x.t.slice(1)}.` : x.t) : `The last ${house} we have is ${x.n}. ${x.house ? "The state assembly’s own site lists this seat as empty." : "We have not found out why the seat is empty."}`;
  if (x.k === "changed") return x.t ?? `The state assembly’s own site names ${x.n} for this seat. ADR’s December 2026 report names ${x.was}.`;
  if (x.k === "member") return `Elected at a by-election${x.on ? ` ${when(x.on)}` : ""}${x.was ? `, after ${x.was} ${x.why === "other seat" ? "kept another seat" : WHY[x.why ?? ""] ?? "left"}` : ""}.`;
  if (x.w) return `${x.by ?? "Named by an official source"}. ADR’s report has no profile for this seat, so we read the sworn paper on the Election Commission’s portal. We do not show assets from it.`;
  return `${x.by ?? "Named by an official source"}. ADR’s report has no sworn paper for this seat, so we cannot show cases or assets.`;
}
export const day = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
