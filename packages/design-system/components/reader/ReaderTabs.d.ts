/** The phone's two views (AIB-173i, F2): "Read" and "All items", fixed at the bottom of every screen, at least 56px (growing with the text size) on `--surface`. A `role="tablist"`: the current tab has `aria-selected="true"`, a 2px line along its top and is the only one in the tab order; the arrow keys, Home and End move between the two and select.
 * @startingPoint section="Components" subtitle="Phone tabs" viewport="390x56"
 */
export interface ReaderTabsProps {
  /** default "read" */
  current?: "read" | "all";
  onRead: () => void;
  onAll: () => void;
  /** ids of the panels the tabs show, passed through as aria-controls. When given, the app must render each panel with `role="tabpanel"` and that id; when left out, no aria-controls is set */
  readPanel?: string;
  allPanel?: string;
  /** copy: m.tab.read ("Read"), m.tab.all ("All items") */
  labels?: { read?: string; all?: string };
  /** the accessible name of the tablist; no copy key yet, default "Views" */
  label?: string;
}
export declare function ReaderTabs(props: ReaderTabsProps): JSX.Element;
