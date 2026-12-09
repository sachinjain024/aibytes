// The browser calls behind CopyLinkButton and ShareButton (AIB-173i), apart
// from React so a test can run them against stand-ins. Lowercase file name: a
// helper, not a component.

/** How long "Link copied" shows. */
export const COPIED_MS = 2000;

/** Writes `href` to the clipboard: "copied", or "fallback" when the clipboard is missing or refuses. */
export async function copyLink(href, clipboard) {
  try {
    if (!clipboard || !clipboard.writeText) return "fallback";
    await clipboard.writeText(href);
    return "copied";
  } catch {
    return "fallback";
  }
}

/** True where the browser has a share sheet. */
export const canShare = (nav) => Boolean(nav && typeof nav.share === "function");

/** Opens the share sheet: "shared", "dismissed" (the reader closed it: AbortError) or "failed". Never throws. */
export async function shareLink(data, nav) {
  try {
    await nav.share(data);
    return "shared";
  } catch (error) {
    return error && error.name === "AbortError" ? "dismissed" : "failed";
  }
}
