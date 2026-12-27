"use client";
import { useEffect, useRef, useState } from "react";
import { EMAIL, REPLY_DAYS } from "@/lib/site";
/** The private form. api/correction.mjs checks it, gives it a reference number and sends it to the owner by email.
 *  method and action matter: without them a browser that has not run our script would put the message in the page address. */
const KINDS = ["A figure or a fact is wrong", "A case has ended or changed", "This is not the right person", "A complaint about how we work", "Privacy: my own personal data", "Copyright or licence", "Something else"];
export default function CorrectionForm({ kind = KINDS[0] }: { kind?: string }) {
  const [state, setState] = useState<"" | "busy" | "ok" | "err" | "big" | "type">(""), [id, setId] = useState(""), [page, setPage] = useState(""), done = useRef<HTMLDivElement>(null);
  useEffect(() => { const p = new URLSearchParams(location.search).get("page"); if (p && /^\/[\w\-/?=&]*$/.test(p)) setPage(location.origin + p); }, []); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => { if (state === "ok") done.current?.focus(); }, [state]);
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), file = f.get("document") as File | null;
    if (file && file.size > 4_000_000) { setState("big"); return; }      // Vercel refuses anything over 4.5 MB
    if (file && !file.size) f.delete("document");
    setState("busy");
    try { const a = await fetch("/api/correction/", { method: "POST", body: f }); if (a.ok) setId((await a.json()).ref); setState(a.ok ? "ok" : a.status === 413 ? "big" : a.status === 415 ? "type" : "err"); } catch { setState("err"); }      // the browser sets the content type for the file
  };
  if (state === "ok") return <div className="note" ref={done} tabIndex={-1} role="status"><h3>We have your message.</h3><p style={{ marginTop: 10 }}>Your reference number is <b>{id}</b>. Please write it down. We aim to send a decision with reasons within {REPLY_DAYS} days.</p></div>;
  return (
    <form name="correction" className="ask-form" method="post" action="/api/correction/" encType="multipart/form-data" onSubmit={send}>
      <p hidden><label>Leave this empty <input name="website" tabIndex={-1} autoComplete="off" /></label></p>
      <label>What is it about?<select name="kind" className="in" defaultValue={kind}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
      <label>Page address<input name="page" className="in" value={page} onChange={(e) => setPage(e.target.value)} placeholder="https://openyoureyes.in/…" /></label>
      <label>What is wrong, and what is right?<textarea name="message" className="in" rows={7} required minLength={10} /></label>
      <label>A link that shows it, such as a court order <span className="soft">(optional)</span><input name="evidence" className="in" type="url" placeholder="https://" /></label>
      <label>A document <span className="soft">(optional, up to 4 MB)</span><input name="document" className="in" type="file" accept=".pdf,.jpg,.jpeg,.png" /></label>
      <label>Your email<input name="email" className="in" type="email" required autoComplete="email" /></label>
      <label>Your name <span className="soft">(optional)</span><input name="name" className="in" autoComplete="name" /></label>
      <label className="tick"><input type="checkbox" name="urgent" value="yes" /> This could cause someone serious harm. Please look at it first.</label>
      <p className="small soft">This form is private. It comes only to us, by email. It is not stored on this site or put on GitHub. Please cover ID numbers, bank details and home addresses in any document. <a href="/privacy/">How we use what you send</a>.</p>
      {state === "big" && <p className="note" role="alert">That file is too large. Please send one under 4 MB, or a link.</p>}
      {state === "type" && <p className="note" role="alert">The document must be a PDF, JPG or PNG file.</p>}
      {state === "err" && <p className="note" role="alert">Your message was not sent. Please try again, or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>}
      <button className="btn" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send in private"}</button>
    </form>
  );
}
