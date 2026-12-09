/** The phone reader's top bar (AIB-173i, E2): the logo (the current bolt mark until BrandIcon lands), "3 of 33", up and down icon buttons named "Previous item" and "Next item", and a 2px progress line under it (n / total). Up is aria-disabled (and does nothing) on the first item and down on the last, never `disabled`, so focus stays; unless `canPrev` / `canNext` say otherwise. The position is a polite live region. The app owns the position and what moving does.
 * @startingPoint section="Components" subtitle="Phone reader bar" viewport="390x60"
 */
export interface ReaderBarProps {
  /** the item on screen, from 1 */
  n: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  /** default n > 1 */
  canPrev?: boolean;
  /** default n < total; pass true to let down reach the end screen */
  canNext?: boolean;
  /** shown in place of the position, e.g. the edition date on the end screen */
  pos?: React.ReactNode;
  /** where the logo goes; default "/" */
  href?: string;
  /** copy key m.count, default "{n} of {total}" */
  posLabel?: string;
  /** copy key m.prev, default "Previous item" */
  prevLabel?: string;
  /** copy key m.next, default "Next item" */
  nextLabel?: string;
}
export declare function ReaderBar(props: ReaderBarProps): JSX.Element;
