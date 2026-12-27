"use client";
import { useEffect, useRef, useState } from "react";
import { EMAIL, REPLY_DAYS } from "@/lib/site";
/** The private form. Netlify stores what is sent. Its field names must match public/__forms.html exactly, or Netlify drops the message. */
const KINDS = ["A figure or a fact is wrong", "A case has ended or changed", "This is not the right person", "A complaint about how we work", "Privacy: my own personal data", "Copyright or licence", "Something else"];
const FORM = "correction";
/** OYE-261227-K7QM: the day, and four letters that are hard to misread. */
const ref = () => { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = crypto.getRandomValues(new Uint8Array(4)); return `OYE-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${[...r].map((x) => A[x % 32]).join("")}`; };
export default function CorrectionForm({ kind = KINDS[0] }: { kind?: string }) {
  const [state, setState] = useState<"" | "busy" | "ok" | "err" | "big">(""), [id, setId] = useState(""), [page, setPage] = useState(""), done = useRef<HTMLDivElement>(null);
  useEffect(() => { const p = new URLSearchParams(location.search).get("page"); if (p && /^\/[\w\-/?=&]*$/.test(p)) setPage(location.origin + p); }, []); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => { if (state === "ok") done.current?.focus(); }, [state]);
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), file = f.get("document") as File | null;
    if (file && file.size > 7_000_000) { setState("big"); return; }      // Netlify refuses anything over 8 MB
    if (file && !file.size) f.delete("document");
    const r = ref(); f.set("reference", r); f.set("subject", `${r}: ${f.get("kind")}`); setId(r); setState("busy");
    try { const a = await fetch("/__forms.html", { method: "POST", body: f }); setState(a.ok ? "ok" : "err"); } catch { setState("err"); }      // the browser sets the content type for the file
  };
  if (state === "ok") return <div className="note" ref={done} tabIndex={-1} role="status"><h3>We have your message.</h3><p style={{ marginTop: 10 }}>Your reference number is <b>{id}</b>. Please write it down. We aim to send a decision with reasons within {REPLY_DAYS} days.</p></div>;
  return (
    <form name={FORM} className="ask-form" onSubmit={send}>
      <input type="hidden" name="form-name" value={FORM} />
      <p hidden><label>Leave this empty <input name="website" tabIndex={-1} autoComplete="off" /></label></p>
      <label>What is it about?<select name="kind" className="in" defaultValue={kind}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
      <label>Page address<input name="page" className="in" value={page} onChange={(e) => setPage(e.target.value)} placeholder="https://openyoureyes.in/…" /></label>
      <label>What is wrong, and what is right?<textarea name="message" className="in" rows={7} required minLength={10} /></label>
      <label>A link that shows it, such as a court order <span className="soft">(optional)</span><input name="evidence" className="in" type="url" placeholder="https://" /></label>
      <label>A document <span className="soft">(optional, up to 7 MB)</span><input name="document" className="in" type="file" accept=".pdf,.jpg,.jpeg,.png" /></label>
      <label>Your email<input name="email" className="in" type="email" required autoComplete="email" /></label>
      <label>Your name <span className="soft">(optional)</span><input name="name" className="in" autoComplete="name" /></label>
      <label className="tick"><input type="checkbox" name="urgent" value="yes" /> This could cause someone serious harm. Please look at it first.</label>
      <p className="small soft">This form is private. It comes only to us, through our web host, Netlify. It is not put on GitHub. Please cover ID numbers, bank details and home addresses in any document. <a href="/privacy/">How we use what you send</a>.</p>
      {state === "big" && <p className="note" role="alert">That file is too large. Please send one under 7 MB, or a link.</p>}
      {state === "err" && <p className="note" role="alert">Your message was not sent. Please try again, or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>}
      <button className="btn" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send in private"}</button>
    </form>
  );
}
