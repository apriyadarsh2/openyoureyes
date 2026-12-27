import { readFileSync, readdirSync } from "node:fs";
import { conById, people } from "@/lib/data";
import { mlaStates } from "@/lib/mla";
/** What the site holds today, counted from the data files at each build, so the Sources page cannot go out of date. */
const J = (f: string) => JSON.parse(readFileSync(`public/data/${f}`, "utf8"));
type M = { n: string; c?: number; v?: number };
const st = J("here/states.json") as { asof: string; st: Record<string, { cm?: { n: string; src?: string }; mlc?: M[]; nv?: Record<string, string> }> };
const nat = J("here/national.json") as { asof: string; mp: Record<string, { n?: string; c?: number }>; rs: Record<string, M[]> };
const tel = J("here/telangana.json") as { mlc: M[] };
const w = J("w/index.json") as Record<string, { n?: number; v?: number }>;
const news = J("here/news.json") as { asof: string; p: Record<string, unknown[]> };
const checked = J("here/checked.json") as { p: Record<string, { news?: string }> };
const name = (slug: string) => mlaStates.find((s) => s.slug === slug)?.st ?? slug;
const list = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
const cms = Object.entries(st.st).filter(([, v]) => v.cm), councils = [...Object.entries(st.st).filter(([, v]) => v.mlc?.length).map(([s, v]) => ({ s: name(s), m: v.mlc! })), { s: "Telangana", m: tel.mlc }];
const filed = readdirSync("public/data/filed").filter((f) => f.endsWith(".json")).map((f) => Object.values(J(`filed/${f}`).rows as Record<string, unknown[][]>).flat()).flat();
const last = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const seatOf = people.flatMap((p) => p.e.map((e) => `${e.y}|${e.pc}`));
export const cover = {
  cm: cms.length, cmTwo: cms.filter(([, v]) => v.cm!.src !== "house").length, cmOne: list(cms.filter(([, v]) => v.cm!.src === "house").map(([s]) => name(s))),
  mlc: councils.reduce((a, c) => a + c.m.length, 0), mlcRead: councils.reduce((a, c) => a + c.m.filter((m) => m.c !== undefined).length, 0), mlcStates: list(councils.map((c) => `${c.s} (${c.m.filter((m) => m.c !== undefined).length} of ${c.m.length})`)),
  seatDiff: Object.values(st.st).reduce((a, v) => a + Object.keys(v.nv ?? {}).length, 0),
  towns: Object.values(w).reduce((a, x) => a + (x.n ?? 0), 0), townStates: Object.values(w).filter((x) => x.n).length, villages: Object.values(w).reduce((a, x) => a + (x.v ?? 0), 0), villageStates: Object.values(w).filter((x) => x.v).length,
  filed: filed.length, filedRead: filed.filter((r) => r.length > 3).length,
  results: Object.keys(news.p).length, checked: Object.values(checked.p).filter((x) => x.news).length, checkable: Object.values(nat.mp).filter((x) => x.c !== undefined).length + mlaStates.reduce((a, s) => a + s.n, 0),
  members: last(nat.asof), states: last(st.asof), news: last(news.asof),
  people: people.length, seats: new Set(seatOf).size, cons: conById.size,
};
/** People our records show twice, because we have not confirmed that both are one person. */
export const TWICE: [string, string, string][] = [["Narendra Modi", "narendra-modi-varanasi", "narendra-modi-vadodara"], ["Manish Tewari", "manish-tewari-chandigarh", "manish-tewari-anandpur-sahib"]];
