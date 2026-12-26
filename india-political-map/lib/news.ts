import newsJson from "@/public/data/here/news.json";
/** What the news reports about a case after the affidavit was sworn. jobs/news.py writes this, and only when two separate newsrooms agree or a person has decided. The sworn count never changes. */
export type Said = { e: string; d: string; src: [string, string][]; on: string; by?: string };
export const newsOf = (key: string): Said[] => ((newsJson as unknown as { p: Record<string, Said[]> }).p[key] ?? []);
export const mpKey = (id: string) => `mp|${id}`;
export const rsKey = (n: string) => `rs|${n}`;
export const mlaKey = (state: string, seat: string, n: string) => `mla|${state}|${seat}|${n}`;
export const mlcKey = (state: string, n: string) => `mlc|${state}|${n}`;
export const filedKey = (state: string, seat: string, n: string, p: string) => `f|${state}|${seat}|${n}|${p}`;
const DID: Record<string, string> = { acquitted: "Acquitted in a case", discharged: "Discharged in a case", quashed: "A case was cancelled by a court", withdrawn: "A case was withdrawn", set_aside: "A conviction was set aside", stayed: "A conviction or sentence was paused by a court", convicted: "Convicted in a case" };
export const did = (n: Said) => DID[n.e] ?? "A court result";
export const onDay = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
