// Runs after the build and stops it if a page names a share picture that Vercel would not serve.
// Vercel serves the files that were in public/ when the build started, so it looks there and not in out/.
import { existsSync, readdirSync, readFileSync } from "node:fs";
if (process.env.SHARE_LIMIT) { console.log("Share pictures not checked: SHARE_LIMIT is set, so only some were drawn"); process.exit(0); }
const PNG = "89504e470d0a1a0a"; let n = 0; const bad = [];
for (const f of readdirSync("out", { recursive: true })) {
  if (!f.endsWith(".html")) continue;
  const p = readFileSync(`out/${f}`, "utf8").match(/<meta property="og:image" content="https?:\/\/[^/"]+(\/share\/[^"?]+)/)?.[1];
  if (!p) continue;
  const file = `public${decodeURI(p)}`; n++;
  if (!existsSync(file) || readFileSync(file).subarray(0, 8).toString("hex") !== PNG) bad.push(`${f} -> ${p}`);
}
if (bad.length || !n) { console.error(`Share pictures missing for ${bad.length} of ${n} pages:\n${bad.slice(0, 10).join("\n")}`); process.exit(1); }
console.log(`Share pictures checked: ${n} pages, none missing`);
