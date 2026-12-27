import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
export const metadata: Metadata = { title: "Who pays for this", description: "How OpenYourEyes is funded and its position on parties." };
export default function Page() {
  return <Doc t="Who pays for this" h="/funding/" lead="OpenYourEyes is self-funded and does not make money." parts={[
    sec("money", "Money", <p>This site is not a business and there is no plan to earn from it. It has no advertising, no paid features and no subscriptions, and we do not sell data. We take no donations and no payment from any party, candidate, government or company. Nobody can pay to add, change or remove anything here.</p>),
    sec("ties", "Party ties", <p>OpenYourEyes has no tie to any political party. Nobody who runs it is a member of a party or holds a paid political role.</p>),
    sec("change", "If this changes", <p>If we ever take money, or if there is a tie to declare, we will say so here before we act on it, and add it to the <a href="/changelog/">list of changes</a>.</p>),
  ]} />;
}
