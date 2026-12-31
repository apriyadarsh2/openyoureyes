import { parties } from "@/lib/data";
import { OFFENCE, accused, caseFiles } from "@/lib/record";
import type { Mark } from "@/components/Tally";
import { courtOf, open } from "@/lib/court";
import { conById, people, short } from "@/lib/data";
export const compareProps = { offence: OFFENCE as Record<string, string>, parties: Object.fromEntries(parties.map((p) => [p.k, [p.k === "IND" ? "Independent" : p.n, p.c ?? "#8a8a8a"]])) as Record<string, [string, string]> };
/** How many of the MPs elected in 2024 declared at least one case of each kind. No figure here is split by party. */
export const chargeTotals = accused.mpsT[4] as unknown as Record<string, number>;
/** The last value marks a prison term. It is dropped where a court has set the conviction aside or paused it. */
export const topRows = accused.top.map((t) => { const k = courtOf(t[0])?.k; return [t[0], t[1], short(t[2]), ...t.slice(3, 8), open(t[0], t[8]), k === "cleared" || k === "stayed" ? 0 : t[9]]; }) as typeof accused.top;
export const chargeList = (["murder", "att", "women", "riot", "hate", "corr", "fraud", "kidnap"] as const).map((k) => [k, OFFENCE[k]] as [string, string]);
const conv = new Map(accused.top.filter((t) => t[7]).map((t) => [t[0], t[7]]));
/** All 543 seats won in 2024, worst first, for the wall. */
export const marks: Mark[] = people.flatMap((p) => p.e.filter((e) => e.y === 2024).map((e): Mark => [p.id, p.n, short(e.p), conById.get(e.pc)!.n, e.cases ?? 0, e.ser ?? 0, conv.has(p.id) ? (accused.prison[p.id] ? 2 : caseFiles[p.id]?.["2024"] ? 1 : 3) : 0])).sort((a, b) => +!!b[6] - +!!a[6] || +!!b[5] - +!!a[5] || b[4] - a[4]);
