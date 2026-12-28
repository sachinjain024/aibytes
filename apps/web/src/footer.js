import { withRef } from "@aibytes/design-system/components/content/withRef.js";
import { track } from "./analytics.js";
import { NEWSLETTER_ORIGIN, privacyPath } from "./route.js";

export const SUBSCRIBE_URL = NEWSLETTER_ORIGIN + "/subscribe";

// Every Subscribe link on aibytes.io uses this one, tagged ref=aiBytes_, so the
// newsletter site can tell a signup that came from here (they open in a new tab).
export const SUBSCRIBE_HREF = withRef(SUBSCRIBE_URL);

// The masthead links here too, so it is a constant rather than a lookup by label.
export const GITHUB_URL = "https://github.com/sachinjain024/aibytes";

export const mailto = (address, subject) => `mailto:${address}?subject=${encodeURIComponent(subject)}`;

function newsletterLink(path, campaign) {
  const url = new URL(path, NEWSLETTER_ORIGIN);
  url.searchParams.set("utm_source", "aibytes.io");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", campaign);
  return url.href;
}

export const FOOTER_LINKS = [
  { label: "Newsletter", href: newsletterLink("/", "newsletter"), onClick: () => track("newsletter-click") },
  {
    label: "Why this?",
    href: newsletterLink("/about", "newsletter-about"),
    onClick: () => track("newsletter-about-click"),
  },
  { label: "GitHub", href: GITHUB_URL },
  { label: "Privacy", href: privacyPath(), onClick: () => track("privacy-click") },
];
