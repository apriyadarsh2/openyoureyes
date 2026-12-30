import type { Metadata } from "next";
import type { ReactNode } from "react";
import Era, { type Pm } from "@/components/Era";
import { Bars, Head, Src } from "@/components/ui";
import { colour } from "@/lib/data";
import { pts, record } from "@/lib/union";
export const metadata: Metadata = { title: "India’s record since 1951", description: "Growth, prices, jobs, poverty, health, riots, corruption and scams in India since 1951, year by year, with the Prime Minister of the time and the source of each figure." };
const pms = record.pms.map((p) => [...p, colour(p[1])] as Pm), WB = (k: string) => `https://data.worldbank.org/indicator/${k}?locations=IN`;
type C = { id: string; k: string; t: string; say: string; src: ReactNode; unit?: string; pre?: string; dec?: number; bars?: boolean; dots?: boolean; fiscal?: boolean; c?: string };
const ES = <a href="https://www.indiabudget.gov.in/economicsurvey/doc/Statistical-Appendix-in-English.pdf">Economic Survey 2025-26, table 1.5</a>;
const G: [string, string, C[]][] = [
  ["economy", "Economy", [
    { id: "growth", k: "growth", t: "Economic growth", say: "How much more the country produced than the year before, after removing price rises. The worst year was 1979-80, at −5.2%. The best was 1988-89, at 10.2%.", unit: "%", bars: true, fiscal: true, src: <>{ES}. Real gross value added, which is GDP before product taxes and subsidies. The last three years are estimates and can change.</> },
    { id: "prices", k: "infl", t: "Price rise", say: "How much more things cost than the year before. Prices rose 28.6% in 1974, the highest on record.", unit: "%", bars: true, src: <a href={WB("FP.CPI.TOTL.ZG")}>World Bank, consumer prices</a> },
    { id: "income", k: "income", t: "Output per person", say: "The size of the economy divided by the number of people, in constant 2015 dollars. It is an average, not what each person earns.", pre: "$", dec: 0, src: <a href={WB("NY.GDP.PCAP.KD")}>World Bank, GDP per person</a> },
    { id: "jobs", k: "jobs", t: "Unemployment", say: "The share of people who want work and have none. The first estimate is for 1991. It does not count people in poor or part-time work.", unit: "%", src: <><a href={WB("SL.UEM.TOTL.ZS")}>World Bank</a>, estimates by the International Labour Organization</> },
    { id: "rupee", k: "usd", t: "Rupees for one dollar", say: "A higher line means a weaker rupee.", pre: "₹", src: <a href={WB("PA.NUS.FCRF")}>World Bank, yearly average</a> },
  ]],
  ["life", "People’s lives", [
    { id: "poverty", k: "poverty", t: "Extreme poverty", say: "People living on less than $3 a day, at 2021 prices. There were surveys in only nine years. The way they were done has changed, so compare with care.", unit: "%", dots: true, src: <a href={WB("SI.POV.DDAY")}>World Bank, poverty</a> },
    { id: "lifespan", k: "life", t: "Length of life", say: "How long a newborn could expect to live. The dip is Covid.", unit: " years", dec: 0, src: <a href={WB("SP.DYN.LE00.IN")}>World Bank, life expectancy</a> },
    { id: "infants", k: "infant", t: "Babies who die before one", say: "Deaths for every 1,000 births.", dec: 0, src: <a href={WB("SP.DYN.IMRT.IN")}>World Bank, infant mortality</a> },
    { id: "literacy", k: "literacy", t: "Adults who can read and write", say: "Aged 15 and over. The figures come from different surveys, so small jumps mean little.", unit: "%", dec: 0, dots: true, src: <a href={WB("SE.ADT.LITR.ZS")}>World Bank, adult literacy</a> },
    { id: "power", k: "power", t: "People with electricity", say: "At least a connection. It does not say how many hours the power stays on.", unit: "%", dec: 0, src: <a href={WB("EG.ELC.ACCS.ZS")}>World Bank, access to electricity</a> },
  ]],
];
export default function Page() {
  const rr = record.series.riotrate, chart = (c: C) => <div key={c.id} id={c.id} className="ind"><h3>{c.t}</h3><p>{c.say}</p><Era pts={pts(c.k)} pms={pms} unit={c.unit} pre={c.pre} dec={c.dec} bars={c.bars} dots={c.dots} fiscal={c.fiscal} c={c.c} label={`${c.t}, by year since 1951`} /><Src>{c.src}</Src></div>;
  return (<>
    <Head t="India’s record"><p className="lead">What happened to the country, year by year since 1951. The strip on top of each chart shows who was Prime Minister. It does not say who caused what: rain, wars, oil prices, the states and earlier governments all matter.</p>
      <nav className="jump" aria-label="On this page">{[["economy", "Economy"], ["life", "People’s lives"], ["riots", "Riots"], ["corruption", "Corruption"], ["scams", "Scams"]].map(([k, t]) => <a key={k} href={`#${k}`}>{t}</a>)}</nav></Head>
    {G.map(([id, t, L]) => <section key={id} id={id} className="sec"><h2>{t}</h2><div className="grid2">{L.map(chart)}</div></section>)}
    <section className="sec" id="riots"><h2>Riots</h2>
      <p className="lead">Police registered 39,260 riot cases in 2023. The highest year was 1981, with 1,10,361.</p>
      <div style={{ marginTop: 36 }}><Era pts={pts("riots")} pms={pms} dec={0} bars h={360} c="#ff5a5f" label="Riot cases registered by police, 1953 to 2023" /></div>
      <p style={{ marginTop: 20 }}>The country has also grown. That is about {rr["1981"]} cases for every lakh people in 1981, and {rr["2023"]} in 2023.</p>
      <Src>National Crime Records Bureau, <a href="https://www.latestlaws.com/wp-content/uploads/2018/07/National-Crime-Record-Bureau-Report-NCRB-2011.pdf">Crime in India 2011, table 1.2</a>, for 1953 to 2011, and the yearly reports up to <a href="https://www.ncrb.mha.gov.in/uploads/files/1CrimeinIndia2023PartI.pdf">Crime in India 2023</a>. A riot case is any violence by a group of five or more, not only communal violence. It counts police cases, not how bad each one was. Rates use World Bank population figures.</Src>
      <h3 style={{ marginTop: 64 }}>Communal and religious riots</h3><p style={{ marginTop: 8 }}>Counted on their own in the police reports for these years.</p>
      <Bars lab={70} rows={pts("communal").map(([y, v]) => ({ t: y, v, d: v, c: "var(--red)" }))} />
      <Src>National Crime Records Bureau, Crime in India 2017, 2018, 2021 and 2023. Groups that count from newspapers report different numbers, and some say the police figures miss events. <a href="/crime/">Riots and crime by state, 2001 to 2012</a>.</Src></section>
    <section className="sec" id="corruption"><h2>Corruption</h2>
      <p className="lead">India scored 39 out of 100 in 2025, and ranked 91st of 182 countries. In 2012 it scored 36. A higher score means cleaner.</p>
      <Bars lab={70} max={100} rows={pts("cpi").map(([y, v]) => ({ t: y, v, d: `${v} of 100` }))} />
      <Src><a href="https://www.transparency.org/en/countries/india">Transparency International, Corruption Perceptions Index</a>. It measures what experts and business people think, not bribes counted. Scores before 2012 used another scale and cannot be compared.</Src>
      <p style={{ marginTop: 28 }}><a className="btn" href="/money/">Follow the money: bonds, parties and assets</a></p></section>
    <section className="sec" id="scams"><h2>Scams</h2>
      <p className="lead">Only cases that a court, a regulator, Parliament or an official inquiry dealt with. We say how each one ended, because some ended in acquittal.</p>
      <ol className="scams">{record.scams.map(([y, t, amt, what, end, src]) => <li key={t}><b className="yr">{y}</b><div><h3>{t}</h3>{amt && <p className="amt">{amt}</p>}<p>{what}</p></div><div><p><b>What came of it.</b> {end}</p><p className="src">{src.map(([n, u], i) => <span key={u + n}>{i > 0 && ". "}<a href={u}>{n}</a></span>)}</p></div></li>)}</ol>
      <p className="note">The year is when it happened or came to light. The list is not complete. The Bihar fodder scam, the stamp paper scam and the 2001 stock market scam are missing because we have not yet read a court record that settles the figures. We name no people here. <a href="/corrections/">Tell us what to add</a>.</p></section>
  </>);
}
