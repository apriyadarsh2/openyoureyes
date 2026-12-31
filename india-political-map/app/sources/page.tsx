import wardSources from "@/data/ward-sources.json";
import type { Metadata } from "next";
import { Crumbs, Ld } from "@/components/Ld";
import { Head } from "@/components/ui";
import { cover } from "@/lib/coverage";
import { num } from "@/lib/fmt";
import { SRC_URL } from "@/lib/data";
import { STOOD } from "@/lib/count";
import { emptySeats } from "@/lib/now";
import { NAME, SITE } from "@/lib/site";
export const metadata: Metadata = { title: "Sources, method and gaps", description: "Every source behind OpenYourEyes, how each one was checked, and what is still missing." };
const stood = Object.entries(STOOD).map(([y, [eci, ours]]) => `${num(ours)} of ${num(eci)} for ${y}`).join(", ");
/** [what, document, its address, how we checked it, more documents behind the same row] */
const S: [string, string, string, string, [string, string][]?][] = [
  ["Seats, votes and margins, 1951 to 2004", "Election Commission of India statistical reports, fifteen volumes", "https://www.eci.gov.in", "Candidate votes add up to the printed valid votes in every seat of the ten volumes that print both. For 1991, the 521 winners, 8,668 candidates and 27,52,06,990 valid votes equal the printed national totals."],
  ["Turnout, 1951 to 2024", "ECI Atlas 2024", "https://www.eci.gov.in/EBooks/atlas-2024/files/basic-html/page90.html", ""],
  ["Winners, cases and assets, 2009 to 2024", "ADR reports on Lok Sabha winners, and candidate affidavit data for 2004 to 2019", SRC_URL.adr2024, "Counts of MPs with cases, serious cases and assets above ₹1 crore match ADR's printed totals for 2014, 2019 and 2024.", [["2019 report", SRC_URL.adr2019], ["2014 report", SRC_URL.adr2014]]],
  ["All 2024 candidates and every declared case", "ADR, Lok Sabha 2024, Annexures 1 and 2 (2,330 pages)", "https://adrindia.org/content/analysis-criminal-background-financial-education-gender-and-other-details-candidates-and-3", "8,337 candidates, 1,643 with cases and 98 with convictions, the same as ADR printed. For nine MPs its table gave us fewer cases than its total. We read those nine affidavits on the Election Commission’s portal and added the missing cases. For MPs, murder, attempt to murder, crimes against women, kidnapping and hate speech all match ADR’s lists."],
  ["Convictions set aside or put on hold", "Court records, and the MPs’ own 2024 affidavits", "https://indiankanoon.org/doc/184578107/", "Seven MPs declared a prison term in 2024. Four carry a note on their report card. Later results for the other three are not confirmed by a court record."],
  ["Court results reported since", "News reports, linked beside each result", "/methodology/#news", "Shown only when two separate newsrooms report the same result, or a person has checked it. Claude, an outside AI model, settles the unclear ones. The sworn count is never changed. Every new count gets this check before it goes live, and older counts are checked in turn."],
  ["Candidates in 2009, 2014 and 2019", "Affidavit file for 2004 to 2019, and ADR Annexure II for 2019", "https://www.adrindia.org/sites/default/files/Consolidated_Analysis_report_Phase_1to7_of_Criminal_and_Financial_background_details_of_contesting_candidates_in_LokSabha_2019_elections_English.pdf", "All 543 winners matched by party or declared assets, because namesakes often stand in the same seat. Etah in 2009 is the exception: the file has a namesake but not the winner, Kalyan Singh, so we name him and show no figures."],
  ["4,084 sitting MLA profiles in ADR’s report", "ADR, sitting MLAs, December 2026, and winners reports for the five states voting next, 2022", "https://adrindia.org/content/Analysis-of-Sitting-MLAs-from-28-State-Assemblies-and-3-Union-Territories-of-India-2026", "All 31 state totals match ADR. All 50 MLAs on its murder list and 227 on its attempt to murder list were joined by seat, name and case count."],
  ["Seats that are empty or changed hands", "News reports, court orders and assembly notices, linked beside each seat", "/mlas/", `ADR’s report is a snapshot. We checked each change since then one by one. ${emptySeats} assembly seats are empty now. If the assembly’s own site names a new member, that name is shown.`],
  ["Who represents you today", "Parliament’s member lists; NeVA, the legislatures’ own portal; and state government sites", "https://sansad.in/ls/members", "All 543 Lok Sabha seats matched. An MP elected after 2024 is never given the previous MP’s record. " + `${cover.cmTwo} of ${cover.cm} Chief Ministers are named by a state government site or a second official page. ${cover.cmOne} ${cover.cm - cover.cmTwo === 1 ? "is" : "are"} named by the legislature’s site alone.`],
  ["Candidates for 2027", "Election Commission affidavit portal", "https://affidavit.eci.gov.in", "Appears once nominations open. Names reported by parties or the press are not used."],
  ["Sworn papers read directly", "Affidavits on the Telangana Chief Electoral Officer’s site", "https://ceotelangana.nic.in", "Seven Rajya Sabha members and four council members, each checked against the scanned page."],
  ["Assembly seats", "Election Commission, list of 4,123 seats and the Lok Sabha seat each belongs to", "https://voters.eci.gov.in", "Where a state assembly keeps its own member list up to date, it names the same MLA we do in all but " + `${cover.seatDiff} seats. Those ${cover.seatDiff} carry a note.`],
  ["Assembly borders in four states", "Chief Electoral Officer, Telangana; Karnataka, Andhra Pradesh and Delhi government map servers", "https://data.telangana.gov.in/dataset/telangana-assembly-constituency-shape-files", "588 seats. We show your MLA straight away."],
  ["Assembly borders elsewhere", "The government’s national map (Bharat Maps), from a public copy made in 2023, except Assam and Jammu and Kashmir, whose seats were redrawn later", "https://github.com/ramSeraph/indian_admin_boundaries", "Not exact. Against the four official maps it picks the right seat for 70% to 95% of places, and almost every mistake is near a border. So within 3 km of a border we ask you to choose.", [["Assam: the Election Commission’s results map, converted by saisantoshv3", "https://github.com/saisantoshv3/assemnbly_gis_files"], ["Jammu and Kashmir: map by Shijith P. K.", "https://github.com/shijithpk/2024_maps_supplement"], ["Terms for each map", "/licensing/"]]],
  ["State council members", "NeVA for Bihar, Uttar Pradesh and Andhra Pradesh; the Karnataka council’s own list of 12 November 2026; official results, term list and agenda for Maharashtra; the Telangana government", "https://kla.kar.nic.in/council/members/memberslist.htm", "Karnataka’s 70 members match the council’s party totals. In Maharashtra we show 54 of 78 seats, because no official paper names who holds the rest."],
  ["Council members’ cases", "Sworn affidavits on each state’s Chief Electoral Officer site, read by machine", "https://ceoandhra.nic.in", "Shown only if two separate reads agree, the total matches the list of cases, and the member’s own name is on the paper. Nominated members file no affidavit."],
  ["Places and ward codes", "Ministry of Panchayati Raj, Local Government Directory, 8 December 2026", "/places/#coverage", "We verified the dated files against the archive checksums. Ward codes describe the directory snapshot. Election boundaries and numbers can differ."],
  ["Lok Sabha seats in 2024", "Election Commission of India, Gazette of 6 June 2024", "https://elections24.eci.gov.in/docs/50qq4HbUXP.pdf", "We checked the names, numbers and reservations of 543 seats. Historical maps retain older boundaries."],
  ["Additional assembly names", "State gazettes, election results and government lists, linked in My area", "/here/", "Where ADR has no profile, a dated election result or government listing is shown separately. No asset or case totals are inferred."],
  ["Chennai wards", "Greater Chennai Corporation, councillors", "https://chennaicorporation.gov.in/gcc/council/council-address/", "192 named wards on 27 December 2026. The list marks four wards as vacant (59, 122, 146 and 165) and has no entry that we could find for four more (5, 74, 169 and 189)."],
  ["Town and city ward members", "State Election Commissions of Andhra Pradesh, Assam, Bihar, Delhi, Goa, Gujarat, Haryana, Himachal Pradesh, Kerala, Maharashtra, Odisha, Punjab, Telangana, Tripura, Uttar Pradesh and Uttarakhand; the Tamil Nadu Government Gazette; Aizawl Municipal Corporation", "https://sec.bihar.gov.in/WinningCandidates.aspx", "Only the latest general election of each town, with by-elections where the same source lists them. For Delhi, twelve wards carry the by-election result of November 2025. Delhi’s wards and some Gujarati, Marathi and Haryana pages were read from the page image. Phone numbers, addresses, ages and relatives’ names printed there are not copied."],
  ["Village members", "eGramSwaraj, Ministry of Panchayati Raj", "https://egramswaraj.gov.in/ElectedRepresentativeReportVp.do", "Coverage varies by district. Only lists with usable names appear. Officials, filler text and members marked as dead are left out. eGramSwaraj prints no election dates."],
  ["Promises of Union governments", "Congress manifesto 2004; BJP manifestos 2014, 2019 and 2024", "/promises/#rules", "Where we found proof, the promise links to a Parliament reply, audit report, court order or survey, and we checked that the figure we quote is in that document. Where we found none, it says so and gives the day we last searched.", [["Audit India, used to find documents on BJP promises", "https://auditindia.org/en/promises/"]]],
  ["Growth, 1951-52 to 2025-26", "Economic Survey 2025-26, Statistical Appendix, table 1.5", "https://www.indiabudget.gov.in/economicsurvey/doc/Statistical-Appendix-in-English.pdf", "All 75 years were read from the table. The last three are estimates."],
  ["Prices, jobs, income, poverty and health", "World Bank, World Development Indicators", "https://data.worldbank.org/country/india", "Taken from the World Bank’s own data service on 30 December 2026."],
  ["Riots, 1953 to 2023", "National Crime Records Bureau, Crime in India, seven editions", "https://www.ncrb.mha.gov.in/crime-in-india.html", "All 71 years. Where two editions give the same year, the later one is used.", [["2011 edition, for 1953 to 2011", "https://www.latestlaws.com/wp-content/uploads/2018/07/National-Crime-Record-Bureau-Report-NCRB-2011.pdf"], ["2023 edition", "https://www.ncrb.mha.gov.in/uploads/files/1CrimeinIndia2023PartI.pdf"]]],
  ["Corruption index, 2012 to 2025", "Transparency International", "https://www.transparency.org/en/countries/india", ""],
  ["Scams", "Court judgments, Parliament replies and debates", "/record/#scams", "Each one links to its document."],
  ["Winners who declared cases in 2004", "ADR, printed total", "https://www.adrindia.org/content/record-46-of-indian-mps-face-criminal-cases", "125 winners, or 23%. We do not hold the names."],
  ["Attendance and questions", "ADR, performance of MPs in the 16th and 17th Lok Sabha", "https://adrindia.org/sites/default/files/Lok_Sabha_MPs_Performance_2019-2024_FinalVer_English.pdf", `${cover.perf[2019]} of 559 and ${cover.perf[2014]} of 518 members were matched by name.`, [["16th Lok Sabha report", "https://adrindia.org/content/16th-lok-sabha-analysis-performance-mps"]]],
  ["Rajya Sabha", "ADR, sitting Rajya Sabha MPs, March 2026", "https://www.adrindia.org/sites/default/files/Analysis_of_Criminal_Background_Financial_Education_Gender_and_other_details_of_Sitting_Rajya_Sabha_MPs_March2026_Eng_0.pdf", "Matches ADR's 73 with cases and 36 serious, plus one corrected from the affidavit. Case numbers for 23 members were lowered to the cases ADR actually lists."],
  ["Party income and spending", "ADR analyses of audited accounts, 2015-16 to 2024-25", "https://adrindia.org/content/Analysis-of-income-and-expenditure-of-National-Parties-FY-2024-25", "Party figures add up to the printed income total in all ten years.", [["Regional parties, 2024-25", "https://adrindia.org/content/Analysis-of-Income-and-Expenditure-Regional-Parties-FY-2024-25"], ["Reports for earlier years", "https://adrindia.org/ppw-combined-reports"]]],
  ["Electoral bonds, by party", "ADR table of bonds encashed", "https://www.adrindia.org/sites/default/files/Part_1_Party-wise_EBs_Encashed.pdf", "Adds up to 20,421 bonds and ₹12,769.09 crore."],
  ["Electoral bonds, by buyer", "ADR table of donors", "https://www.adrindia.org/sites/default/files/Part_3_Donor-wise_EBs_details_Final.pdf", "We hold the 25 largest buyers only, not every buyer."],
  ["State debt and spending", "Reserve Bank of India, State Finances, Statements 19, 20, 26 and 27", "https://www.rbi.org.in", ""],
  ["State income", "State GDP workbooks dated 15 April 2026", "https://www.mospi.gov.in", ""],
  ["Crime, 2001 to 2012", "National Crime Records Bureau district tables", "https://ncrb.gov.in", "District figures add up to the state totals."],
  ["Right to information", "Central Information Commission, Annual Report 2023-24", "https://cic.gov.in", ""],
  ["Rural housing", "Ministry of Rural Development, PMAY-G", "https://pmayg.nic.in", "States add up to the printed target of 4,14,53,959."],
  ["MPLADS limits", "Ministry of Statistics, MPLADS allocation list", "https://www.mplads.gov.in", "543 rows add up to ₹8,248.40 crore."],
  ["Map", "DataMeet, india_pc_2019_simplified, by Arun Ganesh, CC0", "https://github.com/datameet/maps/tree/master/parliamentary-constituencies", "All 543 shapes come from this file. The outline was compared with a Survey of India outline. Older state borders are drawn from today’s constituency shapes, so they are close, not exact."],
];
const G = [
  "By-elections before 2024 are missing. For 1991 we show the 521 seats that voted in May and June. Punjab voted in February 1992, and that vote is not added.",
  `Our candidate lists are a little short of the Election Commission’s count: ${stood}.`,
  `${num(cover.paired)} towns lead to one of our ${num(cover.lists)} election lists. ${num(cover.openLists)} lists wait, because more than one place fits or the directory has no such town. ${num(cover.noList)} towns are in areas where we have no list at all. In ${num(cover.uneven)} linked towns the list and the directory have a different number of wards.`,
  "Cases are shown as sworn at each election. Results reported since then are added beside them when two newsrooms agree, but we cannot follow every case, so some that have ended are not marked.",
  "Politicians who lost a seat after a conviction are not listed. Our list rested on news reports, so we removed it until each court order is found.",
  "ADR is a citizens’ group, not a government body. It copies its figures from the affidavits candidates file with the Election Commission.",
  "National constituency borders come from volunteers at DataMeet, because we found no open government file.",
  "The affidavit file for 2009 covers 520 of 543 winners. Headline figures for that year use ADR's printed totals.",
  "ADR could not analyse five winners: Jamshedpur in 2014, and Akbarpur, Sasaram, Virudhunagar and Vellore in 2019.",
  "The national map uses 2019 shapes for the redrawn seats in Assam and Jammu and Kashmir. In the assembly maps, 20 seats in Gujarat and 4 in Madhya Pradesh share outlines. Sikkim’s Sangha has no separate geographic shape. All are selectable by name.",
  "Seats before 2009 are matched by name. Where no name matches, the map shows the leading party of the state at that time, in a darker shade.",
  "Votes for each candidate are not loaded for 2009 to 2024, so the comparison page cannot show them.",
  `State councils: we hold ${num(cover.mlc)} members and could read the sworn paper of ${num(cover.mlcRead)}. By state: ${cover.mlcStates}.`,
  `Municipal lists contain ${num(cover.towns)} records across ${cover.townStates} states and UTs. eGramSwaraj lists contain ${num(cover.villages)} records across ${cover.villageStates}. Kerala’s ${num(cover.kerala)} separate gram panchayat ward records may overlap with eGramSwaraj.`,
  `Court results: ${cover.results} people carry a later result, last updated on ${cover.news}. ${cover.checked ? `${num(cover.checked)} people have a dated check against the news.` : "Dates of the news check for each person are not published yet."}`,
  cover.filed ? `${num(cover.filed)} people have filed for the 2027 assembly elections. We have read ${num(cover.filedRead)} of their affidavits.` : "Nobody had filed for the 2027 assembly elections when this page was built. The record shown is from the last election.",
  "Outside the five states that vote next, ADR names MLAs only for murder, attempt to murder and rape charges.",
  "People are linked across elections by name, seat and ADR's lists of re-elected MPs. Pairs with the same name are checked one by one before each release.",
  "Crime by state stops at 2012. The national count of riots runs to 2023.",
  "Promises are counted for the Union governments elected in 2004, 2014, 2019 and 2024. For 14 other elections we found no full public copy of the manifesto.",
  "The list of scams is not complete. The Bihar fodder scam, the stamp paper scam and the 2001 stock market scam are still to be added.",
  "CAG reports are listed by title for the years in our collection. Their findings are not covered yet, and neither are past state assembly results.",
];
export default function Page() {
  return (
    <>
      <Crumbs t={[["Sources and gaps", "/sources/"]]} />
      <Ld d={{ "@type": "Dataset", name: "Lok Sabha winners and their election affidavits, 2009 to 2024", description: "Winners of the 2009, 2014, 2019 and 2024 Lok Sabha elections, by seat, party and year, with links to the source reports.", url: `${SITE}/sources/`, creator: { "@type": "Organization", name: NAME, url: `${SITE}/` }, isAccessibleForFree: true, temporalCoverage: "2009/2024", spatialCoverage: "India", isBasedOn: ["https://adrindia.org", "https://www.eci.gov.in"] }} />
      <Head t="Sources and gaps"><p className="lead">Where every number comes from, how it was checked, and what is still missing. See <a href="/places/#coverage">coverage by state</a> and <a href="/places/#members">gaps in local member lists</a>.</p></Head>
      <div className="w" style={{ paddingBottom: 72 }}><div className="tw" style={{ marginTop: 0 }}><table><thead><tr><th>Data</th><th>Document</th><th>Check</th></tr></thead><tbody>{S.map(([a, b, u, c, more = []]) => <tr key={a}><td>{a}</td><td><a href={u}>{b}</a>{more.map(([t, v]) => <span key={v} className="small" style={{ display: "block", marginTop: 6 }}><a href={v}>{t}</a></span>)}</td><td className="small">{c || <span className="soft">Copied as printed</span>}</td></tr>)}</tbody></table></div></div>
      <section className="sec split"><h2>Municipal results in the Northeast</h2>
        <div>{Object.entries(wardSources).map(([key,refs])=><div id={key+"-wards"} style={{scrollMarginTop:90, marginBottom:32}} key={key}>
          <h3>{key==="nagaland"?"Nagaland":"Sikkim"}</h3>
          <p>{key==="nagaland"?"Some 2024 returns name parties without ward winners. We included only confirmed name and ward pairs and updated four wards from later results.":"The 2026 returns use 21 ward numbers in Gangtok. The LGD snapshot contains 19. The returns confirm winners for all except ward 17."}</p>
          {refs.map(([title,url])=><p key={url} style={{marginTop:9}}><a href={url}>{title}</a></p>)}
        </div>)}</div>
      </section>
      <section className="sec split"><h2>What is missing</h2><ul>{G.map((g) => <li key={g} style={{ padding: "14px 0", borderBottom: "1px solid var(--line)" }}>{g}</li>)}</ul></section>
      <section className="sec split"><h2>How to read it</h2><div style={{ display: "grid", gap: 18 }}>
        <p><b>Declared cases</b> are those a candidate listed in their own sworn affidavit. ADR’s totals can include convictions as well as pending cases. A pending case is an accusation, and some may have ended since. Nobody here is called a criminal.</p>
        <p><b>Serious cases</b> follow ADR&rsquo;s definition, which covers offences with a maximum sentence of five years or more, non-bailable offences, and crimes such as murder, rape, assault and kidnapping.</p>
        <p><b>Declared assets</b> usually include the spouse and dependants. They are in the rupees of that year.</p>
        <p><b>No ratings.</b> The site does not rate or recommend any person or party, and does not rank parties by criminal cases. Promise percentages are plain counts, with every item shown.</p></div></section>
      <section className="sec split" id="corrections"><h2>Report a mistake</h2><div><p className="lead" style={{ marginTop: 0 }}>If a number about you, or anyone, is wrong, tell us in private. You do not need an account. You get a reference number and a reply with reasons.</p><p style={{ marginTop: 24 }}><a className="btn" href="/corrections/#form">Ask for a correction</a></p></div></section>
    </>
  );
}
