import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
import { APPROVAL_FROM } from "@/lib/site";
export const metadata: Metadata = { title: "How we use AI", description: "Where AI models are used on OpenYourEyes, what they may not do, and what a person checks." };
export default function Page() {
  return <Doc t="How we use AI" h="/ai-policy/" lead="AI models help us read documents. They never decide on their own that someone has a criminal case." parts={[
    sec("read", "Reading scanned affidavits", <><p>Many affidavits are photos of paper. A model on our own computer reads the case totals twice. The two reads must match each other and the list of cases on the paper. A second model, run by Groq, checks pages our own model is unsure about, and new candidates’ papers. If the two models do not agree, we show no figure.</p><p>We never take assets or liabilities from an AI reading of a candidate’s paper.</p></>),
    sec("news", "Reading news reports", <p>Before a new count goes live, and in turn afterwards, a model on our own computer reads news reports about that person to see if a court has decided anything. It must copy the exact sentence from the report. The same agency story on two sites counts as one.</p>),
    sec("person", "What a person does", <p>Since {APPROVAL_FROM}, a person looks at the paper and approves every new count above zero, and every reported conviction or change to a conviction. We keep a record of the paper, the old and new figure, the decision and the date.</p>),
    sec("limits", "What can still go wrong", <p>Two models can make the same mistake. Our news check works best in English and Hindi, and it can miss older results. Counts that went live before {APPROVAL_FROM} passed the automatic checks but were not all read by a person.</p>),
    sec("data", "What we send to outside AI services", <p>Only pages of public affidavits, and only to Groq. Nothing about visitors, and nothing you send us through the form. See the <a href="/privacy/#ai">privacy policy</a>.</p>),
  ]} />;
}
