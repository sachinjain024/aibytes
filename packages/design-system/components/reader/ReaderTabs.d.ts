/** The phone's two views (AIB-173i, F2): "Read" and "All items", fixed at the bottom of every screen, 56px on `--surface`. A `role="tablist"`: the current tab has `aria-selected="true"`, a 2px line along its top and is the only one in the tab order; the arrow keys, Home and End move between the two and select.
 * @startingPoint section="Components" subtitle="Phone tabs" viewport="390x56"
 */
export interface ReaderTabsProps {
  /** default "read" */
  current?: "read" | "all";
  onRead: () => void;
  onAll: () => void;
  /** ids of the panels the tabs show, for aria-controls */
  readPanel?: string;
  allPanel?: string;
  /** copy: m.tab.read ("Read"), m.tab.all ("All items") */
  labels?: { read?: string; all?: string };
}
export declare function ReaderTabs(props: ReaderTabsProps): JSX.Element;
