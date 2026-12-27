import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
export const metadata: Metadata = { title: "Disclaimer", description: "What a declared case means, why a record may be out of date, and the limits of this site." };
export default function Page() {
  return <Doc t="Disclaimer" h="/disclaimer/" lead="Please read this before you draw a conclusion about any person." parts={[
    sec("accused", "A declared case is not always a conviction", <><p>The case counts come from what candidates swore about themselves in their election affidavits. Most declared cases were pending on that day. Some counts also include convictions, because ADR adds both into one total. Each 2024 report card shows them separately where we hold the list. <a href="/methodology/#cases">How we count</a>.</p><p>A pending case is an accusation. The law treats every person as innocent until a court finds otherwise. We do not say that anyone is guilty of a pending case.</p></>),
    sec("time", "A record is a picture of one day", <><p>Each figure shows what was sworn at one election. Since then a case may have ended in an acquittal, been cancelled, withdrawn or paused, or a new one may have begun.</p><p>We add later court results where we could confirm them. We cannot follow every case, so if no result is shown, it does not mean there was none. Each report card says when we last checked.</p></>),
    sec("serious", "“Serious” is a definition, not our opinion", <p>We follow the definition used by the Association for Democratic Reforms (ADR). <a href="/methodology/#serious">Read it here</a>.</p>),
    sec("money", "Declared assets", <p>Assets and liabilities are what each person declared. They usually include a spouse and dependants. A rise in declared assets does not suggest that anyone did anything wrong. Property prices, inheritance and inflation all change these figures.</p>),
    sec("names", "People with the same name", <p>Many candidates share a name. We match people by name, seat, party and declared figures, but a mistake is possible. Check the party and the seat. If you are the wrong person, <a href="/corrections/">tell us in private</a> and we will look at it first.</p>),
    sec("map", "Maps", <p>The maps show seats and are simplified for a small screen. They are not for legal, land or navigation use. The national outline was compared with a Survey of India outline. <a href="/methodology/#map">What we found</a>.</p>),
    sec("ties", "No ties", <p>This site is not run by, or connected to, the Election Commission of India, any government body, ADR or any party. Party names and colours only show who belongs to which party.</p>),
  ]} />;
}
