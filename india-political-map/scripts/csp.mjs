// Runs after the build. Gives every page a list of its own inline scripts, by hash, so the browser refuses any script that was not there when we built it.
// Each page has different ones, so the list cannot go in vercel.json. A browser obeys both policies: the header still says 'unsafe-inline', and this one takes it away.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
let n = 0, most = 0; const HEAD = '<head><meta charSet="utf-8"/>';
for (const f of readdirSync("out", { recursive: true })) {
  if (!f.endsWith(".html")) continue;
  const p = `out/${f}`, s = readFileSync(p, "utf8");
  if (s.includes('http-equiv="Content-Security-Policy"')) continue;
  if (!s.includes(HEAD)) throw new Error(`${p}: the head does not start as expected, so it would go out without its script list`);
  // facts for search engines (ld+json) are not run, so they need no hash
  const hash = new Set([...s.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(([, a, b]) => b && !/\ssrc=|application\/ld\+json/.test(a)).map(([, , b]) => `'sha256-${createHash("sha256").update(b).digest("base64")}'`));
  writeFileSync(p, s.replace(HEAD, `${HEAD}<meta http-equiv="Content-Security-Policy" content="script-src 'self' ${[...hash].join(" ")}"/>`)); n++; most = Math.max(most, hash.size);
}
console.log(`Script lists added to ${n} pages, at most ${most} scripts on one`);
