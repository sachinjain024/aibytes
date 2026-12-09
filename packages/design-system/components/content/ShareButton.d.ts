/** Share (AIB-173i): an icon button that opens the device's share sheet (navigator.share) with `title` and `url`. Renders nothing where the browser has no share sheet, and nothing on the server (it checks after mount). The reader dismissing the sheet (AbortError) is silent. The phone reader uses it; the popup does not.
 * @startingPoint section="Components" subtitle="Share" viewport="520x110"
 */
export interface ShareButtonProps {
  title: string;
  url: string;
  /** name and tooltip; copy key share.share, default "Share" */
  label?: string;
}
export declare function ShareButton(props: ShareButtonProps): JSX.Element | null;
