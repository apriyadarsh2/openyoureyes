import checkedJson from "@/public/data/here/checked.json";
/** The day a record was last checked against the news (jobs/daily.py) and last reviewed by a person (jobs/approve.py reviewed). Kept out of lib/news.ts because that file also goes to the browser. */
export const checkedOn = (key: string) => (checkedJson as unknown as { p: Record<string, { news?: string; person?: string }> }).p[key];
