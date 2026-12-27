// Tests api/correction.mjs without sending anything: the mail service is replaced by a list in memory. node --test scripts/test-correction.mjs
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { POST } from "../api/correction.mjs";
const LIMIT = { message: 10_000, evidence: 500, page: 300, name: 200, email: 200 };
let sent, up; console.error = () => {};
beforeEach(() => { sent = []; up = true; Object.assign(process.env, { RESEND_API_KEY: "test", CONTACT_TO: "inbox@example.org" }); globalThis.fetch = async (_, o) => { sent.push(JSON.parse(o.body)); return new Response("{}", { status: up ? 200 : 500 }); }; });
const OK = { kind: "A figure or a fact is wrong", message: "The count is wrong. The affidavit says 2.", email: "someone@example.org" };
const post = (fields, { origin = "https://openyoureyes.in", accept = "*/*" } = {}) => { const b = new FormData(); for (const [k, v] of Object.entries({ ...OK, ...fields })) b.set(k, v); return POST(new Request("https://openyoureyes.in/api/correction/", { method: "POST", body: b, headers: { host: "openyoureyes.in", accept, ...(origin ? { origin } : {}) } })); };
test("a normal message goes out whole, with a reference", async () => { const r = await post({}); assert.equal(r.status, 200); assert.match((await r.json()).ref, /^OYE-\d{6}-\w{4}$/); assert.ok(sent[0].text.includes(OK.message)); assert.equal(r.headers.get("cache-control"), "no-store"); });
test("a message at the limit goes out whole, and one character more is refused", async () => {
  const at = "a".repeat(LIMIT.message); assert.equal((await post({ message: at })).status, 200); assert.ok(sent[0].text.includes(at));
  const r = await post({ message: at + "b" }); assert.equal(r.status, 422); assert.match((await r.json()).error, /message/); assert.equal(sent.length, 1);
});
test("a line break counts as one character", async () => { assert.equal((await post({ message: "a\r\n".repeat(LIMIT.message / 2 - 1) + "ab" })).status, 200); });
test("every other field that is too long is refused, never cut", async () => { for (const k of ["evidence", "page", "name", "email"]) { const r = await post({ [k]: (k === "email" ? "a@b.in" : "") + "x".repeat(LIMIT[k]+1) }); assert.equal(r.status, 422, k); assert.match((await r.json()).error, new RegExp(k)); } assert.equal(sent.length, 0); });
test("a browser without JavaScript is told why, in words", async () => { const r = await post({ message: "a".repeat(LIMIT.message + 1) }, { accept: "text/html" }); assert.equal(r.status, 422); const t = await r.text(); assert.match(t, /too long/); assert.doesNotMatch(t, /OYE-/); });
test("no success is shown if the mail service fails or is not set up", async () => { up = false; assert.equal((await post({})).status, 502); delete process.env.RESEND_API_KEY; assert.equal((await post({})).status, 503); });
test("other sites, unknown kinds and files that are not documents are refused", async () => { assert.equal((await post({}, { origin: "https://evil.example" })).status, 403); assert.equal((await post({}, { origin: "" })).status, 403); assert.equal((await post({ kind: "x" })).status, 400); assert.equal((await post({ document: new File(["MZ not a pdf"], "a.pdf", { type: "application/pdf" }) })).status, 415); assert.equal(sent.length, 0); });
test("a robot that fills the hidden field sends nothing", async () => { assert.equal((await post({ website: "x" })).status, 200); assert.equal(sent.length, 0); });
test("the attached file gets our own name", async () => { await post({ document: new File(["%PDF-1.4 x"], "../../evil.exe", { type: "application/pdf" }) }); assert.match(sent[0].attachments[0].filename, /^OYE-\d{6}-\w{4}\.pdf$/); });
