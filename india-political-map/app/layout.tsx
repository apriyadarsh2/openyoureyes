import type { Metadata, Viewport } from "next";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  // Netlify sets URL at build time. Set it yourself on any other host so link previews work.
  metadataBase: new URL(process.env.URL ?? "http://localhost:3000"),
  openGraph: { type: "website", siteName: "OpenYourEyes" },
  twitter: { card: "summary_large_image" },
  title: { default: "OpenYourEyes: know who you vote for", template: "%s | OpenYourEyes" },
  description: "See the criminal cases, convictions and wealth that candidates declared before you vote. Taken from their sworn affidavits, with sources.",
};
export const viewport: Viewport = { themeColor: "#000000" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Nav />
        <main id="main">{children}</main>
        <footer className="foot">
          <h2>Check it yourself.</h2>
          <p style={{ marginTop: 20 }}>The figures here come from public records: Election Commission reports, candidates&rsquo; own sworn affidavits as compiled by ADR, the Reserve Bank of India, the Central Information Commission and ministry reports. Each page names the document it used.</p>
          <p style={{ marginTop: 14 }}>A declared case is an accusation, not a conviction. It is shown as sworn at that election and may have ended since. Asset figures are what candidates declared and are not adjusted for inflation. This site gives no scores and backs no party.</p>
          <nav aria-label="More pages">
            <a href="/elections/">Past elections</a><a href="/parties/">Parties</a><a href="/states/">States</a><a href="/watchdogs/">Watchdogs</a><a href="/schemes/">Schemes</a><a href="/crime/">Riots and crime</a><a href="/rajya-sabha/">Rajya Sabha</a><a href="/sources/">Sources and gaps</a><a href="/sources/#corrections">Report a mistake</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
