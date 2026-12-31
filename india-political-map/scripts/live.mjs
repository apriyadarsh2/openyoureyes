// Checks the live site from outside, after each release and once a day (.github/workflows/live-check.yml).
//   node scripts/live.mjs            exit 0: well. exit 1: something is broken, and the list says what
// It sends no message through the form and changes nothing.
import { resolveMx } from "node:dns/promises";
const SITE = (process.env.SITE_URL ?? "https://openyoureyes.in").replace(/\/$/, ""), EACH = 4, TRIES = 4, WAIT = +(process.env.LIVE_WAIT ?? 20_000);
const bad = [], unsure = []; let good = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (path, o = {}) => fetch(path.startsWith("http") ? path : SITE + path, { redirect: "manual", signal: AbortSignal.timeout(30_000), headers: { "User-Agent": "OpenYourEyesBot/1.0", ...o.headers }, ...(o.method ? { method: o.method } : {}) });
/** test() returns "" when well, or what is wrong. A new release can take a minute to reach every server, so it tries again before it complains. */
async function check(name, test) {
  let why = "";
  for (let i = 0; i < TRIES; i++) {
    if (i) await sleep(WAIT);
    try { why = await test(); } catch (e) { why = `no answer (${e.cause?.code ?? e.name})`; }
    if (!why) { good++; return; }
  }
  (why.startsWith("refused") ? unsure : bad).push(`${name}: ${why}`);
}
// 429, or 403 with Vercel's own mark, is its check for robots. It says nothing about the site
const status = (r, want) => (r.status === want ? "" : r.status === 429 || r.headers.get("x-vercel-mitigated") ? `refused, answer ${r.status}` : `answer ${r.status}, not ${want}`);
const pick = (l, n) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, x]) => x);
const locs = async (path) => { const r = await get(path); if (r.status !== 200) throw new Error(`${path} ${r.status}`); return [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, u]) => u); };
const picture = async (html) => {
  const u = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1]?.replaceAll("&amp;", "&"); if (!u) return "no share picture is named";
  const r = await get(u), s = status(r, 200); if (s) return `share picture ${u}: ${s}`;
  return r.headers.get("content-type")?.startsWith("image/png") && Buffer.from(await r.arrayBuffer()).subarray(1, 4).toString() === "PNG" ? "" : `share picture ${u} is not a PNG`;
};
const page = (path, must) => check(path, async () => { const r = await get(path), s = status(r, 200); if (s) return s; const t = await r.text(); return must && !t.includes(must) ? `the words "${must}" are missing` : picture(t); });
const fixed = [
  page("/", "We voted blind"), ...["/corrections/", "/sources/", "/privacy/"].map((p) => page(p)),
  check("/robots.txt", async () => status(await get("/robots.txt"), 200)),
  check("search list", async () => { const r = await get("/data/people.json"), s = status(r, 200); return s || (JSON.stringify(await r.json()).length > 10_000 ? "" : "almost empty"); }),
  ...[["search.json", 100_000], ["current.json", 1_000], ["places/assemblies.json", 1_000], ["places/goa/names.json", 2]].map(([f, n]) => check(`the file ${f}`, async () => { const r = await get("/data/" + f), s = status(r, 200); return s || (JSON.stringify(await r.json()).length >= n ? "" : "almost empty"); })),
  page("/elections/1991/", "521"), page("/places/"),
  check("a page that does not exist", async () => status(await get("/no-such-page-live-check/"), 404)),
  // A post from nowhere must be refused by our own code: that shows the function runs, and it sends no mail
  check("correction form", async () => { const r = await get("/api/correction/", { method: "POST" }); return r.status === 403 && (await r.text()).includes("origin") ? "" : r.status === 403 ? "refused, answer 403" : status(r, 403); }),
  check("complaint emails", async () => {
    const r = await get("/api/correction-health/"), s = status(r, 200); if (s) return s; const o = await r.json();
    if (!o.known) return `refused: ${{ key: "the Resend key may send mail but not read what became of it. Give it full access at resend.com/api-keys", shape: "Resend answers in a new form" }[o.why] ?? o.why}`;
    return o.bad || o.late ? `${o.bad} did not arrive and ${o.late} are late, of ${o.sent} in eight days. Look at resend.com/emails` : "";
  }),
  check("mail server of openyoureyes.in", async () => ((await resolveMx("openyoureyes.in")).length ? "" : "no MX record, so mail to us is lost")),
];
const kind = async (k) => {
  let l = [];
  await check(`sitemap of ${k}`, async () => { const m = (await locs("/sitemap.xml")).find((u) => u.includes(k)); if (!m) return "missing"; l = (await locs(m)).filter((u) => u.includes(`/${k}/`) && !u.endsWith(`/${k}/`)); return l.length ? "" : "empty"; });
  await Promise.all(pick(l, EACH).map((u) => page(new URL(u).pathname)));
};
// all side by side, so that an alarm takes a minute or two and not a quarter of an hour
await Promise.all([...fixed, ...["politicians", "constituencies", "states"].map(kind)]);
console.log(`${good} checks passed on ${SITE}`);
if (unsure.length) console.log(`\nCould not check ${unsure.length}, because the site refused a robot. This does not mean that it is broken:\n${unsure.map((x) => `- ${x}`).join("\n")}`);
if (bad.length) { console.log(`\nBroken, ${bad.length}:\n${bad.map((x) => `- ${x}`).join("\n")}`); process.exit(1); }
