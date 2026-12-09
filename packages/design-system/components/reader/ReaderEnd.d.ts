/** The phone reader's last screen (AIB-173i): "That's the {date} edition." and "{read} of {total} read.", then See all items (primary) and Back to the first item (ghost). A slide like the others, so it snaps in after the last item.
 * @startingPoint section="Components" subtitle="Phone reader end" viewport="390x300"
 */
export interface ReaderEndProps {
  /** the edition's date as the reader sees it, e.g. "Dec 8" */
  date: string;
  read: number;
  total: number;
  onList: () => void;
  onTop: () => void;
  /** copy: m.end.title, m.end.body, m.end.list, m.end.top */
  labels?: { title?: string; body?: string; list?: string; top?: string };
}
export declare function ReaderEnd(props: ReaderEndProps): JSX.Element;
