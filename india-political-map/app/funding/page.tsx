import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
export const metadata: Metadata = { title: "Who pays for this", description: "How OpenYourEyes is funded and its position on parties." };
export default function Page() {
  return <Doc t="Who pays for this" h="/funding/" lead="The person who runs the site pays for it." parts={[
    sec("money", "Money", <p>We take no advertising, no donations and no payment from any party, candidate, government or company. Nobody can pay to add, change or remove anything here.</p>),
    sec("ties", "Party ties", <p>The person who runs this site is not a member of any political party and holds no paid political role.</p>),
    sec("change", "If this changes", <p>If we ever take money, or if there is a tie to declare, we will say so here before we act on it, and add it to the <a href="/changelog/">list of changes</a>.</p>),
  ]} />;
}
