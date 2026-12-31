import { revised } from "@/lib/pc";
import electionsJson from "@/data/elections.json";
import peopleJson from "@/data/people.json";
import partiesJson from "@/data/parties.json";
import statesJson from "@/data/states.json";
import indiaJson from "@/data/india.json";
import consJson from "@/data/constituencies.json";
import moneyJson from "@/data/money.json";
import rsJson from "@/data/rajyasabha.json";
import manifestoJson from "@/data/manifestos.json";
import cagJson from "@/data/cag.json";

export type Perf = { held: number; att: number; q: number; pos: string; pg: number };
export type Term = {
  y: number; p: string; pc: number; age?: number; edu?: string; sex?: string; cases?: number; ser?: number;
  tot?: number; mov?: number; imm?: number; li?: number; src: string; pg?: number; cpg?: number; perf?: Perf; mpl?: number; na?: number;
  /** alt: figures from a second source where ADR could not analyse the paper. mix: ADR gave the figures of someone with the same name. */
  alt?: { cases: number; tot: number; li?: number }; mix?: number;
};
export type Person = { id: string; n: string; e: Term[] };
export type Party = { k: string; n: string; c: string | null; slug: string };
export type Close = [number, string, string, string, string, string?, string?];
export type Election = { y: number; ls: number; seats: number; turnout: number; party: [string, number][]; electors: number | null; closest: Close[]; widest: Close[] };
export type Hist = [number, string, string, number, number | null, string | null, string | null, number | null];
export type Con = { id: number; n: string; hi: string; s: string; r: string; no: number; slug: string; hist: Hist[]; mp: [number, string][] };
export type State = {
  n: string; slug: string; pcs: number; debt: (number | null)[] | null; debtp: (number | null)[] | null; edu: (number | null)[] | null; hlth: (number | null)[] | null;
  pc: (number | null)[] | null; pck: (number | null)[] | null; gsdp: (number | null)[] | null; crime: Record<string, number[]> | null; pmay: number[] | null;
  ls: Record<string, [string, number][]>; mp: { n: number; cases: number; ser: number; avg: number | null };
};
export type RSMember = { n: string; s: string; term: string; p: string; age: number | null; tot: number | null; pg: number; cases: number; ser: number };

export const elections = electionsJson as unknown as Election[];
export const people = peopleJson as unknown as Person[];
export const parties = partiesJson as unknown as Party[];
export const states = statesJson as unknown as State[];
export const cons = (consJson as unknown as Con[]).map((c) => {
  const r = revised[c.id];
  return r ? { ...c, n: r.name, no: r.no, r: r.reserved, hi: r.name === c.n ? c.hi : "" } : c;
});
export const rs = rsJson as unknown as RSMember[];
export const india = indiaJson as unknown as {
  debt: number[]; debtp: number[]; edu: number[]; hlth: number[]; crime: Record<string, number[]>; rti: [number, number, number][]; lok: [number, number, number, number, number][];
};
export const money = moneyJson as unknown as {
  finance: Record<string, Record<string, [number, number]>>; bondsParty: [string, number, number][]; bondsDonor: [string, number, number][]; bondsTotal: [number, number]; purchTotal: [number, number];
};
export const manifestos = manifestoJson as unknown as { terms: [string, string][]; docs: [string, number, number, number[]][] };
export const cag = cagJson as unknown as { total: number; unlabelled: number; by: Record<string, [number, number, number]> };

const pmap = new Map(parties.map((p) => [p.k, p]));
export const party = (k: string): Party => pmap.get(k) ?? { k, n: k, c: null, slug: k.toLowerCase().replace(/[^a-z0-9]+/g, "-") };
export const colour = (k: string) => party(k).c ?? "#8a8a8a";
export const hasPartyPage = (k: string) => pmap.has(k) && k !== "IND" && k !== "OTH";
export const conById = new Map(cons.map((c) => [c.id, c]));
export const personById = new Map(people.map((p) => [p.id, p]));
export const stateByName = new Map(states.map((s) => [s.n, s]));
export const pcHref = (c: Con) => `/constituencies/${stateByName.get(c.s)?.slug}/${c.slug}/`;

/** Totals printed in ADR's own winner reports. Our extraction matches 2014, 2019 and 2024 exactly. */
export const caseTotals: [number, number, number, number][] = [[2009, 543, 162, 76], [2014, 542, 185, 112], [2019, 539, 233, 159], [2024, 543, 251, 170]];
export const assetTotals: [number, number, number][] = [[2014, 14.7, 443], [2019, 20.94, 475], [2024, 46.34, 504]];

export const SRC: Record<string, string> = {
  adr2009: "ADR, asset details of Lok Sabha MPs 2009",
  aff: "Lok Sabha candidate affidavit dataset 2004 to 2019",
  adr2014: "ADR, analysis of winners, Lok Sabha 2014",
  adr2019: "ADR, analysis of winners, Lok Sabha 2019",
  adr2024: "ADR, analysis of winning candidates, Lok Sabha 2024",
};

/** The report itself, where ADR still has it online. */
export const SRC_URL: Record<string, string> = {
  adr2014: "https://www.adrindia.org/research-and-report/election-watch/lok-sabha/2014/lok-sabha-2014-winners-analysis-criminal-and-finan",
  adr2019: "https://adrindia.org/sites/default/files/Analysis_Report_of_Criminal_and_Financial_Background_Details_of_Winners_in_Lok_Sabha_2019_Elections.pdf",
  adr2024: "https://adrindia.org/sites/default/files/Lok_Sabha_Elections_2024_Criminal_and_Financial_background_details_of_Winning_Candidates_Finalver_English%20(1).pdf",
};

/** The name voters use, where it differs from the Election Commission code. */
const COMMON: Record<string, string> = { INC: "Congress", AITC: "TMC", IND: "Independent", OTH: "Not recorded", "SHS(UBT)": "Shiv Sena (UBT)", SHS: "Shiv Sena", JKNC: "National Conference", SOC: "Socialist Party", JP: "Janata Party", JD: "Janata Dal", BJS: "Jana Sangh", "CPI(ML)(L)": "CPI(ML)", SWA: "Swatantra Party" };
export const short = (k: string) => COMMON[k] ?? k;
