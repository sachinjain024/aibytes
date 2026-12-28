/** The Chrome extension's install box in aibytes.io's rail (AIB-76n, H3): the extension's icon and name, one line, and a primary "Add to Chrome" link to the store (a new tab). It has no dismiss: the app stops passing it once the extension is installed. Goes in Sidebar's `promo`. */
export interface ExtensionPromoProps {
  /** the Chrome Web Store listing */
  href: string;
  /** copy: site.name, site.h3.body, site.cta */
  labels?: { name?: string; body?: string; cta?: string };
}
export declare function ExtensionPromo(props: ExtensionPromoProps): JSX.Element;
