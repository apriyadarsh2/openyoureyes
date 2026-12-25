import accusedJson from "@/data/accused.json";
import housesJson from "@/data/houses.json";
import promisesJson from "@/data/promises.json";
import convictedJson from "@/data/convicted.json";
import casesJson from "@/data/mpcases.json";
import growthJson from "@/data/growth.json";
/** [party, analysed, declared cases, serious cases, convicted, people charged per offence] */
export type Roll = [string, number, number, number, number, Record<string, number>];
export type Top = [string, string, string, string, string, number, number, number, string[], number];
export type SeatRow = [number, string, string, number, number, number, number, number];
export const accused = accusedJson as unknown as { offences: [string, string, string[]][]; mps: Roll[]; mpsT: number[]; cand: Roll[]; candT: number[]; rs: Roll[]; rsT: number[]; seats: SeatRow[]; red: number; prison: Record<string, string>; top: Top[] };
export const houses = housesJson as unknown as {
  mla: { d: string; n: number; c: number; s: number; murder: number; att: number; women: number; rape: number; url: string; party: [string, number, number, number][]; state: [string, number, number, number, number][] };
  mlc: { d: string; where: string; n: number; seats: number; s: number; murder: number; att: number; url: string; party: [string, number, number][] };
};
export type Promise_ = { p: string; gov: string; y: string; t: string; src: string; due: string; st: "kept" | "late" | "part" | "waiting" | "unproven" | "broken"; what: string; os: string; url: string; os2?: string; url2?: string; surl?: string };
export const promises = promisesJson as Promise_[];
export const STATUS: Record<Promise_["st"], string> = { kept: "Kept", late: "Kept late", part: "Partly kept", waiting: "Still waiting", unproven: "No proof", broken: "Broken" };
export type Conv = { n: string; p: string; h: string; seat: string; y: number; sen: string; off: string; k: "stands" | "cleared" | "stayed" | "unknown"; out: string; url: string };
export const convicted = convictedJson as Conv[];
/** pend: [sections, other law, court, charges framed]; conv: [sections, other law, court, punishment, date, appeal filed] */
export type CaseFile = { off: string[]; pg: number; pend: [string, string, string, number][]; conv: [string, string, string, string, string, number, string][] };
export const caseFiles = casesJson as unknown as Record<string, Record<string, CaseFile>>;
export const growth = growthJson as unknown as [string, string, string, number, number][];
export const OFFENCE = Object.fromEntries(accused.offences.map(([k, n]) => [k, n]));
/** ADR's printed totals, Lok Sabha winners. */
export const WINNERS = [[2009, 543, 162, 76], [2014, 542, 185, 112], [2019, 539, 233, 159], [2024, 543, 251, 170]] as const;
export const CAND24 = { n: 8337, stood: 8360, c: 1643, s: 1191, v: 98 };
