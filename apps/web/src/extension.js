// The extension, as the site sees it (spec AIB-76n site-extension). The flag
// shows "Add to Chrome" on the site; T24 turned it on (27 Nov 2026, at the
// publisher's ask, with 26.11.27 in review). The install box's browser rule lives
// here, pure, so node --test covers it; App.jsx's useExtensionPromo runs it.
import { EXTENSION_ID } from "./extensionBridge.js";

export const EXTENSION_LIVE = true;

/** The Chrome Web Store listing the extension replaces. */
export const STORE_URL = `https://chromewebstore.google.com/detail/${EXTENSION_ID}`;

/**
 * A desktop Chromium browser that can install from the Chrome Web Store
 * (Chrome, Edge, Brave, Opera, Vivaldi, Arc). userAgentData where it exists:
 * a Chromium brand and not mobile. Otherwise the user agent: Chrome/ present,
 * no Mobile or Android. Never Safari, Firefox or a phone; false with no navigator.
 */
export function isDesktopChromium(nav = globalThis.navigator) {
  const data = nav?.userAgentData;
  if (data && Array.isArray(data.brands)) {
    return data.mobile === false && data.brands.some((b) => b?.brand === "Chromium");
  }
  const ua = typeof nav?.userAgent === "string" ? nav.userAgent : "";
  return ua.includes("Chrome/") && !/Mobile|Android/.test(ua);
}
