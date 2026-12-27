import courtJson from "@/data/court.json";
import custodyJson from "@/data/custody.json";
/** What a court did to a conviction that an MP declared in 2024. Only from the court's own record or the sworn affidavit. News reports go in public/data/here/news.json.
 *  cleared: set aside. stayed: conviction paused. held: prison term on hold. appeal: it stands, with an appeal waiting.
 *  gone: kinds of case that ended in an acquittal. done: which rows of the 2024 pending list those are. */
export type Court = { k: "cleared" | "stayed" | "held" | "appeal"; head: string; tip: string; out: string; url?: string; src?: string; gone?: string[]; done?: number[]; doneOut?: string };
export const court = courtJson as Record<string, Court>;
export const courtOf = (id?: string | null): Court | undefined => (id ? court[id] : undefined);
/** Fines that came with custody until the court rose for the day. Written by hand from the punishment column of the 2024 affidavit (data/mpcases.json), never picked out by a word search.
 *  We have not seen the court orders. If one turns up, correct the words in data/custody.json. */
export type Custody = { head: string; tip: string; out: string };
const custody = custodyJson as Record<string, Custody>;
export const custodyOf = (id?: string | null): Custody | undefined => (id ? custody[id] : undefined);
/** Red is only for a conviction that still counts. */
export const stands = (c: Court) => c.k === "appeal";
/** The kinds of offence still open against this person. */
export const open = (id: string | null | undefined, off: string[]) => { const g = courtOf(id)?.gone; return g ? off.filter((k) => !g.includes(k)) : off; };
