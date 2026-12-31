import type { Metadata } from "next";
import { Head, Src } from "@/components/ui";
import Places from "@/components/Places";
import { areas, exceptions, total } from "@/lib/places";
import { num } from "@/lib/fmt";
import { emptySeats } from "@/lib/now";
export const metadata: Metadata = {
  title: "Districts, villages, panchayats and wards",
  description: "Find an Indian village, district, local body or ward by name or LGD code. Check which member lists are available in each state and union territory."
};
const show = (v:number) => v ? num(v) : "—";
export default function Page() {
  return <>
    <Head t="Find your area">
      <p className="lead">Look up a village, panchayat or ward across all 28 states and 8 union territories. Choose a place to see its government code and the member lists we found.</p>
    </Head>
    <section className="w place" aria-label="Local government directory">
      <Places areas={areas} />
      <p className="small soft">Place names and codes come from the Local Government Directory (LGD) on 8 December 2026. Elections can change ward numbers and boundaries. <a href="#coverage">Check coverage by state</a>.</p>
    </section>
    <section className="sec" id="coverage">
      <h2>Which areas are listed?</h2>
      <p className="lead">{num(total(s=>s.districts))} districts, {num(total(s=>s.subdistricts))} subdistricts and {num(total(s=>s.villages))} village records. A village may be urban, rural, uninhabited or linked to multiple councils.</p>
      <p className="lead"><a href="/data/places/coverage.csv" download>Download state totals (CSV)</a> · <a href="#members">Check gaps in member lists</a></p>
      <div className="tw" tabIndex={0} role="region" aria-label="Directory counts by state">
        <table><thead><tr><th>State or UT</th>{["Lok Sabha","Assembly","Districts","Villages","Gram panchayats","Panchayat wards","Urban bodies","Urban wards"].map(t=><th className="n" key={t}>{t}</th>)}</tr></thead>
          <tbody>{areas.map(s=><tr key={s.key}><th scope="row"><a href={`/places/?state=${s.key}`}>{s.name}</a></th>{[s.pc,s.ac,s.districts,s.villages,s.gps,s.priWards,s.towns,s.urbanWards].map((v,i)=><td key={i} className="n">{show(v)}</td>)}</tr>)}</tbody>
          <tfoot><tr><th>India</th>{[total(s=>s.pc),total(s=>s.ac),total(s=>s.districts),total(s=>s.villages),total(s=>s.gps),total(s=>s.priWards),total(s=>s.towns),total(s=>s.urbanWards)].map((v,i)=><td key={i} className="n"><b>{num(v)}</b></td>)}</tr></tfoot>
        </table>
      </div>
      <Src>Ministry of Panchayati Raj, <a href="https://lgdirectory.gov.in/">Local Government Directory</a> via <a href="https://ramseraph.github.io/opendata/lgd/">ramSeraph’s public archive</a>, release checked 27 December 2026. <a href="/data/places/sources.json">Report dates and file checksums</a>. Electoral seats use the <a href="https://www.eci.gov.in/term-of-the-houses">Election Commission</a>. A dash indicates no records in that category. Five UTs have no legislative assembly.</Src>
      <p className="src">Panchayat wards cover village, intermediate and district levels. The directory also includes {num(total(s=>s.traditional))} traditional bodies. {num(total(s=>s.noWards))} urban bodies have no linked wards. We excluded eight ward entries each for Ramgarh and Delhi Cantonment Board because their body codes are absent from the LGD master list. Delhi’s older three corporations remain here as directory records. Use <a href="/here/?state=delhi">My area</a> for the 250 elected municipal wards.</p>
    </section>
    <section className="sec" id="members">
      <h2>Where are names missing?</h2>
      <p className="lead">We have town member lists in {areas.filter(s=>s.municipalLists).length} states and UTs and eGramSwaraj lists in {areas.filter(s=>s.gpLists).length}. A dash means we have no list from that source. It does not mean the office is vacant.</p>
      <p className="lead">{num(total(s=>s.paired))} of {num(total(s=>s.towns))} urban bodies lead to an election list. Of the rest, {num(total(s=>s.municipalLists?0:s.towns))} are in areas where we have no list at all, and {num(total(s=>s.municipalLists?s.towns-s.paired:0))} are in areas where we have some. {num(total(s=>s.openLists))} lists wait for a safe match.</p>
      <div className="tw" tabIndex={0} role="region" aria-label="Member list coverage">
        <table><thead><tr><th>State or UT</th>{["Towns with lists","Municipal records","Urban bodies without a linked list","Panchayats with eGram lists","eGram records","Gram panchayats without a linked eGram list","Assembly profiles","Vacant in ADR’s report","Other assembly seats"].map(t=><th className="n" key={t}>{t}</th>)}</tr></thead>
          <tbody>{areas.map(s=><tr key={s.key}><th scope="row"><a href={`/here/?state=${s.key}`}>{s.name}</a></th>{[s.municipalLists,s.municipalRows,s.towns-s.paired,s.gpLists,s.gpRows,s.gps-s.links,s.profiles,s.vacancies,s.ac-s.profiles-s.vacancies].map((v,i)=><td key={i} className="n">{show(v)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <details style={{marginTop:24}}>
        <summary style={{cursor:"pointer"}}><b>Assembly seats with missing profiles, vacancies or map gaps</b></summary>
        <p className="small soft">{num(emptySeats)} assembly seats are empty now by our own check, more than ADR’s report shows. Open a seat to see when it fell empty and who reported it.</p>
        <p className="small soft">Some seats share a single map outline. Select the constituency by name below. A missing profile means we have no affidavit on file. The source may still name the winner.</p>
        <div className="tw"><table><thead><tr><th>State</th><th>Assembly seat</th><th>Coverage issue</th></tr></thead>
        <tbody>{exceptions.map(([k,id,n,st,profile,map])=><tr key={k+"/"+id}><td>{st}</td><td><a href={`/here/?state=${k}&seat=${id}`}>{n}</a></td><td>{[profile,map].filter(Boolean).join(" · ")}</td></tr>)}</tbody></table></div>
      </details>
      <p className="src">The municipal column counts published records including mayors and chairs. Some wards elect several people. Kerala’s State Election Commission also lists {num(total(s=>s.keralaGpRows))} ward records in {num(total(s=>s.keralaGpLists))} gram panchayats. We keep these separate because the same people can appear on eGramSwaraj. Other assembly seats have no ADR profile or vacancy in the snapshot. <a href="/sources/">Read the sources and limitations</a>.</p>
      <p className="src">Town lists are linked by a unique council name in English or the local script within the state. Where the spelling or the script differs, we compared the district, the sound of the name and the number of wards, and <a href="https://github.com/apriyadarsh2/openyoureyes/blob/master/india-political-map/data/town-aliases.json">wrote each decision down</a>. In {num(total(s=>s.uneven))} linked towns the list and the directory have a different number of wards, and the page says so. Gram panchayats are linked by district panchayat code, block and name. Spelling, boundary and date differences can prevent a match. Each list keeps its own ward numbers. If a match is missing, try <a href="/here/">My area</a> or <a href="/corrections/">send a correction</a>.</p>
    </section>
  </>;
}
