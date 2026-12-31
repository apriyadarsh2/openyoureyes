import unionJson from "@/data/union.json";
import recordJson from "@/data/record.json";
export type St = "kept" | "late" | "part" | "not" | "noproof" | "vague" | "run" | "nosign";
export type Pledge = { n: number; s: string; t: string; due: string; st: St; what: string; os?: string; url?: string; ai?: string; /** which Lok Sabha, session and question, so a reader can find it on Parliament’s own site */ at?: string };
export type Term = { y: string; p: string; gov: string; pm: string; span: string; list: string; src: string; url: string; running?: boolean; rows: Pledge[] };
const U = unionJson as unknown as Record<string, Pledge[]>;
/** Every government whose full manifesto we could read. `list` says how its promises were listed. */
export const terms: Term[] = [
  { y: "2024", p: "BJP", gov: "BJP-led government", pm: "Narendra Modi", span: "2024 to now", running: true, list: "Our list of the specific promises in the manifesto", src: "BJP manifesto 2024", url: "https://www.isignal.in/h-library/bjp-2024.pdf", rows: U["2024"] },
  { y: "2019", p: "BJP", gov: "BJP-led government", pm: "Narendra Modi", span: "2019 to 2024", list: "The party’s own numbered list of 75 goals for 2022, scored in full", src: "BJP manifesto 2019", url: "https://archive.org/details/5798075-Bjp-Election-2019-Manifesto-English", rows: U["2019"] },
  { y: "2014", p: "BJP", gov: "BJP-led government", pm: "Narendra Modi", span: "2014 to 2019", list: "Our list of the specific promises in the manifesto", src: "BJP manifesto 2014", url: "https://archive.org/details/bjpelectionmanifesto2014bjp_620_m", rows: U["2014"] },
  { y: "2004", p: "INC", gov: "Congress-led government", pm: "Manmohan Singh", span: "2004 to 2009", list: "Our list of the specific promises in the manifesto", src: "Congress manifesto 2004", url: "https://archive.org/details/CongressManifesto2004", rows: U["2004"] },
];
/** Governments we cannot score yet: no full copy of the manifesto was found in a public archive we can open. */
export const missing: [string, string, string][] = [
  ["2009", "INC", "Manmohan Singh"], ["1999", "BJP", "Atal Bihari Vajpayee"], ["1998", "BJP", "Atal Bihari Vajpayee"], ["1996", "JD", "H. D. Deve Gowda, then I. K. Gujral"], ["1991", "INC", "P. V. Narasimha Rao"], ["1989", "JD", "V. P. Singh"], ["1984", "INC", "Rajiv Gandhi"], ["1980", "INC", "Indira Gandhi"], ["1977", "JP", "Morarji Desai"], ["1971", "INC", "Indira Gandhi"], ["1967", "INC", "Indira Gandhi"], ["1962", "INC", "Jawaharlal Nehru"], ["1957", "INC", "Jawaharlal Nehru"], ["1951", "INC", "Jawaharlal Nehru"],
];
export const LABEL: Record<St, string> = { kept: "Fulfilled", late: "Fulfilled late", part: "Partly", not: "Not fulfilled", noproof: "No proof found", vague: "Too vague", run: "Under way", nosign: "No sign yet" };
export const SECTOR: Record<string, string> = { economy: "Economy and jobs", farm: "Farming", home: "Housing, water and power", health: "Health", school: "Education and science", roads: "Roads, rail and internet", women: "Women", justice: "Rights and fairness", gov: "Government and courts", safe: "Defence and security", env: "Environment", culture: "Culture" };
export const ORDER: St[] = ["kept", "late", "part", "run", "not", "nosign", "noproof"];
export type Count = { y: string; p: string; gov: string; pm: string; span: string; running: boolean; list: string; src: string; url: string; n: number; vague: number; c: Record<St, number> };
/** Promises too vague to check are left out of the total. */
export const counts: Count[] = terms.map((t) => { const c = Object.fromEntries([...ORDER, "vague"].map((k) => [k, t.rows.filter((r) => r.st === k).length])) as Record<St, number>; return { y: t.y, p: t.p, gov: t.gov, pm: t.pm, span: t.span, running: !!t.running, list: t.list, src: t.src, url: t.url, n: t.rows.length - c.vague, vague: c.vague, c }; });
/** Counts that others published for the same manifestos. Their lists and rules differ from ours. */
export const others: { y: string; by: string; url: string; t: string }[] = [
  { y: "2024", by: "Audit India", url: "https://auditindia.org/en/promises/", t: "4 delivered, 17 partly and 13 too early to say, of 34" },
  { y: "2019", by: "Audit India", url: "https://auditindia.org/en/promises/", t: "14 delivered, 43 partly and 10 not delivered, of 67" },
  { y: "2014", by: "Audit India", url: "https://auditindia.org/en/promises/", t: "13 delivered, 37 partly and 6 not delivered, of 56" },
  { y: "2014", by: "BBC Hindi, as reported by NewsBharati in April 2019", url: "https://www.newsbharati.com/Encyc/2019/4/23/Modi-Government-s-performance.amp.html", t: "117 done, 190 under way and 39 not started, of 346" },
  { y: "2004", by: "Observer Research Foundation", url: "https://www.orfonline.org/research/manifestos-as-a-tool-for-accountability-a-content-analysis-of-the-2004-2019-upa-and-nda-poll-manifestos", t: "more than 45% of checkable promises not fulfilled, and not repeated in 2009" },
];
type Rec = { series: Record<string, Record<string, number>>; pms: [string, string, number, number][]; scams: [number, string, string, string, string, [string, string][]][] };
export const record = recordJson as unknown as Rec;
export type Pt = [number, number];
export const pts = (k: string): Pt[] => Object.entries(record.series[k]).map(([y, v]) => [+y, v]);
