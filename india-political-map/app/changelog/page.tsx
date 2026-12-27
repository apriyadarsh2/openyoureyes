import type { Metadata } from "next";
import Doc, { sec } from "@/components/Doc";
export const metadata: Metadata = { title: "What changed", description: "Changes to how OpenYourEyes works, its rules and its words." };
export default function Page() {
  return <Doc t="What changed" h="/changelog/" date={false} lead={<>Changes to our rules, our words and how the site works. Corrections to a person’s record are on the <a href="/corrections/#log">corrections page</a>.</>} parts={[
    sec("2026-12-27", "27 December 2026", <ul>
      <li>Search results now show each seat with the years it was won. Before this, 82 people who had changed seat or party were shown with only the latest one beside all their years.</li>
      <li>The home page now counts seats, not people: 251 of 543 seats. One person won two seats in 2024.</li>
      <li>Report cards use neutral words, and say which election the affidavit is from and when we last checked for court results.</li>
      <li>Promise labels changed. “Broken” is now “Deadline missed” or “Unfulfilled”.</li>
      <li>A person now approves every new case count above zero, and every change to a conviction.</li>
      <li>The site moved from Netlify to Vercel. Messages from the private form now reach us by email, through Resend.</li>
      <li>Corrections can be sent in private. You no longer need a GitHub account.</li>
      <li>Narendra Modi, Manish Tewari and Dinesh Chandra Yadav each had two records. They are now one.</li>
      <li>Pages now say when a person stood in two constituencies at the same election.</li>
      <li>No outside AI service reads affidavits any more.</li>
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
