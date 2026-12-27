import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
import CorrectionForm from "@/components/CorrectionForm";
import { REPLY_DAYS } from "@/lib/site";
import { CORRECTIONS } from "@/lib/corrections";
export const metadata: Metadata = { title: "Corrections", description: "Ask for a correction in private, see how we decide, and read the corrections we have made." };
export default function Page() {
  return <Doc t="Corrections" h="/corrections/" lead="If a fact about you, or anyone, is wrong, tell us here. The form is private and you do not need an account." parts={[
    sec("form", "Ask for a correction", <CorrectionForm />),
    sec("decide", "How we decide", <><p>We check the affidavit, the court record or the official list. A court order or an official paper settles it. A news report alone does not.</p><p>We aim to send you a decision with reasons within {REPLY_DAYS} days. While we check a serious complaint that looks well founded, the record is marked “Under review”.</p><p>We do not remove a true fact because someone dislikes it. We do add a later court result, fix a wrong figure, and take down a record tied to the wrong person. <a href="/grievance/">The full steps</a>.</p></>),
    sec("log", "Corrections we have made", CORRECTIONS.length ? <ul>{CORRECTIONS.map((c) => <li key={c.on + c.page}><b>{c.on}.</b> <a href={c.page}>{c.what}</a>. {c.fix}</li>)}</ul> : <p>None since this list began on 27 December 2026. We list what was wrong and what we changed, never who told us.</p>),
  ]} />;
}
