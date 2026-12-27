"use client";
import { useEffect, useRef, useState } from "react";
import { EMAIL, REPLY_DAYS } from "@/lib/site";
/** The private form. api/correction.mjs checks it, gives it a reference number and sends it to the owner by email.
 *  method and action matter: without them a browser that has not run our script would put the message in the page address. */
const KINDS = ["A figure or a fact is wrong", "A case has ended or changed", "This is not the right person", "A complaint about how we work", "Privacy: my own personal data", "Copyright or licence", "Something else"];
/** The same limits as api/correction.mjs. The box is not cut off at the limit, because a pasted text would then lose its end without a word. */
const LIMIT: Record<string, [number, string]> = { message: [10_000, "message"], evidence: [500, "link"], page: [300, "page address"], name: [200, "name"], email: [200, "email address"] };
const n = (v: number) => v.toLocaleString("en-IN");
export default function CorrectionForm({ kind = KINDS[0] }: { kind?: string }) {
  const [state, setState] = useState<"" | "busy" | "ok" | "err" | "big" | "type" | "long" | "many">(""), [len, setLen] = useState(0), [what, setWhat] = useState(""), [id, setId] = useState(""), [page, setPage] = useState(""), done = useRef<HTMLDivElement>(null);
  useEffect(() => { const p = new URLSearchParams(location.search).get("page"); if (p && /^\/[\w\-/?=&]*$/.test(p)) setPage(location.origin + p); }, []); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => { if (state === "ok") done.current?.focus(); }, [state]);
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), file = f.get("document") as File | null;
    if (file && file.size > 4_000_000) { setState("big"); return; }      // Vercel refuses anything over 4.5 MB
    if (file && !file.size) f.delete("document");
    const over = Object.entries(LIMIT).filter(([k, [m]]) => String(f.get(k) ?? "").replace(/\r\n?/g, "\n").trim().length > m).map(([, [m, t]]) => `the ${t} can have up to ${n(m)} characters`);
    if (over.length) { setWhat(over.join(", and ")); setState("long"); return; }
    setState("busy");
    try { const a = await fetch("/api/correction/", { method: "POST", body: f }); if (a.ok) setId((await a.json()).ref); setState(a.ok ? "ok" : a.status === 413 ? "big" : a.status === 415 ? "type" : a.status === 422 ? "long" : a.status === 429 ? "many" : "err"); } catch { setState("err"); }      // the browser sets the content type for the file
  };
  if (state === "ok") return <div className="note" ref={done} tabIndex={-1} role="status"><h3>Your message is on its way.</h3><p style={{ marginTop: 10 }}>Your reference number is <b>{id}</b>. Please write it down. Our mail service has accepted your message. We aim to send a decision with reasons within {REPLY_DAYS} days. If you hear nothing by then, email <a href={`mailto:${EMAIL}?subject=${id}`}>{EMAIL}</a> with this number.</p></div>;
  return (
    <form name="correction" className="ask-form" method="post" action="/api/correction/" encType="multipart/form-data" onSubmit={send}>
      <p hidden><label>Leave this empty <input name="website" tabIndex={-1} autoComplete="off" /></label></p>
      <label>What is it about?<select name="kind" className="in" defaultValue={kind}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
      <label>Page address<input name="page" className="in" value={page} onChange={(e) => setPage(e.target.value)} placeholder="https://openyoureyes.in/…" /></label>
      <label>What is wrong, and what is right?<textarea name="message" className="in" rows={7} required minLength={10} aria-describedby="msg-len" onChange={(e) => setLen(e.target.value.trim().length)} /><span id="msg-len" className={`small ${len > LIMIT.message[0] ? "red" : "soft"}`}>{n(len)} of {n(LIMIT.message[0])} characters{len > LIMIT.message[0] && `. Please take out ${n(len - LIMIT.message[0])}`}</span></label>
      <label>A link that shows it, such as a court order on an official site <span className="soft">(optional, and better than a file)</span><input name="evidence" className="in" type="url" placeholder="https://" /></label>
      <label>A document, only if there is no link <span className="soft">(optional, up to 4 MB)</span><input name="document" className="in" type="file" accept=".pdf,.jpg,.jpeg,.png" /></label>
      <label>Your email<input name="email" className="in" type="email" required autoComplete="email" /></label>
      <label>Your name <span className="soft">(optional)</span><input name="name" className="in" autoComplete="name" /></label>
      <label className="tick"><input type="checkbox" name="urgent" value="yes" /> This could cause someone serious harm. Please look at it first.</label>
      <p className="small soft">This form is private. It comes only to us, by email. It is not stored on this site or put on GitHub. Please cover ID numbers, bank details and home addresses in any document. <a href="/privacy/">How we use what you send</a>.</p>
      {state === "big" && <p className="note" role="alert">That file is too large. Please send one under 4 MB, or a link.</p>}
      {state === "type" && <p className="note" role="alert">The document must be a PDF, JPG or PNG file. A PDF may not hold programs or other files: if yours does, print it to a new PDF, or send a link.</p>}
      {state === "long" && <p className="note" role="alert">Nothing was sent, because part of it is too long{what && `: ${what}`}. What you wrote is still here. Please shorten it and send it again.</p>}
      {state === "many" && <p className="note" role="alert">Too many messages came from your network in a short time. What you wrote is still here. Please wait ten minutes and send it again, or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>}
      {state === "err" && <p className="note" role="alert">Your message was not sent. Please try again, or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>}
      <button className="btn" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send in private"}</button>
    </form>
  );
}
