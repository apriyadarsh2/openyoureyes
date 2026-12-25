import type { Metadata } from "next";
import Compare from "@/components/Compare";
import { Head } from "@/components/ui";
import { compareProps } from "@/lib/props";
export const metadata: Metadata = { title: "Compare the candidates", description: "Choose your constituency and put the candidates side by side: criminal cases, convictions, assets, debts and education, as they swore themselves." };
export default function Page() {
  return (<>
    <Head t="Don’t vote blind."><p className="lead">Choose your constituency. See everyone who asked for your vote, side by side, before you give it again.</p></Head>
    <div className="w" style={{ paddingBottom: 96 }}><Compare {...compareProps} />
      <p className="note">This covers the last four Lok Sabha elections, 2009 to 2024. Voting in Punjab, Uttar Pradesh, Uttarakhand, Goa or Manipur? <a href="/next/">See your assembly seat for 2027</a>.</p></div>
  </>);
}
