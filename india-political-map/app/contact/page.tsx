import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
import { EMAIL } from "@/lib/site";
export const metadata: Metadata = { title: "Contact us", description: "How to reach OpenYourEyes." };
export default function Page() {
  return <Doc t="Contact us" h="/contact/" date={false} lead={<>Email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>, or use the private form.</>} parts={[
    sec("wrong", "A mistake on a page", <p>Use the <a href="/corrections/#form">private correction form</a>. It gives you a reference number.</p>),
    sec("complain", "A complaint", <p>See <a href="/grievance/">how we handle complaints</a>.</p>),
    sec("privacy", "Your own data", <p>Use the same form and choose “Privacy: my own personal data”.</p>),
    sec("legal", "Legal notices and copyright", <p>Email <a href={`mailto:${EMAIL}?subject=Legal%20notice`}>{EMAIL}</a> with “Legal notice” in the subject.</p>),
    sec("press", "Press and research", <p>Email us. Please link to the page you quote and give the year of the affidavit.</p>),
  ]} />;
}
