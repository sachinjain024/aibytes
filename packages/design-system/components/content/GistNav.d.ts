/** Where the open gist sits in the list, then up and down to the item before and after it (AIB-173i): "4 of 33" and two 28px icon buttons, named "Previous item" and "Next item", each aria-disabled and inert at its end of the list (never `disabled`, so focus stays); the position is a polite live region. Made for GistPanel's `nav`. The app owns the list and what moving does.
 * @startingPoint section="Components" subtitle="Gist nav" viewport="520x120"
 */
export interface GistNavProps {
  /** the open item's place in the list, from 1 */
  n: number;
  /** how many items the list holds */
  total: number;
  onPrev: () => void;
  onNext: () => void;
  /** the position; copy key web.pos, default "{n} of {total}" */
  posLabel?: string;
  /** name and tooltip of the up button; copy key web.prev, default "Previous item" */
  prevLabel?: string;
  /** name and tooltip of the down button; copy key web.next.label, default "Next item" */
  nextLabel?: string;
}
export declare function GistNav(props: GistNavProps): JSX.Element;
