// Writes the sitemaps into public/ before the build, from the same data that makes the pages. Vercel collects the finished site before
// any step that runs after the build, so they cannot be written there. scripts/check.py compares them with the pages that were built.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
const R = new URL("../", import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(`data/${f}.json`, R), "utf8")), SITE = process.env.SITE_URL ?? "https://openyoureyes.in";
const state = new Map(J("states").map((s) => [s.n, s.slug])), set = {
  pages: ["/", ...readdirSync(new URL("app/", R)).filter((d) => existsSync(new URL(`app/${d}/page.tsx`, R))).map((d) => `/${d}/`)],
  politicians: J("people").map((p) => `/politicians/${p.id}/`),
  constituencies: J("constituencies").map((c) => `/constituencies/${state.get(c.s)}/${c.slug}/`),
  parties: J("parties").filter((p) => p.k !== "IND" && p.k !== "OTH").map((p) => `/parties/${p.slug}/`),
  states: [...state.values()].map((s) => `/states/${s}/`),
  elections: J("elections").filter((e) => e.party.length).map((e) => `/elections/${e.y}/`),
};
const xml = (tag, item, urls) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<${item}><loc>${SITE}${encodeURI(u)}</loc></${item}>`).join("\n")}\n</${tag}>\n`, put = (f, t) => writeFileSync(new URL(`public/${f}`, R), t);
for (const [k, u] of Object.entries(set)) put(`sitemap-${k}.xml`, xml("urlset", "url", u.sort()));
put("sitemap.xml", xml("sitemapindex", "sitemap", Object.keys(set).map((k) => `/sitemap-${k}.xml`)));
console.log("Sitemaps:", Object.entries(set).map(([k, u]) => `${k} ${u.length}`).join(", "));
