// Not an address of its own: Vercel leaves out files that begin with an underscore.
const BAD = new Set(["bounced", "failed", "suppressed", "complained", "canceled"]), GOING = new Set(["queued", "sent", "delivery_delayed"]);
/** Resend's list of sent mail -> the counts. A message that is still on its way after two hours is late. */
export const count = (list, to, now = Date.now()) => {
  const mine = list.filter((m) => /\bOYE-\d{6}-\w{4}\b/.test(m.subject ?? "") && [m.to].flat().includes(to) && now - Date.parse(m.created_at) < 8 * 864e5);
  if (mine.some((m) => typeof m.last_event !== "string")) return { known: false, why: "shape" };
  return { known: true, sent: mine.length, bad: mine.filter((m) => BAD.has(m.last_event)).length, late: mine.filter((m) => GOING.has(m.last_event) && now - Date.parse(m.created_at) > 2 * 36e5).length };
};
