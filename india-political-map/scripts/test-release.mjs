// Tests what may be released and when: scripts/skip-build.sh, scripts/pause.mjs and scripts/verify.mjs. node --test scripts/test-release.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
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
  for (const d of ["data", "public/data"]) cpSync(HERE + d, join(T, "site", d), { recursive: true });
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
  ]) { const r = change(f, fn); assert.equal(r.status, 1, f); assert.match(r.stderr, say); }
});
