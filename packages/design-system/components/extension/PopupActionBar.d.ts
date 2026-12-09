/** The bottom of a gist in the Chrome extension popup (AIB-76n, D2): the SaveStar, "Save" or "Saved", Copy link (with `copyHref`, AIB-173i), and a link at the right. No Share in the popup. */
export interface PopupActionBarProps {
  saved?: boolean;
  onToggleSave: () => void;
  /** adds a CopyLinkButton for this link before the children (AIB-173i). Default none. */
  copyHref?: string;
  /** copy: pop.gist.save and pop.gist.saved; share.copy and share.copied for Copy link */
  labels?: { save?: string; saved?: string; copy?: string; copied?: string };
  /** the link, usually <a className="ldg-popup-link">View on Web</a> */
  children?: React.ReactNode;
}
export declare function PopupActionBar(props: PopupActionBarProps): JSX.Element;
