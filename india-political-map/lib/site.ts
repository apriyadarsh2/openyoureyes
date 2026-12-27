/** Facts about the publisher. Every policy page reads them from here, so a change is made once. */
export const SITE = process.env.SITE_URL ?? "https://openyoureyes.in";
export const NAME = "OpenYourEyes";
export const EMAIL = "contact@openyoureyes.in";
export const POLICY_DATE = "27 December 2026";
/** Days we aim to take for a decision on a complaint. The IT Rules 2021 give news publishers 15 days. */
export const REPLY_DAYS = 15;
/** The day a person began approving every new count above zero (jobs/approve.py). */
export const APPROVAL_FROM = "27 December 2026";
