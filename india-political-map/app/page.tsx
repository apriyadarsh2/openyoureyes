import Charges from "@/components/Charges";
import EyeHero from "@/components/EyeHero";
import Film from "@/components/Film";
import NextStates from "@/components/NextStates";
import PartyBars from "@/components/PartyBars";
import Promises from "@/components/Promises";
import SeatPicker from "@/components/SeatPicker";
import Tally from "@/components/Tally";
import { Chip, Src } from "@/components/ui";
import { colour, money } from "@/lib/data";
import { cr } from "@/lib/fmt";
import { chargeList, chargeSets, marks, partyHouses } from "@/lib/props";
import { CAND24, accused, convicted, promises } from "@/lib/record";

export default function Home() {
  const n = (s: string[]) => promises.filter((p) => s.includes(p.st)).length, kept = n(["kept"]), broken = n(["broken"]), rest = promises.length - kept - broken;
  const pick = ["Piped water to every household by 2024", "₹2,500 a month for women", "Electricity for every household in five years", "A $5 trillion economy by 2025", "A legal right to 100 days of paid work", "Remove Article 370"];
  const lead = pick.map((t) => promises.find((p) => p.t === t)!);
  const cleared = convicted.filter((c) => c.k === "cleared" || c.k === "stayed").length, bonds = money.bondsParty, riot = accused.mpsT[4] as unknown as Record<string, number>;
  return (
    <>
      <EyeHero><h1>We voted blind.</h1><p>See what every candidate swore about themselves, before you vote again.</p><a className="btn" href="/compare/">Check my candidates</a></EyeHero>

      <section className="sec">
        <h2 className="shout" style={{ maxWidth: "none" }}>251 of your 543 MPs stood accused of crimes.</h2>
        <p className="lead">Every scratch on this wall is one person elected to the Lok Sabha in 2024. Touch one to see who it is. Accused does not mean guilty: 27 seats went to someone who declared a conviction. Most of those were small fines, often for protests. Seven people had been given prison terms.</p>
        <Tally marks={marks} totals={[543, 251, 170, 27]} />
        <Src>ADR, winning candidates, Lok Sabha 2024, from their own sworn affidavits. Two seats were won by the same person.</Src>
      </section>

      <section className="sec black">
        <h2 className="shout">Five states vote next.</h2>
        <p className="lead">Look at who you have now, and who is asking to replace them.</p>
        <NextStates />
        <p style={{ marginTop: 32 }}><a className="btn" href="/next/">Find my assembly seat</a></p>
        <Src>ADR, sitting MLAs, December 2026. Elections are expected in February and March 2027. Dates are not announced yet.</Src>
      </section>

      <section className="sec red-sec">
        <h2 className="shout">The accused win more often.</h2>
        <div className="odds">
          <div><b>15.3%</b><span>chance of winning with criminal cases</span></div>
          <div className="lo"><b>4.4%</b><span>chance of winning with none</span></div>
        </div>
        <p className="lead">Of {CAND24.n.toLocaleString("en-IN")} candidates checked in 2024, {CAND24.c.toLocaleString("en-IN")} declared criminal cases. Parties gave them tickets. We gave them seats.</p>
        <Src>ADR, Lok Sabha 2024, candidates and winners reports. Big parties field more accused candidates and also win more seats, which is part of the gap.</Src>
      </section>

      <section className="sec">
        <h2 className="shout">Which parties send them?</h2>
        <p className="lead">Black is accused. Red is accused of something serious, such as murder, rape, kidnapping or corruption.</p>
        <PartyBars houses={partyHouses} />
        <p style={{ marginTop: 32 }}><a className="btn" href="/accused/">See it by seat, MP, MLA and MLC</a></p>
      </section>

      <section className="sec black">
        <h2 className="shout">What are they accused of?</h2>
        <p className="lead">{riot.riot} MPs face rioting charges. {riot.att} face attempt to murder. {riot.corr} face charges under the corruption law.</p>
        <Charges offences={chargeList} sets={chargeSets} />
        <Src>Our count of people with at least one such charge, from the cases listed in ADR’s 2024 annexures. For MPs, our totals for murder, attempt to murder, crimes against women, kidnapping and hate speech match the ones ADR printed. <a href="/accused/#sections">Which sections of law we counted</a>.</Src>
      </section>

      <section className="sec">
        <h2 className="shout">Promises.</h2>
        <p className="score"><span><b>{promises.length}</b> we checked</span><span><b>{kept}</b> kept</span><span className="red"><b>{broken}</b> broken</span><span><b>{rest}</b> late, partial or unproven</span></p>
        <Promises rows={lead} />
        <p style={{ marginTop: 32 }}><a className="btn" href="/promises/">All {promises.length} promises, with proof</a></p>
      </section>

      <section className="sec black">
        <span className="huge">₹12,769 crore</span>
        <div className="split" style={{ marginTop: 28 }}>
          <div>
            <h2>in secret donations</h2>
            <p className="lead">Electoral bonds hid who was paying the parties. The Supreme Court struck them down in 2024, and the names came out.</p>
            <p style={{ marginTop: 28 }}><a className="btn" href="/money/">Who paid, and who cashed in</a></p>
          </div>
          <div>
            <ul className="bonds" style={{ marginTop: 0 }}>{bonds.slice(0, 7).map(([k, , v]) => <li key={k}><Chip k={k} /><i style={{ width: `${(v / bonds[0][2]) * 100}%`, background: colour(k) }} /><b>{cr(v)}</b></li>)}</ul>
            <Src>ADR table of bonds cashed, April 2019 to January 2024, from Election Commission data.</Src>
          </div>
        </div>
      </section>

      <section className="sec split">
        <div><span className="huge red">+43%</span><h2>richer in five years</h2></div>
        <div>
          <p className="lead" style={{ marginTop: 0 }}>324 MPs stood again in 2024. On average each declared ₹21.6 crore in 2019 and ₹30.9 crore in 2024.</p>
          <p style={{ marginTop: 28 }}><a className="btn" href="/politicians/">Look up any MP</a></p>
          <Src>ADR, Lok Sabha 2024, asset comparison of re-contesting MPs. As declared, not adjusted for inflation.</Src>
        </div>
      </section>

      <section className="sec black split">
        <div>
          <h2 className="shout">Accused is not convicted.</h2>
          <p className="lead">This record is only worth something if it is fair. We checked {convicted.length} MPs and MLAs who lost a seat after a conviction since 2013. For {cleared} of them, a court later cleared them or paused the conviction.</p>
          <p style={{ marginTop: 28 }}><a className="btn" href="/accused/#convicted">See all {convicted.length}, and what happened next</a></p>
        </div>
        <ul className="fate" aria-hidden>{[...convicted].sort((a, b) => +(b.k === "cleared" || b.k === "stayed") - +(a.k === "cleared" || a.k === "stayed")).map((c) => <li key={c.n} className={c.k === "cleared" || c.k === "stayed" ? "off" : ""}>{c.n}</li>)}</ul>
      </section>

      <section className="sec red-sec ask">
        <h2 className="shout">Before you vote again, look.</h2>
        <SeatPicker label="Your constituency" />
      </section>

      <Film />
    </>
  );
}
