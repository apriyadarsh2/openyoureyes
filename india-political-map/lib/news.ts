import newsJson from "@/public/data/here/news.json";
import notesJson from "@/data/result-notes.json";
import disputedJson from "@/public/data/here/disputed.json";
/** What the news reports about a case after the affidavit was sworn. jobs/news.py writes this, and only when two separate newsrooms agree, or a person or Claude (jobs/desk.py) has decided. The sworn count never changes. */
export type Said = { e: string; d: string; src: [string, string][]; on: string; by?: string };
export const newsOf = (key: string): Said[] => ((newsJson as unknown as { p: Record<string, Said[]> }).p[key] ?? []);
/** What a reader needs beside a bare result, such as how small the sentence was. */
export const noteOf = (key: string, n: Said) => (notesJson.p as Record<string, string>)[`${key}|${n.e}|${n.d}`];
export const mpKey = (id: string) => `mp|${id}`;
export const rsKey = (n: string) => `rs|${n}`;
export const mlaKey = (state: string, seat: string, n: string) => `mla|${state}|${seat}|${n}`;
export const mlcKey = (state: string, n: string) => `mlc|${state}|${n}`;
export const filedKey = (state: string, seat: string, n: string, p: string) => `f|${state}|${seat}|${n}|${p}`;
const DID: Record<string, string> = { acquitted: "Acquitted in a case", discharged: "Discharged in a case", quashed: "A case was cancelled by a court", withdrawn: "A case was withdrawn", set_aside: "A conviction was set aside", stayed: "A conviction or sentence was paused by a court", convicted: "Convicted in a case" };
export const did = (n: Said) => DID[n.e] ?? "A court result";
export const onDay = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** A record someone has challenged with good reason, while we look into it. Written by jobs/approve.py dispute. */
export const disputeOf = (key: string) => (disputedJson as unknown as { p: Record<string, { on: string; t: string }> }).p[key];
export const NOTICE = (y: number) => `This information reflects what the candidate declared in the ${y} election affidavit. It may not represent the current legal position. The number of cases can include convictions as well as pending cases. A pending case does not establish guilt. Later court results are shown where we could confirm them.`;
