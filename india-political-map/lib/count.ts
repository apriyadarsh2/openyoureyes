/** What we may say about a count. An unknown count is never a zero, and a zero is never a guess. scripts/verify.mjs and scripts/test-release.mjs hold the pages to this. */
export const UNKNOWN = "Not in our source";
/** The words for “types of case declared”. n: the count, or null when we hold none. named: the kinds we can name. full: this year’s source lists every kind, so an empty list means other offences. */
export const kinds = (n: number | null, named: string[], full: boolean) => (n === null ? UNKNOWN : n === 0 ? "None declared" : named.length ? named.join(", ") : full ? "Other offences" : UNKNOWN);
/** Candidates counted by the Election Commission (Atlas 2024, table 36.6), and rows in our files. scripts/verify.mjs fails if the second number is not what the files hold. */
export const STOOD: Record<string, [number, number]> = { "2009": [8070, 7692], "2014": [8251, 8209], "2019": [8054, 7937], "2024": [8360, 8338] };
export const coverage = (y: string) => { const [eci, ours] = STOOD[y], n = (v: number) => v.toLocaleString("en-IN"); return `Across India we hold ${n(ours)} candidates for ${y}, and the Election Commission counts ${n(eci)}, so a list can be short.`; };
