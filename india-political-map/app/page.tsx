import Charges from "@/components/Charges";
import EyeHero from "@/components/EyeHero";
import NextStates from "@/components/NextStates";
import PartyBars from "@/components/PartyBars";
import Promises from "@/components/Promises";
import SeatPicker from "@/components/SeatPicker";
import Tally from "@/components/Tally";
import { Chip, Src } from "@/components/ui";
import { colour, money } from "@/lib/data";
import { cr } from "@/lib/fmt";
import { chargeList, chargeSets, marks, partyHouses } from "@/lib/props";
import { CAND24, PEOPLE24, accused, promises } from "@/lib/record";

export default function Home() {
  const n = (s: string[]) => promises.filter((p) => s.includes(p.st)).length, kept = n(["kept", "late"]), missed = n(["missed", "unfulfilled"]), rest = promises.length - kept - missed;
  const pick = ["Piped water to every household by 2024", "₹2,500 a month for women", "Electricity for every household in five years", "A $5 trillion economy by 2025", "A legal right to 100 days of paid work", "Remove Article 370"];
  const lead = pick.map((t) => promises.find((p) => p.t === t)!);
  const bonds = money.bondsParty, riot = accused.mpsT[4] as unknown as Record<string, number>;
  return (
    <>
      <EyeHero><h1>We voted blind.</h1><p>See what candidates swore about themselves, before you vote again.</p><a className="btn" href="/here/">Who runs my area?</a></EyeHero>

      <section className="sec">
        <h2 className="shout" style={{ maxWidth: "none" }}>251 of 543 Lok Sabha seats were won by candidates who declared criminal cases in 2024.</h2>
        <p className="lead">Every scratch on this wall is one seat won in 2024. Touch one to see who won it. Counted as people, that is {PEOPLE24.c} of {PEOPLE24.people}, because Rahul Gandhi won two seats. A pending case is not a conviction: 27 seats went to someone who declared a conviction. Most of those declared only fines, often for protests. Seven people had been given prison terms. Courts have since set one aside, and put three others on hold in full or in part.</p>
        <Tally marks={marks} totals={[543, 251, 170, 27]} />
        <Src>ADR, winning candidates, Lok Sabha 2024, from their own sworn affidavits. ADR counts seats, so we do too. Cases are as sworn in 2024 and may have ended since.</Src>
      </section>

      <section className="sec black">
        <h2 className="shout">Five states vote next.</h2>
        <p className="lead">Look at who you have now, before you choose again.</p>
        <NextStates />
        <p style={{ marginTop: 32 }}><a className="btn" href="/next/">Find my assembly seat</a></p>
        <Src>ADR, sitting MLAs, December 2026. Elections are expected in February and March 2027. Dates are not announced yet.</Src>
      </section>

      <section className="sec red-sec">
        <h2 className="shout">Candidates who declared criminal cases won more often in 2024.</h2>
        <div className="odds">
          <div><b>15.3%</b><span>of candidates who declared criminal cases won</span></div>
          <div className="lo"><b>4.4%</b><span>of candidates who declared none won</span></div>
        </div>
        <p className="lead">Of {CAND24.n.toLocaleString("en-IN")} candidates checked in 2024, {CAND24.c.toLocaleString("en-IN")} declared criminal cases. This does not show that the cases helped anyone win.</p>
        <Src>ADR, Lok Sabha 2024, candidates and winners reports. Big parties field more candidates with declared cases and also win more seats, which is part of the gap.</Src>
      </section>

      <section className="sec">
        <h2 className="shout">Declared cases, by party.</h2>
        <p className="lead">White is winners who declared criminal cases. Red is those who declared serious cases by ADR’s definition, such as murder, rape, kidnapping or corruption.</p>
        <PartyBars houses={partyHouses} />
        <p style={{ marginTop: 32 }}><a className="btn" href="/accused/">See it by seat, MP, MLA and MLC</a></p>
      </section>

      <section className="sec black">
        <h2 className="shout">What the declared cases are about.</h2>
        <p className="lead">{riot.riot} MPs declared a case that lists rioting. {riot.att} declared one for attempt to murder, and {riot.corr} one under the corruption law.</p>
        <Charges offences={chargeList} sets={chargeSets} />
        <Src>Our count of people with at least one such case, from ADR’s 2024 annexures. These are the cases sworn in 2024. One of the four murder cases had already ended in an acquittal, which is under appeal. For MPs, our totals for murder, attempt to murder, crimes against women, kidnapping and hate speech match the ones ADR printed. <a href="/accused/#sections">Which sections of law we counted</a>.</Src>
      </section>

      <section className="sec">
        <h2 className="shout">Promise tracker.</h2>
        <p className="score"><span><b>{promises.length}</b> we checked</span><span><b>{kept}</b> fulfilled</span><span><b>{missed}</b> past the deadline or unfulfilled</span><span><b>{rest}</b> partial, in progress or without enough evidence</span></p>
        <Promises rows={lead} />
        <p style={{ marginTop: 32 }}><a className="btn" href="/promises/">All {promises.length} promises, with sources</a></p>
      </section>

      <section className="sec black">
        <span className="huge">₹12,769 crore</span>
        <div className="split" style={{ marginTop: 28 }}>
          <div>
            <h2>in electoral bonds, without donor names</h2>
            <p className="lead">Donors could buy electoral bonds and give them to a party without the public being told who paid. The Supreme Court struck the scheme down in 2024 and ordered the records published.</p>
            <p style={{ marginTop: 28 }}><a className="btn" href="/money/">Who bought them, and who received them</a></p>
          </div>
          <div>
            <ul className="bonds" style={{ marginTop: 0 }}>{bonds.slice(0, 7).map(([k, , v]) => <li key={k}><Chip k={k} /><i style={{ width: `${(v / bonds[0][2]) * 100}%`, background: colour(k) }} /><b>{cr(v)}</b></li>)}</ul>
            <Src>ADR table of bonds cashed, April 2019 to January 2024, from Election Commission data.</Src>
          </div>
        </div>
      </section>

      <section className="sec split">
        <div><span className="huge red">+43%</span><h2>higher declared assets in five years</h2></div>
        <div>
          <p className="lead" style={{ marginTop: 0 }}>324 MPs stood again in 2024. On average each declared ₹21.6 crore in 2019 and ₹30.9 crore in 2024.</p>
          <p style={{ marginTop: 28 }}><a className="btn" href="/politicians/">Look up any MP</a></p>
          <Src>ADR, Lok Sabha 2024, asset comparison of re-contesting MPs. As declared, not adjusted for inflation.</Src>
        </div>
      </section>

      <section className="sec black">
        <h2 className="shout">A pending case is not a conviction.</h2>
        <p className="lead">This record is only worth something if it is fair. In 2024, 27 seats went to someone who declared a conviction. In 16 of them the affidavit lists only fines or a warning, and in two it lists fines with custody until the court rose for the day. In eight it was a prison term. For one we do not hold the punishment. Every report card shows which.</p>
        <p style={{ marginTop: 28 }}><a className="btn" href="/accused/">Read the declared cases</a></p>
      </section>

      <section className="sec red-sec ask">
        <h2 className="shout">Before you vote again, look.</h2>
        <SeatPicker label="Your constituency" />
      </section>

    </>
  );
}
