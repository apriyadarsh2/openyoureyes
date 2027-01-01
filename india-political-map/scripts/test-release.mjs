// Tests what may be released and when: scripts/skip-build.sh, scripts/pause.mjs and scripts/verify.mjs. node --test scripts/test-release.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { current } from "./seats.mjs";
import { UNKNOWN, kinds } from "../lib/count.ts";
const HERE = new URL("../", import.meta.url).pathname, T = mkdtempSync(join(tmpdir(), "oye-")), file = join(T, "pauses.json"); after(() => rmSync(T, { recursive: true }));
const set = (windows) => writeFileSync(file, typeof windows === "string" ? windows : JSON.stringify({ windows }));
const ist = (h) => new Date(Date.now() + 5.5 * 3600e3 + h * 3600e3).toISOString().slice(0, 16).replace("T", " ");
const builds = (msg, env = {}) => spawnSync("bash", [HERE + "scripts/skip-build.sh"], { env: { ...process.env, PAUSES: file, SKIP_BUILD_MESSAGE: msg, VERCEL_ENV: "production", ...env } }).status === 1;
const at = (t) => spawnSync("node", [HERE + "scripts/pause.mjs", t], { env: { ...process.env, PAUSES: file } }).status;
test("with no pause, everything but saved data is built", () => { set([]); assert.ok(builds("Fix a word")); assert.ok(builds("Daily update, 2027-02-13")); assert.ok(!builds("Daily update, 2027-02-13 [skip publish]")); });
test("in a pause, a release by hand is held, a correction and the daily job are not", () => { set([{ state: "punjab", start: ist(-1), end: ist(1) }]); assert.ok(!builds("Fix a word")); assert.ok(!builds("Say something about the Daily update, 2027-02-13")); assert.ok(builds("Fix a wrong count [correction]")); assert.ok(builds("Daily update, 2027-02-13")); assert.ok(!builds("Daily update, 2027-02-13 [skip publish]")); assert.ok(builds("Fix a word [preview]", { VERCEL_ENV: "preview" })); });
test("a side branch is built only when asked, so previews do not fill the storage", () => { set([]); assert.ok(!builds("Fix a word", { VERCEL_ENV: "preview" })); assert.ok(builds("Fix a word [preview]", { VERCEL_ENV: "preview" })); assert.ok(!builds("Fix a word [preview] [skip publish]", { VERCEL_ENV: "preview" })); assert.ok(builds("Fix a word [preview]")); });
test("a pause starts and ends on time, in India time", () => { set([{ state: "punjab", start: "2027-02-12 18:00", end: "2027-02-14 18:00" }]); assert.deepEqual(["2027-02-12T12:29:00Z", "2027-02-12T12:30:00Z", "2027-02-14T12:30:00Z", "2027-02-14T12:31:00Z"].map(at), [1, 0, 0, 1]); });
test("a list that cannot be read holds the release", () => { for (const x of ["{", [{ state: "punjab", start: "soon", end: "later" }], [{ state: "punjab", start: "2027-02-14 18:00", end: "2027-02-12 18:00" }]]) { set(x); assert.ok(!builds("Fix a word")); } });
test("the real data passes, and one changed figure stops the release", () => {
  for (const d of ["data", "public/data", "lib/count.ts"]) cpSync(HERE + d, join(T, "site", d), { recursive: true });
  const run = () => spawnSync("node", [HERE + "scripts/verify.mjs"], { env: { ...process.env, VERIFY_ROOT: join(T, "site") }, encoding: "utf8" }), change = (f, fn) => { const p = join(T, "site", f), t = readFileSync(p, "utf8"), o = JSON.parse(t); fn(o); writeFileSync(p, JSON.stringify(o)); const r = run(); writeFileSync(p, t); return r; };
  assert.equal(run().status, 0);
  const term = (o, id) => o.find((p) => p.id === id).e.find((e) => e.y === 2024);
  for (const [f, fn, say] of [
    ["data/people.json", (o) => { term(o, "v-k-sreekandan-palakkad").cases = 6; }, /comparison says 5/],
    ["data/people.json", (o) => { delete term(o, "v-k-sreekandan-palakkad").cases; }, /Unknown must not look like zero/],
    ["public/data/here/national.json", (o) => { o.mp["3219"].v = 0; }, /My area/],
    ["data/mpcases.json", (o) => { o["raju-bista-darjeeling"]["2024"].pend.pop(); }, /count-gaps/],
    ["data/custody.json", (o) => { delete o["v-k-sreekandan-palakkad"]; }, /A person must decide/],
    ["public/data/w/goa.json", (o) => { o.t[0][1][0][1][0][1] += " 9812345678"; }, /phone number/],
    ["data/people.json", (o) => { o.find((p) => p.id === "bidyut-baran-mahato-jamshedpur").e.find((e) => e.y === 2014).alt.cases = 0; }, /comparison says 8/],
    ["public/data/c/922.json", (o) => { o["2009"].pop(); }, /lib\/count\.ts tells readers/],
    ["public/data/current.json", (o) => { delete o.ac["punjab/amritsar-north"]; }, /amritsar-north/],
    ["public/data/current.json", (o) => { delete o.ls["1810"]; }, /1810: Parliament/],
    ["data/union.json", (o) => { o["2004"].find((r) => r.at).url = "https://sansad.in/ls/questions/questions-and-answers"; }, /front page/],
  ]) { const r = change(f, fn); assert.equal(r.status, 1, f); assert.match(r.stderr, say); }
});
test("a count we do not hold is never called zero or none", () => {
  assert.equal(kinds(null, [], true), UNKNOWN); assert.equal(kinds(null, [], false), UNKNOWN); assert.equal(kinds(0, [], true), "None declared"); assert.equal(kinds(2, [], true), "Other offences"); assert.equal(kinds(2, [], false), UNKNOWN); assert.equal(kinds(2, ["Murder"], false), "Murder");
});
test("one record says who holds a seat, and the newest official name wins", () => {
  {
    const go = (n, papers) => current({ states: { goa: { nv: {}, nm: { b: [n, "Some Party"] } } }, mla: { goa: { seats: [], vac: [] } }, other: {}, nat: { asof: "2026-12-31", mp: {} }, st: { asof: "2026-12-31", ac: {}, ls: {} }, papers });
    const paper = { "goa/b": { n: "Asha Naik", p: "INC", c: null, v: 0, y: 2026, s: "why" } }, hit = go("Asha M. Naik", paper), miss = go("Ravi Kumar", paper);
    assert.deepEqual(hit.out.ac["goa/b"].w, { n: "Asha Naik", p: "INC", c: null, v: 0, y: 2026, s: "why" }); assert.equal(hit.warn.length, 0);
    assert.equal(miss.out.ac["goa/b"].w, undefined); assert.equal(miss.warn.length, 1);      // a paper never moves to the next MLA
  }
  const row = ["a", "Seat A", "", "Old Name"], run = (st = {}, nv = {}, mp = {}, ls = {}) => current({ states: { goa: { nv } }, mla: { goa: { seats: [row], vac: [] } }, other: {}, nat: { asof: "2026-12-31", mp }, st: { asof: "2026-12-31", ac: st, ls } });
  const left = { k: "vacant", n: "Old Name", why: "resigned", on: "2026-11-02", src: ["x", "https://example.org"] };
  assert.deepEqual(run().out.ac, {});                                                                                    // nothing happened
  assert.equal(run({ "goa/a": left }).out.ac["goa/a"].k, "vacant"); assert.equal(run({ "goa/a": left }).out.ac["goa/a"].n, "Old Name");      // the member left
  assert.equal(run({}, { a: "" }).out.ac["goa/a"].k, "vacant");                                                          // the assembly lists the seat as empty
  const won = run({ "goa/a": left }, { a: "New Name" }); assert.equal(won.out.ac["goa/a"].k, "changed"); assert.equal(won.out.ac["goa/a"].n, "New Name"); assert.equal(won.warn.length, 1);      // a by-election must not stop the daily job
  const mps = run({}, {}, { 1: { id: "x", c: 0 }, 2: { vac: "Died" }, 3: { n: "Later", p: "Y" } }).out.ls; assert.deepEqual(Object.keys(mps), ["2", "3"]); assert.equal(mps[3].n, "Later");
});
test("Madhya Pradesh: every ward of 413 towns has one name, or is listed as empty", () => {
  const M = JSON.parse(readFileSync(HERE + "../jobs/mp-towns.json", "utf8")), U = JSON.parse(readFileSync(HERE + "data/ward-updates.json", "utf8"))["madhya-pradesh"], T = new Map();
  assert.deepEqual(U.empty, M.empty); assert.deepEqual(U.by, Object.fromEntries(Object.entries(M.by).map(([k, v]) => [k, Object.fromEntries(v)])));
  for (const [d, t, w, n, p] of M.w) { const k = `${d}|${t}`; assert.ok(n && p, k + " " + w); T.set(k, [...(T.get(k) ?? []), w]); }
  assert.equal(T.size, 413); assert.equal(M.w.filter((r) => r[2] === "Mayor").length, 16);
  for (const [k, L] of T) { const w = [...L.filter((x) => x !== "Mayor"), ...(M.empty[k] ?? [])].map(Number).sort((a, b) => a - b); assert.deepEqual(w, w.map((_, i) => i + 1), k); }
  for (const k of [...Object.keys(M.empty), ...Object.keys(M.by)]) assert.ok(T.has(k), k);
});
test("town lists are linked once each, and namesakes are left open", () => {
  const A = JSON.parse(readFileSync(HERE + "data/town-aliases.json", "utf8")), W = (s) => JSON.parse(readFileSync(`${HERE}public/data/w/${s}.json`, "utf8")).t;
  for (const [s, L] of Object.entries(A.link)) { const to = Object.values(L).map((x) => x[0] + "|" + x[1]); assert.equal(new Set(to).size, to.length, s + ": one list, two towns"); for (const x of A.open[s] ?? []) assert.ok(!to.includes(x[0] + "|" + x[1]), `${s}: ${x[1]} is both open and linked`); for (const x of A.open[s] ?? []) assert.ok(x[2], "an open list needs a reason"); }
  const key = (s) => new Set(W(s).flatMap(([d, T]) => T.map((t) => d + "|" + t[0]))); assert.ok(key("tamil-nadu").has("Thoothukudi|Nazareth")); assert.ok(!key("tamil-nadu").has("Thoothukudi|Nazerath"));
});
