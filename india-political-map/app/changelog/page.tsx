import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
export const metadata: Metadata = { title: "What changed", description: "Changes to how OpenYourEyes works, its rules and its words." };
export default function Page() {
  return <Doc t="What changed" h="/changelog/" date={false} lead={<>Changes to our rules, our words and how the site works. Corrections to a person’s record are on the <a href="/corrections/#log">corrections page</a>.</>} parts={[
    sec("2027-01-01", "1 January 2027", <ul>
      <li><a href="/mlas/">The MLA page</a> and <a href="/here/">My area</a> now show the sworn cases of 19 sitting MLAs who are not in ADR’s report. Claude, an outside AI model by Anthropic, read their papers, and the publisher approved every count above zero. Two of them also show what a court decided later. <a href="/ai-policy/#read">More</a>.</li>
      <li>Madhya Pradesh now shows the councillors of all 413 towns, 7,653 people and the mayors of the 16 cities. Before this, it showed Indore only. The state commission publishes no list of names, so a computer and Claude, an outside AI model by Anthropic, read them from scanned state gazettes. The number of wards and of winners for each party agrees with the commission’s published totals where we could find them. 25 seats that were empty in August 2026 show no name.</li>
      <li>Jharkhand’s towns now show their mayor or chairperson and the deputy, 96 people in 48 towns, from the state commission’s 2026 report. The report does not name the ward councillors.</li>
      <li>We added the councillors of Chandigarh, which voted on 23 December 2026, and Port Blair.</li>
      <li>The papers for Jharkhand, Chandigarh and Port Blair are pictures. Claude, an outside AI model by Anthropic, read the names from them. We compared Jharkhand and Port Blair with a separate text reader, and Chandigarh with a newspaper’s list.</li>
      <li><a href="/here/">My area</a> now says why there are no village members for Uttar Pradesh, Tamil Nadu, and Jammu and Kashmir: the councils’ terms are over. It links to a report for each.</li>
    </ul>),
    sec("2026-12-31", "31 December 2026", <ul>
      <li>Claude, an outside AI model by Anthropic, may now also settle reported convictions, and convictions that a court paused or set aside. Before this, a person approved each one. It needs two separate newsrooms and the day of the order. <a href="/ai-policy/#news">More</a>.</li>
      <li>An unknown count is never shown as zero. The comparison page, the 2004 chart and the report cards say so when we do not hold a figure.</li>
      <li>Search, the MLA page, My area and the seat pages now read one record of who holds a seat today, so they cannot disagree.</li>
      <li>1991 is no longer blank. We added the 521 seats that voted that May and June, from the Election Commission’s own report.</li>
      <li><a href="/places/">The local directory</a> now leads to an election list for 2,929 towns. It was 1,634. Lists in Hindi, Marathi and other scripts now meet the English names, and you can search in either.</li>
      <li>A village, town or council in the directory has its own address, so you can share it. A village page loads one district, not the whole state.</li>
      <li>Each promise that rests on a reply in Parliament now links to that exact reply. Where we found no source, it gives the day we last searched.</li>
      <li>The maps of Lok Sabha seats work with the arrow keys. If a list or a map does not load, you can try again without leaving the page.</li>
      <li>We now say that the publisher has not checked every promise label. Before this, we said that the publisher reviews them.</li>
    </ul>),
    sec("2026-12-30", "30 December 2026", <ul>
      <li><a href="/record/">India’s record</a> is new: growth, prices, jobs, poverty, health, riots, corruption and scams since 1951, with the Prime Minister of the time.</li>
      <li>The <a href="/promises/">promise tracker</a> now counts whole manifestos of four Union governments. It replaces 13 promises that we had picked by hand.</li>
      <li>We no longer compare or rank parties by criminal cases, on any page. We show how many people declared a case and how many did not.</li>
      <li>Claude, an outside AI model by Anthropic, now checks open questions about court results that went in a person’s favour. It could not approve a case count or anything about a conviction on that day. <a href="/ai-policy/#news">More</a>.</li>
    </ul>),
    sec("2026-12-27", "27 December 2026", <ul>
      <li><a href="/places/">The local directory</a> lists villages, councils and wards by government code. The coverage table distinguishes places from member records.</li>
      <li>My area now includes all union territories and Jubilee Hills. We added assembly source links and 192 Chennai councillor names and municipal results in Sikkim and Nagaland, and separated Kerala’s gram panchayat records from town totals.</li>
      <li>Lok Sabha seat names, numbers and reservations follow the 2024 election gazette. Older names remain searchable.</li>
      <li>New data stays on our own computer until it is published. Before this, it could be seen on GitHub a few days earlier.</li>
      <li>We are told if a message from the private form does not reach us.</li>
      <li>The form refuses a PDF that holds a program or another file.</li>
      <li>For candidates who lost, we no longer say “Fined” as a fact when we have not read the affidavit.</li>
      <li>We now say that a count of declared cases can include convictions as well as pending cases. Before this, some pages said that all of them were pending.</li>
      <li>If our list of cases is shorter than ADR’s total, the report card says so.</li>
      <li>The correction form no longer cuts long messages. It tells you what is too long and sends nothing until you shorten it.</li>
      <li>“Forget my area” removes the seat, ward or village that your device remembers. The privacy policy now names everything that is stored on your device.</li>
      <li>Each release now stops if two pages disagree about a person’s record.</li>
      <li>Search results now show each seat with the years it was won. Before this, 82 people who had changed seat or party were shown with only the latest one beside all their years.</li>
      <li>The home page now counts seats, not people: 251 of 543 seats. One person won two seats in 2024.</li>
      <li>Report cards use neutral words, and say which election the affidavit is from and when we last checked for court results.</li>
      <li>Promise labels changed. “Broken” is now “Deadline missed” or “Unfulfilled”.</li>
      <li>A person now approves every new case count above zero, and every change to a conviction.</li>
      <li>The site moved from Netlify to Vercel. Messages from the private form now reach us by email, through Resend.</li>
      <li>Corrections can be sent in private. You no longer need a GitHub account.</li>
      <li>Narendra Modi, Manish Tewari and Dinesh Chandra Yadav each had two records. They are now one.</li>
      <li>Pages now say when a person stood in two constituencies at the same election.</li>
      <li>No outside AI service reads affidavits in our daily work any more. One read the public affidavits of eleven MPs on this day, to complete nine report cards and check two. <a href="/ai-policy/#data">More</a>.</li>
      <li>We now say how long we keep messages sent to us, and delete them after that.</li>
      <li>Links to ADR on the sources page now open the report itself, not its home page.</li>
      <li>The licences page now names the maker and the terms of the Jammu and Kashmir seat map, and says what we still do not know about the Assam one.</li>
      <li>Shared links to a politician, a seat or a state show a picture with the name.</li>
      <li>The film is no longer on the site.</li>
      <li>New pages: about, privacy, terms, disclaimer, grievance, contact, editorial policy, licences, corrections, funding, AI, election period, accessibility, methodology and questions.</li>
      <li>You can search in Indian scripts.</li>
    </ul>),
  ]} />;
}
