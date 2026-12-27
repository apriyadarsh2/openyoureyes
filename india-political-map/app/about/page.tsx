import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
import { EMAIL, NAME } from "@/lib/site";
export const metadata: Metadata = { title: "About us", description: "Who publishes OpenYourEyes, what it does, how it is paid for and how to reach us." };
export default function Page() {
  return <Doc t="About us" h="/about/" lead={<>{NAME} shows Indian voters what the people who ask for their vote declared about themselves, with the source beside each figure.</>} parts={[
    sec("who", "Who publishes this", <><p>This site is published by {NAME}. {NAME} is responsible for what it says.</p><p>Write to us at <a href={`mailto:${EMAIL}`}>{EMAIL}</a>, or use the <a href="/corrections/">private form</a>.</p></>),
    sec("what", "What we do", <><p>We take public records, such as sworn election affidavits, Election Commission reports and audited party accounts, and make them easy to search. We say where each figure came from and what is missing.</p><p>We give no scores. We do not tell anyone how to vote.</p></>),
    sec("money", "Who pays", <p>{NAME} is self-funded and does not make money. There are no ads, no paid features and nothing for sale. We take no money from any party, candidate or government. <a href="/funding/">More on funding</a>.</p>),
    sec("how", "How it is made", <><p>Programs collect and check most of the data, and an AI model reads scanned affidavits. A person approves every new case count above zero. <a href="/ai-policy/">Where we use AI</a>, <a href="/methodology/">how we count</a> and <a href="/sources/">every source</a>.</p><p>The data files behind each page are public, and every figure names its source, so anyone can check our work.</p></>),
  ]} />;
}
