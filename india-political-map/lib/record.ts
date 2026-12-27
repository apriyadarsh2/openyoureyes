import accusedJson from "@/data/accused.json";
import housesJson from "@/data/houses.json";
import promisesJson from "@/data/promises.json";
import casesJson from "@/data/mpcases.json";
import readJson from "@/data/affidavit-read.json";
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
export type Promise_ = { p: string; gov: string; y: string; t: string; src: string; due: string; st: "kept" | "late" | "part" | "waiting" | "missed" | "unfulfilled" | "unproven" | "withdrawn"; what: string; os: string; url: string; os2?: string; url2?: string; surl?: string };
/** The data file says "broken". The site says which of two things happened: a stated deadline passed, or the term ended without it. */
export const promises = (promisesJson as (Omit<Promise_, "st"> & { st: string })[]).map((p) => ({ ...p, st: p.st === "broken" ? (/^\d{4}$/.test(p.due) ? "missed" : "unfulfilled") : p.st }) as Promise_);
export const STATUS: Record<Promise_["st"], string> = { kept: "Fulfilled", late: "Fulfilled late", part: "Partially fulfilled", waiting: "In progress", missed: "Deadline missed", unfulfilled: "Unfulfilled", unproven: "Insufficient evidence", withdrawn: "Withdrawn" };
/** pend: [sections, other law, court, charges framed]; conv: [sections, other law, court, punishment, date, appeal filed] */
export type CaseFile = { off: string[]; pg: number; pend: [string, string, string, number][]; conv: [string, string, string, string, string, number, string][] };
export const caseFiles = casesJson as unknown as Record<string, Record<string, CaseFile>>;
/** MPs whose list was completed from the affidavit itself, and anything a reader should know about it. */
export const readOf = (id: string) => (readJson.p as Record<string, { added: number; note?: string }>)[id];
export const READ_AT = readJson.url;
/** How many convictions ADR counts for an MP elected in 2024. It can be above zero for someone whose list of cases we do not hold. */
export const declaredConv = (id: string) => accused.top.find((t) => t[0] === id)?.[7] ?? 0;
export const growth = growthJson as unknown as [string, string, string, number, number][];
export const OFFENCE = Object.fromEntries(accused.offences.map(([k, n]) => [k, n]));
/** ADR's printed totals, Lok Sabha winners. */
export const WINNERS = [[2009, 543, 162, 76], [2014, 542, 185, 112], [2019, 539, 233, 159], [2024, 543, 251, 170]] as const;
/** ADR counts seats. One person won two seats in 2024, so there is one person fewer than there are seats. */
export const PEOPLE24 = { seats: 543, people: 542, c: 250, s: 169 };
export const CAND24 = { n: 8337, stood: 8360, c: 1643, s: 1191, v: 98 };
