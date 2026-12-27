import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
export const metadata: Metadata = { title: "Copyright and licences", description: "Where the data, maps and fonts on OpenYourEyes come from and the terms that apply to them." };
const L: [string, string, string, string][] = [
  ["Affidavit figures, winners, MLAs, party accounts and bond tables", "Association for Democratic Reforms (ADR), adrindia.org and myneta.info", "https://adrindia.org/content/adr-terms-use", "ADR’s terms allow free use for non-commercial purposes, with credit. They do not allow its material to be passed on, or its site to be read automatically, without its written consent. We are asking ADR whether the data files behind this site are covered. Our daily job does not read ADR’s site, and will not unless ADR agrees in writing. ADR does not endorse this site. We take facts and figures from its reports and do not copy the reports."],
  ["Results, votes, seats and affidavits", "Election Commission of India and state Chief Electoral Officers", "https://www.eci.gov.in", "Public records. We credit the source and link to it."],
  ["National map of Lok Sabha seats", "DataMeet, india_pc_2019_simplified, made by Arun Ganesh", "https://github.com/datameet/maps/tree/master/parliamentary-constituencies", "CC0 1.0. DataMeet’s other seat file, india_pc_2019, has a different licence (CC BY-SA 2.5 India). We compared every shape and use only the CC0 file. We made the shapes simpler and drew the older state borders from them."],
  ["Assembly seat borders, most states", "Bharat Maps, the government’s national map, from a public copy", "https://github.com/ramSeraph/indian_admin_boundaries", "The copy is published as CC0 1.0. Its maker says that the original source is not certain. Our file is the same as the one in its release of assembly constituencies. We made the shapes simpler."],
  ["Assembly seat borders, Telangana, Karnataka, Andhra Pradesh and Delhi", "State government map servers and open data site", "https://data.telangana.gov.in/dataset/telangana-assembly-constituency-shape-files", "Government data, with credit."],
  ["Assembly seat borders, Jammu and Kashmir", "2024_maps_supplement, made by Shijith P. K. from the Chief Electoral Officer’s map and a government map server", "https://github.com/shijithpk/2024_maps_supplement", "The Unlicense, which puts the work in the public domain. We made the shapes simpler."],
  ["Assembly seat borders, Assam", "The Election Commission’s own results map, in a copy converted by saisantoshv3", "https://github.com/saisantoshv3/assemnbly_gis_files", "The copy names no licence, and we have not yet found the Election Commission’s terms for this map. We credit both and made the shapes simpler. On 27 December 2026 we compared all 126 seats with that copy, and they match."],
  ["Local government directory", "Ministry of Panchayati Raj, Government of India, LGD", "https://data.gov.in/catalog/local-government-directory-lgd", "Names, codes and links between places, adapted from reports dated 8 December 2026 via the ramSeraph archive. Our matching of lists is independent of the ministry."],
  ["Member lists", "Parliament, NeVA, state governments, State Election Commissions and eGramSwaraj", "https://sansad.in/ls/members", "Public records, with credit."],
  ["State finances, crime, housing and other reports", "Reserve Bank of India, NCRB, MoSPI, CIC and ministries", "/sources/", "Figures copied from government reports, with credit."],
  ["News reports of court results", "Each newsroom, linked beside the result", "/methodology/#news", "We state the result in our own words and link to the report. We do not copy the article."],
  ["Fonts", "Anek Latin and Anek Devanagari, by The Anek Project Authors", "https://github.com/EkType/Anek", "SIL Open Font License 1.1."],
];
export default function Page() {
  return <Doc t="Copyright and licences" h="/licensing/" lead="This site is not commercial. Facts belong to everyone. The work of collecting them does not always. This is what we use and on what terms." parts={[
    sec("table", "What we use", <div className="tw"><table><thead><tr><th>What</th><th>From</th><th>Terms</th></tr></thead><tbody>{L.map(([a, b, u, c]) => <tr key={a}><td>{a}</td><td><a href={u}>{b}</a></td><td>{c}</td></tr>)}</tbody></table></div>),
    sec("marks", "Party names and symbols", <p>We use party names and a plain colour for each party. We do not use party logos or election symbols.</p>),
    sec("ours", "Our own work", <p>The words, design and code of this site are ours unless this page says otherwise. The code is public to read, but it has no open licence yet, so please ask before you copy it.</p>),
    sec("claim", "If we used your work wrongly", <p>Tell us through the <a href="/corrections/">private form</a> and choose “Copyright or licence”. Say which work, where it appears, and what you would like us to do.</p>),
  ]} />;
}
