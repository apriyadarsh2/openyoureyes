import statesJson from "@/data/mlastates.json";
/** One row per state assembly. c and s are MLAs with declared and serious cases, ann is candidates announced for 2027. */
export type MlaState = { st: string; slug: string; y: number; n: number; c: number; s: number; vac: number; ann: number; next: boolean };
export const mlaStates = statesJson as MlaState[];
/** Day each outgoing assembly's term ends, and seats in the house. Source: Election Commission term table as reported in December 2026. */
export const NEXT: { slug: string; seats: number; ends: string }[] = [
  { slug: "punjab", seats: 117, ends: "16 March 2027" }, { slug: "uttar-pradesh", seats: 403, ends: "22 May 2027" }, { slug: "uttarakhand", seats: 70, ends: "28 March 2027" }, { slug: "goa", seats: 40, ends: "14 March 2027" }, { slug: "manipur", seats: 60, ends: "13 March 2027" },
];
