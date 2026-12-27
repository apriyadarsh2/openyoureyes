// Receives the private form on /corrections/ and sends it to the owner's inbox. Nothing is stored here.
// Settings on Vercel, never in this repository: RESEND_API_KEY, and CONTACT_TO, the address that receives the messages.
// CONTACT_FROM is optional: once openyoureyes.in is verified at Resend, for example "OpenYourEyes <forms@openyoureyes.in>".
const MAX = 4_000_000, KINDS = ["A figure or a fact is wrong", "A case has ended or changed", "This is not the right person", "A complaint about how we work", "Privacy: my own personal data", "Copyright or licence", "Something else"];
const TYPES = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
const say = (status, error) => Response.json(error ? { error } : { ok: true }, { status, headers: { "Cache-Control": "no-store" } });
const line = (v, n) => String(v ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, n);
export async function POST(request) {
  const from = request.headers.get("origin"), host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try { if (!from || new URL(from).host !== host) return say(403, "origin"); } catch { return say(403, "origin"); }      // only our own page may send
  if (Number(request.headers.get("content-length") ?? 0) > MAX + 300_000) return say(413, "too large");
  let f; try { f = await request.formData(); } catch { return say(400, "form"); }
  if (line(f.get("website"), 10)) return say(200);      // a hidden field that only a robot fills in
  const ref = line(f.get("reference"), 20), email = line(f.get("email"), 200), message = String(f.get("message") ?? "").trim().slice(0, 10_000), kind = line(f.get("kind"), 60), doc = f.get("document");
  if (!/^OYE-\d{6}-[A-Z2-9]{4}$/.test(ref) || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email) || message.length < 10 || !KINDS.includes(kind)) return say(400, "fields");
  const has = doc && typeof doc === "object" && doc.size > 0;
  if (has && doc.size > MAX) return say(413, "too large");
  if (has && !TYPES[doc.type]) return say(415, "type");
  const { RESEND_API_KEY: key, CONTACT_TO: to, CONTACT_FROM: sender } = process.env;
  if (!key || !to) { console.error("correction form: RESEND_API_KEY or CONTACT_TO is not set"); return say(503, "not set up"); }
  const text = [`Reference: ${ref}`, `About: ${kind}`, `Urgent: ${f.get("urgent") === "yes" ? "YES, could cause serious harm" : "no"}`, `Page: ${line(f.get("page"), 300) || "not given"}`, `Evidence: ${line(f.get("evidence"), 500) || "none"}`, `Name: ${line(f.get("name"), 200) || "not given"}`, `Email: ${email}`, `Document: ${has ? "attached" : "none"}`, "", message, "", "Sent through the private form on openyoureyes.in. Reply to this email to answer the sender."].join("\n");
  const body = { from: sender || "OpenYourEyes <onboarding@resend.dev>", to: [to], reply_to: email, subject: `${f.get("urgent") === "yes" ? "URGENT " : ""}${ref}: ${kind}`, text, ...(has ? { attachments: [{ filename: `${ref}.${TYPES[doc.type]}`, content: Buffer.from(await doc.arrayBuffer()).toString("base64") }] } : {}) };
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": ref }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
    if (!r.ok) { console.error("correction form: the mail service answered", r.status); return say(502, "mail"); }      // never logs what the person wrote
  } catch (e) { console.error("correction form: the mail service did not answer", e.name); return say(502, "mail"); }
  return say(200);
}
