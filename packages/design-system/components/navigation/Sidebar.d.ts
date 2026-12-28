/** The category rail: All + one row per category with its count (the active one marked), then (with `onSaved`) a LIBRARY section with the Saved row, then the footer links and Subscribe at the bottom. No date picker: the date lives in the Toolbar. Below 761px it is a slide-out drawer opened by the AppHeader's menu button; while open it is a modal dialog behind a backdrop, traps Tab and closes on Esc.
 * @startingPoint section="Components" subtitle="Category rail + links; the mobile drawer" viewport="260x620"
 */
export interface SidebarProps {
  categories?: { key: string; label: string; count?: number }[];
  /** count on the All row */
  count?: number;
  /** the selected category key; "all" for everything */
  active?: string;
  onCategory?: (key: string) => void;
  /** the drawer is open (phones) */
  open?: boolean;
  onClose?: () => void;
  /** footer links in order; one without href renders as plain text, e.g. "Chrome Extension (soon)".
   *  `internal` is a page of this site (e.g. /weekly): same tab, archive icon, no outward arrow.
   *  Optional onClick runs for internal and external links with an href. */
  links?: { label: string; href?: string; internal?: boolean; onClick?: React.MouseEventHandler<HTMLAnchorElement> }[];
  /** the "Read aiBytes_ weekly · Subscribe" block renders only when this is passed */
  subscribeUrl?: string;
  /** the LIBRARY section and its Saved row render only when this is passed, at any count */
  onSaved?: () => void;
  /** the count on the Saved row; 0 shows "0" (default 0) */
  savedCount?: number;
  /** the Saved page is showing: the Saved row is marked current (aria-current="page") and no category is, whatever `active` says */
  savedActive?: boolean;
  /** AIB-76n: rendered first in the footer, above the links, with 14px below it. The extension's install box (ExtensionPromo); the app passes it only in a desktop Chromium browser without the extension. Absent = the rail's markup is unchanged */
  promo?: React.ReactNode;
}
export declare function Sidebar(props: SidebarProps): JSX.Element;
