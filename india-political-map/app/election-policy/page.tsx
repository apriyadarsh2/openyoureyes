import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
import { NEXT, mlaStates } from "@/lib/mla";
export const metadata: Metadata = { title: "Election period policy", description: "What OpenYourEyes does, and stops doing, in the last 48 hours before voting ends and while exit polls are banned." };
export default function Page() {
  return <Doc t="Election period policy" h="/election-policy/" lead="Election law limits what may be shown near polling day. These are our own rules for that time." parts={[
    sec("silence", "The last 48 hours", <><p>Section 126 of the Representation of the People Act, 1951 bars the display of election matter by television and similar means in a polling area in the 48 hours before voting ends there.</p><p>For each state, and each phase where voting has phases, we set a pause for that time. During the pause we add no new case counts, court results or candidate lists for the seats that are voting. If we have to correct a mistake about one of them during that time, we do it and keep a record of it. We also send out no posts, videos or paid promotion about them.</p><p>Records that were already public stay up, unless the law or the Election Commission requires otherwise.</p></>),
    sec("polls", "Opinion and exit polls", <p>We do not run or publish opinion polls or exit polls. Section 126A bans exit polls while voting is under way.</p>),
    sec("ads", "Political advertising", <p>We never take it.</p>),
    sec("new", "New allegations near polling day", <p>We do not publish fresh allegations against a candidate. We show only what they swore in their affidavit, and court results that a person has checked.</p>),
    sec("compare", "Comparisons", <p>Every candidate for a seat is shown in the same way, from the same source. We do not feature or hide anyone.</p>),
    sec("dates", "The next elections", <><ul>{NEXT.map((n) => <li key={n.slug}>{mlaStates.find((s) => s.slug === n.slug)!.st}: assembly ends {n.ends}. Polling dates not announced yet.</li>)}</ul><p>We will set each pause once the Election Commission announces the dates.</p></>),
  ]} />;
}
