import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
import { EMAIL, NAME } from "@/lib/site";
export const metadata: Metadata = { title: "Terms of use", description: "The rules for using OpenYourEyes and for reusing what you find here." };
export default function Page() {
  return <Doc t="Terms of use" h="/terms/" lead="By using this site you accept these terms. They are short on purpose." parts={[
    sec("use", "Using the site", <p>The site is free for anyone to read. Please do not try to break it, overload it, or pass it off as your own.</p>),
    sec("share", "Sharing what you find", <><p>You may link to any page and quote the figures. When you do, give the year of the affidavit and link to the page, so that people can see the source and any later court result.</p><p>Do not call a person a criminal because of a declared case. Do not cut out the words that say a case is only an accusation, or that a court has changed it.</p></>),
    sec("reuse", "Reusing data", <p>Much of the data belongs to others and carries their terms. For example, ADR allows free use for non-commercial purposes if you credit it. See <a href="/licensing/">copyright and licences</a> before you copy more than a few figures.</p>),
    sec("exact", "What we promise, and what we do not", <p>We work to be accurate, and we fix errors when we learn of them. We cannot promise that every figure is complete, current or free of mistakes. Before you rely on a figure, open the source. See the <a href="/disclaimer/">disclaimer</a>.</p>),
    sec("advice", "Not legal advice", <p>Nothing here is legal advice, or advice on how to vote.</p>),
    sec("law", "Law", <p>Indian law applies to these terms.</p>),
    sec("change", "Changes", <p>If {NAME} changes these terms, the new date will show at the top of this page, and the <a href="/changelog/">list of changes</a> will say what changed. Questions: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>),
  ]} />;
}
