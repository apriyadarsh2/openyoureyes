import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
import { EMAIL } from "@/lib/site";
export const metadata: Metadata = { title: "Accessibility", description: "How OpenYourEyes works with a keyboard, a screen reader, a small phone and Indian scripts, and what still does not work." };
export default function Page() {
  return <Doc t="Accessibility" h="/accessibility/" lead="Every voter should be able to use this site. We aim for WCAG 2.2 level AA. We are not there on every page yet." parts={[
    sec("works", "What works", <ul>
      <li>You can reach every page, table and filter with a keyboard. The first Tab on each page offers a link to skip the menu.</li>
      <li>The <a href="/accused/#wall">wall of 543 seats</a> under Declared cases is a picture. The button under it opens the same facts as a table.</li>
      <li>The maps of Lok Sabha seats have one Tab stop. The arrow keys go from seat to seat, and Enter opens one. <a href="/constituencies/#list">The same seats by name</a>.</li>
      <li>Moving pictures stop if your device asks for less motion.</li>
      <li>You can search in Hindi, Bengali, Punjabi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam and Marathi letters. Names are matched by sound, so some may be missed.</li>
    </ul>),
    sec("not", "What does not work yet", <ul>
      <li>The pages are in English only.</li>
      <li>We have checked the pages with a keyboard and at the width of a small phone in a computer browser. We have not tested them with TalkBack or VoiceOver on a real phone yet.</li>
      <li>The map inside the eye on the home page works with a mouse or a finger only. The <a href="/constituencies/#list">list of constituencies</a> gives the same facts.</li>
    </ul>),
    sec("tell", "Tell us", <p>If something blocks you, email <a href={`mailto:${EMAIL}?subject=Accessibility`}>{EMAIL}</a>. Say which page and which device or screen reader you use.</p>),
  ]} />;
}
