import type { Metadata, Viewport } from "next";
import { SiteLd } from "@/components/Ld";
import Nav from "@/components/Nav";
import { EMAIL, NAME, OG, SITE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  // Set SITE_URL to build for another address.
  metadataBase: new URL(SITE),
  openGraph: OG,
  alternates: { canonical: "./" },
  twitter: { card: "summary_large_image" },
  title: { default: "OpenYourEyes | India’s political record since 1951", template: "%s | OpenYourEyes" },
  description: "What India was promised and what it got since 1951: growth, prices, jobs, riots, scams, manifesto promises, and what candidates swore about themselves. With sources.",
};
export const viewport: Viewport = { themeColor: "#000000" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SiteLd />
        <Nav />
        <main id="main">{children}</main>
        <footer className="foot">
          <h2>Check it yourself.</h2>
          <p style={{ marginTop: 20 }}>The figures here come from public records: Election Commission reports, candidates&rsquo; own sworn affidavits as compiled by ADR, the Reserve Bank of India, the Central Information Commission and ministry reports, the World Bank and the National Crime Records Bureau. Each page names the document it used.</p>
          <p style={{ marginTop: 14 }}>A pending case is an accusation, not a conviction. A count of declared cases can include both pending cases and convictions. It is shown as sworn at that election, and later court orders may have changed it. Asset figures are what candidates declared and are not adjusted for inflation. This site rates no person and backs no party. <a href="/disclaimer/">Read the full disclaimer</a>.</p>
          <nav aria-label="More pages">
            <a href="/elections/">Past elections</a><a href="/parties/">Parties</a><a href="/states/">States</a><a href="/places/">Villages and wards</a><a href="/watchdogs/">Watchdogs</a><a href="/schemes/">Schemes</a><a href="/crime/">Riots and crime</a><a href="/rajya-sabha/">Rajya Sabha</a><a href="/sources/">Sources and gaps</a>
          </nav>
          <nav aria-label="About this site">
            <a href="/about/">About us</a><a href="/contact/">Contact</a><a href="/corrections/">Corrections</a><a href="/grievance/">Grievance redressal</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/disclaimer/">Disclaimer</a><a href="/editorial-policy/">Editorial policy</a><a href="/funding/">Who pays</a><a href="/licensing/">Copyright and licences</a><a href="/ai-policy/">How we use AI</a><a href="/election-policy/">Election period</a><a href="/methodology/">Methodology</a><a href="/accessibility/">Accessibility</a><a href="/faq/">Questions</a><a href="/changelog/">What changed</a>
          </nav>
          <p style={{ marginTop: 32 }}>Published by {NAME}. <a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
        </footer>
      </body>
    </html>
  );
}
