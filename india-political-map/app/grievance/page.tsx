import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
import { EMAIL, REPLY_DAYS } from "@/lib/site";
export const metadata: Metadata = { title: "Grievance redressal", description: "How to complain about something on OpenYourEyes, what happens next, and how long it takes." };
export default function Page() {
  return <Doc t="Grievance redressal" h="/grievance/" lead="If something here is wrong, unfair or harmful, you can complain in private. You do not need an account." parts={[
    sec("how", "How to complain", <><p><a className="btn" href="/corrections/#form">Open the private form</a></p><p>Or email <a href={`mailto:${EMAIL}?subject=Grievance`}>{EMAIL}</a> with the word “Grievance” in the subject. Give the page address, what is wrong, and anything that shows it.</p></>),
    sec("next", "What happens next", <ol className="steps-list">
      <li>The form gives you a reference number at once. If you email us, we reply with one.</li>
      <li>A person reads it. Anything that could cause serious harm goes first.</li>
      <li>If a complaint about a criminal record looks well founded, we mark that record “Under review” while we check it.</li>
      <li>We check it against the affidavit, the court record or the official list.</li>
      <li>If we were wrong, we correct the page and add it to the <a href="/corrections/#log">list of corrections</a>. If we think we were right, we tell you why.</li>
      <li>We aim to send you a decision with reasons within {REPLY_DAYS} days.</li>
    </ol>),
    sec("again", "If you do not agree", <p>Reply with the same reference number and say what we missed. We will look at it again from the start. This does not take away any right you have under the law.</p>),
    sec("record", "What we keep", <p>We keep the complaint for 12 months after we decide, and a short record of the decision, without your name, for 36 months. We delete attached documents once we have decided. <a href="/privacy/#keep">More on how long we keep messages</a>.</p>),
  ]} />;
}
