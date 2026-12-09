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

/** What CopyLinkButton's live region says in each state: nothing at rest, the
 * copied label after a copy, and the fallback label when the field to copy from
 * appears. The fallback label defaults to nothing: nothing was copied, so
 * saying "Link copied" would be false; the focused, selected field speaks for
 * itself until there is a copy key for it. */
export function copyStatus(state, { copiedLabel, fallbackLabel = "" } = {}) {
  if (state === "copied") return copiedLabel;
  if (state === "fallback") return fallbackLabel;
  return "";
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
