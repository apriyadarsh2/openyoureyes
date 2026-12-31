import EyeHero from "@/components/EyeHero";
import NextStates from "@/components/NextStates";
import Scoreboard from "@/components/Scoreboard";
import SeatPicker from "@/components/SeatPicker";
import Sworn from "@/components/Sworn";
import { Chip, Src } from "@/components/ui";
import Era, { type Pm } from "@/components/Era";
import { colour, money, people } from "@/lib/data";
import { cr } from "@/lib/fmt";
import { counts, missing, pts, record } from "@/lib/union";

/** [chart, title, how the value reads, link on the record page, the plain story] */
const TILES: [string, string, (v: number) => string, string, string, { bars?: boolean; dots?: boolean; c?: string }][] = [
  ["growth", "Economic growth", (v) => `${v}%`, "growth", "yearly growth of the economy", { bars: true }],
  ["infl", "Price rise", (v) => `${v}%`, "prices", "yearly rise in prices", { bars: true }],
  ["jobs", "Unemployment", (v) => `${v}%`, "jobs", "of people who want work have none", {}],
  ["poverty", "Extreme poverty", (v) => `${v}%`, "poverty", "live on less than $3 a day", { dots: true }],
  ["infant", "Infant deaths", (v) => `${Math.round(v)}`, "infants", "babies in every 1,000 die before one", {}],
  ["riots", "Riots", (v) => v.toLocaleString("en-IN"), "riots", "riot cases registered by police", { bars: true, c: "#ff5a5f" }],
];

export default function Home() {
  const bonds = money.bondsParty, pms = record.pms.map((p) => [...p, colour(p[1])] as Pm), sworn = people.filter((p) => p.e.some((e) => !e.na && e.cases !== undefined)), ever = sworn.filter((p) => p.e.some((e) => e.cases)).length, part = sworn.filter((p) => !p.e.some((e) => e.cases) && p.e.some((e) => e.cases === undefined)).length;
  return (
    <>
      <EyeHero><h1>We voted blind.</h1><p>What India was promised, what it got, and who asked for your vote. Since 1951.</p><a className="btn" href="/here/">Who runs my area?</a></EyeHero>

      <section className="sec">
        <h2 className="shout">India’s record.</h2>
        <p className="lead">Growth, prices, jobs, poverty, riots and scams, year by year. The strip on top shows who was Prime Minister.</p>
        <div className="tiles">{TILES.map(([k, t, f, h, say, o]) => { const p = pts(k), a = p[0], z = p.at(-1)!, yr = (y: number) => (k === "growth" ? `${y}-${String((y + 1) % 100).padStart(2, "0")}` : y); return <div key={k} className="tile"><h3><a href={`/record/#${h}`}>{t}</a></h3><p className="then"><span>{f(a[1])}<small>{yr(a[0])}</small></span><b>{f(z[1])}<small>{yr(z[0])}</small></b></p><p className="small soft">{say}</p><Era pts={p} pms={pms} h={190} dec={0} unit={k === "riots" || k === "infant" ? "" : "%"} fiscal={k === "growth"} label={`${t} since 1951`} {...o} /></div>; })}</div>
        <p style={{ marginTop: 40 }}><a className="btn" href="/record/">See the full record, with scams and corruption</a></p>
        <Src>Economic Survey 2025-26, World Bank and National Crime Records Bureau. Growth for 2025-26 is an estimate. Riot cases are not adjusted for population. A Prime Minister’s name beside a year does not mean they caused it.</Src>
      </section>

      <section className="sec">
        <h2 className="shout">Promises, counted.</h2>
        <p className="lead">We listed what each government promised in its manifesto, and checked every item against public records.</p>
        <Scoreboard rows={counts} link="/promises/" />
        <Src>Our own count, from the original manifestos. “No proof found” means no public record settles it. {missing.length} earlier elections have no score, because we could not find a full copy of the manifesto. <a href="/promises/#rules">How we counted</a>, and <a href="/promises/#others">what others found</a>.</Src>
      </section>

      <section className="sec">
        <h2 className="shout">Who swore they had criminal cases?</h2>
        <p className="lead">From 1951 to 1999, nobody had to tell you. Since a Supreme Court ruling in 2003, candidates must declare their cases on oath. In 2004, 125 of the winners did. In 2024 it was 251.</p>
        <Sworn />
        <div className="odds two"><div><b className="red">{ever}</b><span>people elected to the Lok Sabha since 2009 declared a case at least once</span></div><div className="lo"><b>{sworn.length - ever}</b><span>declared none in the papers we hold</span></div></div>
        <p className="lead">A pending case is an accusation, not a conviction. Some are for protests.</p>
        <p style={{ marginTop: 28 }}><a className="btn" href="/accused/">See what the cases are about</a></p>
        <Src>ADR, winners’ affidavits, counted by seat. The <a href="https://www.adrindia.org/content/record-46-of-indian-mps-face-criminal-cases">2004 figure</a> is ADR’s printed total. It does not say how many of the other 418 papers were checked, so we show them as not known. ADR could check 542 winners in 2014 and 539 in 2019. The count of people comes from the affidavits we hold, from 2009. For {part} of those who declared none, one paper is missing.</Src>
      </section>

      <section className="sec black">
        <h2 className="shout">Five states vote next.</h2>
        <p className="lead">Look at who you have now, before you choose again.</p>
        <NextStates />
        <p style={{ marginTop: 32 }}><a className="btn" href="/next/">Find my assembly seat</a></p>
        <Src>ADR, sitting MLAs, December 2026. Elections are expected in February and March 2027. Dates are not announced yet.</Src>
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

      <section className="sec red-sec ask">
        <h2 className="shout">Before you vote again, look.</h2>
        <SeatPicker label="Your constituency" />
      </section>

    </>
  );
}
