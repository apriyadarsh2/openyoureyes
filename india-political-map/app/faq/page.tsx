import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
export const metadata: Metadata = { title: "Questions people ask", description: "Short answers about declared cases, old records, corrections and party bias on OpenYourEyes." };
export default function Page() {
  return <Doc t="Questions people ask" h="/faq/" date={false} lead="Short answers, with links to the long ones." parts={[
    sec("guilty", "Does a declared case mean the person is guilty?", <p>Not by itself. Most declared cases were still pending when the affidavit was sworn, and a pending case is only an accusation. Some totals also include convictions. The report card shows those separately where we hold the list. <a href="/methodology/#cases">How we count</a>.</p>),
    sec("ended", "What if the case has ended?", <p>The number stays, because it is what they swore. A later result is shown beside it once we can confirm it. If one is missing, <a href="/corrections/">tell us</a>.</p>),
    sec("mine", "The record is about me and it is wrong. What do I do?", <p>Use the <a href="/corrections/#form">private form</a>. Attach the court order or the affidavit if you can. <a href="/grievance/">What happens next</a>.</p>),
    sec("remove", "Will you remove a record if I ask?", <p>We remove a record that is wrong or tied to the wrong person. We do not remove a true public record of someone who asked for votes. We will add any later court result.</p>),
    sec("party", "Do you support a party?", <p>No. <a href="/funding/">Who pays and our party ties</a>. <a href="/editorial-policy/">Our rules</a>.</p>),
    sec("location", "Do you store my location?", <p>We never receive your exact position. <a href="/privacy/#location">What happens in your browser</a>.</p>),
    sec("missing", "Why is someone missing?", <p>We may not hold a source for them. <a href="/sources/">What is missing</a>.</p>),
    sec("use", "Can I use your figures?", <p>Yes, for a few figures with a link and the year. For more, read <a href="/licensing/">copyright and licences</a> first.</p>),
    sec("language", "Is the site in Hindi?", <p>Not yet. It is in English for now, and more languages are planned. You can already search for names in Indian scripts.</p>),
  ]} />;
}
