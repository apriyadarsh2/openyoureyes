import { parties } from "@/lib/data";
import { OFFENCE, accused, caseFiles, houses, type Roll } from "@/lib/record";
import type { House, PRow } from "@/components/PartyBars";
import type { CRow } from "@/components/Charges";
import { colour, hasPartyPage, party } from "@/lib/data";
import type { Mark } from "@/components/Tally";
import { courtOf, open } from "@/lib/court";
import { conById, people, short } from "@/lib/data";
export const compareProps = { offence: OFFENCE as Record<string, string>, parties: Object.fromEntries(parties.map((p) => [p.k, [p.k === "IND" ? "Independent" : p.n, p.c ?? "#8a8a8a"]])) as Record<string, [string, string]> };
const nm = (k: string) => (k === "IND" ? "Independents" : short(k)), href = (k: string) => (hasPartyPage(k) ? `/parties/${party(k).slug}/` : undefined);
const row = (r: Roll): PRow => ({ k: r[0], n: nm(r[0]), c: colour(r[0]), href: href(r[0]), a: r[1], d: r[2], s: r[3], v: r[4] });
const { mla, mlc } = houses;
export const partyHouses: House[] = [
  { id: "ls", t: "Lok Sabha MPs", who: "Elected in 2024", rows: accused.mps.map(row), total: [543, 251, 170], src: "ADR, winners of the 2024 Lok Sabha election" },
  { id: "rs", t: "Rajya Sabha MPs", who: "Sitting members, March 2026", rows: accused.rs.map(row), total: [229, 74, 36], src: "ADR, sitting Rajya Sabha MPs, March 2026, with one member corrected from the sworn affidavit" },
  { id: "mla", t: "MLAs", who: "Sitting MLAs, December 2026", rows: mla.party.map((p) => ({ k: p[0], n: nm(p[0]), c: colour(p[0]), href: href(p[0]), a: p[1], d: p[2], s: p[3] })), total: [mla.n, mla.c, mla.s], src: "ADR, sitting MLAs, December 2026", url: mla.url },
  { id: "mlc", t: "MLCs, Uttar Pradesh", who: "Members analysed, July 2022", rows: mlc.party.map((p) => ({ k: p[0], n: nm(p[0]), c: colour(p[0]), href: href(p[0]), a: p[1], d: null, s: p[2] })), total: [mlc.n, null, mlc.s], src: "ADR, Uttar Pradesh Legislative Council, July 2022. No other council report was found", url: mlc.url },
  { id: "cand", t: "2024 candidates", who: "Candidates in 2024", rows: accused.cand.filter((r) => r[0] !== "IND" && r[1] >= 4).map(row), total: [8337, 1643, 1191], src: "ADR, candidates in the 2024 Lok Sabha election. Independents are left out" },
];
const cr = (r: Roll): CRow => ({ k: r[0], n: nm(r[0]), href: href(r[0]), a: r[1], o: r[5] });
export const chargeSets = [
  { id: "mp", t: "MPs elected in 2024", who: "MPs", rows: accused.mps.map(cr), total: accused.mpsT[4] as unknown as Record<string, number>, n: 543 },
  { id: "cand", t: "All 2024 candidates", who: "candidates", rows: accused.cand.map(cr), total: accused.candT[4] as unknown as Record<string, number>, n: 8337 },
];
/** The last value marks a prison term. It is dropped where a court has set the conviction aside or paused it. */
export const topRows = accused.top.map((t) => { const k = courtOf(t[0])?.k; return [t[0], t[1], short(t[2]), ...t.slice(3, 8), open(t[0], t[8]), k === "cleared" || k === "stayed" ? 0 : t[9]]; }) as typeof accused.top;
export const chargeList = (["murder", "att", "women", "riot", "hate", "corr", "fraud", "kidnap"] as const).map((k) => [k, OFFENCE[k]] as [string, string]);
const conv = new Map(accused.top.filter((t) => t[7]).map((t) => [t[0], t[7]]));
/** All 543 seats won in 2024, worst first, for the wall. */
export const marks: Mark[] = people.flatMap((p) => p.e.filter((e) => e.y === 2024).map((e): Mark => [p.id, p.n, short(e.p), conById.get(e.pc)!.n, e.cases ?? 0, e.ser ?? 0, conv.has(p.id) ? (accused.prison[p.id] ? 2 : caseFiles[p.id]?.["2024"] ? 1 : 3) : 0])).sort((a, b) => +!!b[6] - +!!a[6] || +!!b[5] - +!!a[5] || b[4] - a[4]);
