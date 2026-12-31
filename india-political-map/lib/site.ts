/** Facts about the publisher. Every policy page reads them from here, so a change is made once. */
export const SITE = process.env.SITE_URL ?? "https://openyoureyes.in";
export const NAME = "OpenYourEyes";
export const EMAIL = "contact@openyoureyes.in";
/** What a shared link shows. scripts/share.mjs draws the picture. */
export const OG = { type: "website" as const, siteName: NAME, locale: "en_IN" };
export const share = (path: string, alt: string) => ({ ...OG, images: [{ url: `/share/${path}.png`, width: 1200, height: 630, alt }] });
export const POLICY_DATE = "31 December 2026";
/** Days we aim to take for a decision on a complaint. The IT Rules 2021 give news publishers 15 days. */
export const REPLY_DAYS = 15;
/** The day a person began approving every new count above zero (jobs/approve.py). */
export const APPROVAL_FROM = "27 December 2026";
/** The day Claude began checking open questions about court results (jobs/desk.py). */
export const CLAUDE_FROM = "30 December 2026";
/** The day the publisher let Claude also settle reported convictions and changes to a conviction. */
export const CONVICTIONS_FROM = "31 December 2026";
