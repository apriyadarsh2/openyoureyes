// The site uses plain links between static pages, so Next's per-page router payloads are never requested.
// Dropping them takes the export from about 21,000 files to about 2,400.
import { readdirSync, rmSync, statSync, rmdirSync } from "node:fs";
import { join } from "node:path";
let n = 0;
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { walk(p); if (!readdirSync(p).length) rmdirSync(p); } else if (f.endsWith(".txt") && f !== "robots.txt") { rmSync(p); n++; } } };
walk("out");
console.log(`Removed ${n} unused router payloads`);
