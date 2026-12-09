/** Copy link (AIB-173i): an icon button that copies `href` with navigator.clipboard.writeText, then shows "Link copied" for 2 seconds in a polite live region beside it. The region is always in the DOM, visually hidden while empty, so the notice is announced. If the clipboard is missing or refuses, a read-only field with the link appears, selected, to copy by hand. Used under the gist on the desktop, in the phone reader's action row and in the popup's PopupActionBar (`copyHref`).
 * @startingPoint section="Components" subtitle="Copy link" viewport="520x110"
 */
export interface CopyLinkButtonProps {
  /** the link to copy, usually the gist's page on aibytes.io */
  href: string;
  /** name and tooltip; copy key share.copy, default "Copy link" */
  label?: string;
  /** the notice after a copy; copy key share.copied, default "Link copied" */
  copiedLabel?: string;
  /** announced (not shown) when the clipboard is refused and the field appears; no copy key yet, default `copiedLabel` */
  fallbackLabel?: string;
}
export declare function CopyLinkButton(props: CopyLinkButtonProps): JSX.Element;
