// Receives the private form on /corrections/ and sends it to the owner's inbox. Nothing is stored here.
// Settings on Vercel, never in this repository: RESEND_API_KEY, and CONTACT_TO, the address that receives the messages.
// It makes the reference number. A browser without JavaScript posts the same form and gets a plain page back.
// CONTACT_FROM is optional: once openyoureyes.in is verified at Resend, for example "OpenYourEyes <forms@openyoureyes.in>".
const MAX = 4_000_000, KINDS = ["A figure or a fact is wrong", "A case has ended or changed", "This is not the right person", "A complaint about how we work", "Privacy: my own personal data", "Copyright or licence", "Something else"];
/** The longest each field may be. Anything longer is refused, never cut: a shortened complaint looks complete to the person who reads it. components/CorrectionForm.tsx has the same numbers. */
const LIMIT = { message: 10_000, evidence: 500, page: 300, name: 200, email: 200 };
const TYPES = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
const EMAIL = "contact@openyoureyes.in";
/** What a file really is, from its first bytes. The type a browser sends is only a claim. */
const real = (b) => (b.subarray(0, 5).toString("latin1") === "%PDF-" ? "application/pdf" : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "image/jpeg" : b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "image/png" : "");
/** A PDF that carries a program or another file inside. This finds the plain cases only. It is not a virus scan. */
const armed = (b) => /\/(JavaScript|Launch|EmbeddedFiles?|RichMedia)\b/.test(b.toString("latin1"));
/** OYE-261227-K7QM: the day, and four letters that are hard to misread. */
const newRef = () => { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; return `OYE-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${[...crypto.getRandomValues(new Uint8Array(4))].map((x) => A[x % 32]).join("")}`; };
const WHY = { 422: "Part of it was too long. The message can have up to 10,000 characters and the link up to 500. Go back, shorten it and send it again. Your browser usually keeps what you wrote.", 413: "The file is too large. Please send one under 4 MB, or a link.", 415: "The document must be a PDF, JPG or PNG file, and a PDF may not hold programs or other files.", 400: "Something was missing. Please fill in your email and at least one sentence about what is wrong." };
/** Only our own fixed words and the reference go into this page, never what the person typed. */
const html = (status, ref) => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${ref ? "Your message is on its way" : "Your message was not sent"} | OpenYourEyes</title><style>body{background:#000;color:#fff;font:18px/1.6 system-ui,sans-serif;max-width:640px;margin:12vh auto;padding:0 24px}a{color:#fff}</style></head><body><main>${ref ? `<h1>Your message is on its way.</h1><p>Your reference number is <b>${ref}</b>. Please write it down. Our mail service has accepted your message. We aim to send a decision with reasons within 15 days. If you hear nothing by then, email <a href="mailto:${EMAIL}">${EMAIL}</a> with this number.</p>` : `<h1>Your message was not sent.</h1><p>${WHY[status] ?? "Please try again later."} You can also email <a href="mailto:${EMAIL}">${EMAIL}</a>.</p>`}<p><a href="/corrections/">Back to corrections</a></p></main></body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
const line = (v) => String(v ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
export async function POST(request) {
  const page = (request.headers.get("accept") ?? "").includes("text/html");      // a plain form post asks for a page, our script does not
  const say = (status, error, ref) => (page ? html(status, error ? "" : ref) : Response.json(error ? { error } : { ok: true, ref }, { status, headers: { "Cache-Control": "no-store" } }));
  const from = request.headers.get("origin"), host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try { if (!from || new URL(from).host !== host) return say(403, "origin"); } catch { return say(403, "origin"); }      // only our own page may send
  if (Number(request.headers.get("content-length") ?? 0) > MAX + 300_000) return say(413, "too large");
  let f; try { f = await request.formData(); } catch { return say(400, "form"); }
  const ref = newRef();
  if (line(f.get("website"))) return say(200, "", ref);      // a hidden field that only a robot fills in
  // a browser sends each line break as two characters. Count it as one, as the counter on the page does
  const message = String(f.get("message") ?? "").replace(/\r\n?/g, "\n").trim(), [email, kind, page_, evidence, name] = ["email", "kind", "page", "evidence", "name"].map((k) => line(f.get(k))), doc = f.get("document");
  const long = Object.entries({ message, evidence, page: page_, name, email }).filter(([k, v]) => v.length > LIMIT[k]).map(([k]) => k);
  if (long.length) return say(422, `too long: ${long.join(", ")}`);
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email) || message.length < 10 || !KINDS.includes(kind)) return say(400, "fields");
  const has = doc && typeof doc === "object" && doc.size > 0;
  if (has && doc.size > MAX) return say(413, "too large");
  const bytes = has ? Buffer.from(await doc.arrayBuffer()) : null, type = has ? real(bytes) : "";
  if (has && !type) return say(415, "type");
  if (type === "application/pdf" && armed(bytes)) return say(415, "active");
  const { RESEND_API_KEY: key, CONTACT_TO: to, CONTACT_FROM: sender } = process.env;
  if (!key || !to) { console.error("correction form: RESEND_API_KEY or CONTACT_TO is not set"); return say(503, "not set up"); }
  const text = [`Reference: ${ref}`, `About: ${kind}`, `Urgent: ${f.get("urgent") === "yes" ? "YES, could cause serious harm" : "no"}`, `Page: ${page_ || "not given"}`, `Evidence: ${evidence || "none"}`, `Name: ${name || "not given"}`, `Email: ${email}`, `Document: ${has ? "attached. Not scanned for viruses. Open it only in a viewer that cannot run code" : "none"}`, "", message, "", "Sent through the private form on openyoureyes.in. Reply to this email to answer the sender."].join("\n");
  const body = { from: sender || "OpenYourEyes <onboarding@resend.dev>", to: [to], reply_to: email, subject: `${f.get("urgent") === "yes" ? "URGENT " : ""}${ref}: ${kind}`, text, ...(has ? { attachments: [{ filename: `${ref}.${TYPES[type]}`, content: bytes.toString("base64") }] } : {}) };
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": ref }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
    if (!r.ok) { console.error("correction form: the mail service answered", r.status); return say(502, "mail"); }      // never logs what the person wrote
  } catch (e) { console.error("correction form: the mail service did not answer", e.name); return say(502, "mail"); }
  return say(200, "", ref);
}
