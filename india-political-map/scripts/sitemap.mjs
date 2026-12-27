// Writes the sitemaps from the pages that were really built, so they can never list a page that is not there.
import { readdirSync, statSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
const SITE = process.env.SITE_URL ?? "https://openyoureyes.in", OUT = "out", KIND = ["politicians", "constituencies", "parties", "states", "elections"], set = { pages: [] };
for (const k of KIND) set[k] = [];
const walk = (d, p) => { if (p !== "/404/" && p !== "/_not-found/" && existsSync(join(d, "index.html"))) (set[p.split("/")[1]] && p.split("/").length > 3 ? set[p.split("/")[1]] : set.pages).push(p); for (const f of readdirSync(d)) if (f !== "_next" && f !== "data" && statSync(join(d, f)).isDirectory()) walk(join(d, f), `${p}${f}/`); };
walk(OUT, "/");
const xml = (tag, item, urls) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<${item}><loc>${SITE}${encodeURI(u)}</loc></${item}>`).join("\n")}\n</${tag}>\n`;
for (const [k, u] of Object.entries(set)) writeFileSync(join(OUT, `sitemap-${k}.xml`), xml("urlset", "url", u.sort()));
writeFileSync(join(OUT, "sitemap.xml"), xml("sitemapindex", "sitemap", Object.keys(set).map((k) => `/sitemap-${k}.xml`)));
console.log("Sitemaps:", Object.entries(set).map(([k, u]) => `${k} ${u.length}`).join(", "));
