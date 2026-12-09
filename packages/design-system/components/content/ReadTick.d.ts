/** The circled tick on a read card or row (AIB-173i, C3): a 16px circle with a 1px border and an 8px check, at full strength while the card fades. A button: its name and its tooltip (`data-tip`) are "Mark as unread", and pressing it calls `onMarkUnread` (the click does not reach the card). Renders nothing without `onMarkUnread`. `Card` and `ListRow` draw it on the source row when `read` and `onMarkUnread` are both passed.
 * @startingPoint section="Components" subtitle="Read tick" viewport="200x60"
 */
export interface ReadTickProps {
  /** called when the reader presses the tick; without it nothing is drawn */
  onMarkUnread?: () => void;
  /** name and tooltip; copy key web.unmark, default "Mark as unread" */
  label?: string;
}
export declare function ReadTick(props: ReadTickProps): JSX.Element | null;
