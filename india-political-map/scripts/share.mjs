// Runs before the build, like sitemap.mjs: Vercel serves only files that are in public/ when the build starts.
// Draws one share picture for each politician, seat and state: public/share/KIND/ID.png. The other pages use app/opengraph-image.png
// A picture has the name, the place, the year, the source and our name. Never cases, convictions or money: a picture is shared without the words around it.
// Finished pictures are kept in .next/cache, which Vercel keeps between builds, so only new ones are drawn.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
const R = new URL("../", import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f, R), "utf8")), CACHE = new URL(".next/cache/share/", R), OUT = new URL("public/share/", R);
const h = (style, ...children) => ({ type: "div", props: { style: { display: "flex", ...style }, children } });
const size = (s) => (s.length > 44 ? 58 : s.length > 30 ? 70 : s.length > 18 ? 84 : 104);
const card = ([title, sub, source]) => h({ width: 1200, height: 630, background: "#000", color: "#fff", fontFamily: "Anek", position: "relative" },
  h({ position: "absolute", left: 905, top: -15, width: 660, height: 660, borderRadius: 330, border: "70px solid #c9811a" }), h({ position: "absolute", left: 965, top: 45, width: 540, height: 540, borderRadius: 270, border: "4px solid #f4c04e" }),
  h({ position: "absolute", left: 64, top: 0, width: 800, height: 630, flexDirection: "column", justifyContent: "space-between", padding: "52px 0" },
    h({ fontSize: 34, fontWeight: 800 }, "OpenYourEyes"),
    h({ flexDirection: "column" }, h({ fontSize: size(title), fontWeight: 800, lineHeight: 1.02 }, title), h({ fontSize: 38, marginTop: 22, lineHeight: 1.25, color: "#e4e4e4" }, sub)),
    h({ fontSize: 25, color: "#b4b4b4", lineHeight: 1.3 }, source)));
if (!isMainThread) {
  const { ImageResponse } = await import("next/og.js"), sharp = (await import("sharp").catch(() => null))?.default, f = (w) => readFileSync(new URL(`node_modules/@fontsource/anek-latin/files/anek-latin-latin-${w}-normal.woff`, R)), fonts = [400, 800].map((w) => ({ name: "Anek", data: f(w), weight: w, style: "normal" }));
  for (const [file, text] of workerData) {
    const png = Buffer.from(await new ImageResponse(card(text), { width: 1200, height: 630, fonts }).arrayBuffer());
    writeFileSync(new URL(file, CACHE), sharp ? await sharp(png).png({ palette: true, colours: 64 }).toBuffer() : png);      // sharp comes with Next. Without it the file is only larger
  }
  parentPort.postMessage("done");
} else {
  const updated = J("data/eci-2024.json");
  const con = new Map(J("data/constituencies.json").map((c) => [c.id, c])), and = (l) => l.join(" and "), L = [];
  for (const p of J("data/people.json")) { const y = p.e[0].y, s = p.e.filter((t) => t.y === y).map((t) => con.get(t.pc)); L.push([`politicians/${p.id}`, [p.n, `Elected to the Lok Sabha from ${and([...new Set(s.map((c) => `${(y >= 2024 && updated[c.id]?.name) || c.n}, ${c.s}`))])} in ${y}`, p.e[0].src === "aff" ? `Source: sworn affidavit, ${y}` : `Source: sworn affidavit, ${y}, as compiled by ADR`]]); }
  const states = J("data/states.json"), st = new Map(states.map((s) => [s.n, s.slug]));
  for (const c of con.values()) L.push([`constituencies/${st.get(c.s)}/${c.slug}`, [updated[c.id]?.name ?? c.n, `Lok Sabha constituency, ${c.s}`, "Source: Election Commission of India and ADR"]]);
  for (const s of states) L.push([`states/${s.slug}`, [s.n, "Its Lok Sabha seats and public record", "Source: Election Commission of India, ADR and government reports"]]);
  const only = process.env.SHARE_LIMIT, todo = only ? L.filter((_, i) => i % Math.ceil(L.length / +only) === 0) : L;
  const code = createHash("sha1").update(card.toString() + size.toString() + JSON.parse(readFileSync(new URL("node_modules/next/package.json", R))).version).digest("hex");
  mkdirSync(CACHE, { recursive: true });
  const name = (t) => createHash("sha1").update(code + JSON.stringify(t)).digest("hex") + ".png", need = [...new Map(todo.map(([, t]) => [name(t), t])).entries()].filter(([f]) => !existsSync(new URL(f, CACHE))), n = Math.min(availableParallelism(), 4), t0 = Date.now();
  await Promise.all(Array.from({ length: n }, (_, i) => need.filter((_, k) => k % n === i)).filter((x) => x.length).map((x) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: x }).on("error", no).on("message", ok))));
  for (const [p, t] of todo) { const o = new URL(p + ".png", OUT); mkdirSync(new URL("./", o), { recursive: true }); copyFileSync(new URL(name(t), CACHE), o); }
  console.log(`Share pictures: ${todo.length}, ${need.length} drawn in ${Math.round((Date.now() - t0) / 1000)} s`);
}
