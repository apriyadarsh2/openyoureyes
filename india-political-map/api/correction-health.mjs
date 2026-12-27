import { count } from "./_mail.mjs";
// Says how many complaint emails did not arrive in the last eight days. Numbers only: no address, no subject, no reference.
// scripts/live.mjs reads it once a day and after each release, and GitHub tells the owner if one is missing. Nothing is stored here.
const say = (o, status = 200) => Response.json(o, { status, headers: { "Cache-Control": "public, max-age=0, s-maxage=600" } });
export async function GET() {
  const { RESEND_API_KEY: key, CONTACT_TO: to } = process.env;
  if (!key || !to) return say({ known: false, why: "not set up" });
  try {
    const r = await fetch("https://api.resend.com/emails?limit=100", { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(15_000) });
    if (r.status === 401 || r.status === 403) return say({ known: false, why: "key" });      // the key may send, but not read
    if (!r.ok) return say({ known: false, why: "mail service" });
    const o = await r.json(); return say(Array.isArray(o.data) ? count(o.data, to) : { known: false, why: "shape" });
  } catch { return say({ known: false, why: "mail service" }); }
}
