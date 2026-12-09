import type { EditionItem } from "../content/Card";
import type { Gist } from "../content/GistView";
/** One item in the phone reader (AIB-173i, E2): at least the reader's height, snapping to its top (`scroll-snap-align: start`). With a gist, the whole GistView, its title id `gist-title-<item id>` so slides never repeat an id; without, the source row, the title and the summary. An action row is pinned to the slide's bottom (`position: sticky`): Save (with `onToggleSave`), ShareButton (where the device has a share sheet), CopyLinkButton, then "Open {source}" to the item in a new tab. `hint` adds "Swipe up for the next item" as the first line of the action row, for the first slide.
 * @startingPoint section="Components" subtitle="Phone reader slide" viewport="390x700"
 */
export interface ReaderSlideProps {
  item: EditionItem;
  /** the item's gist; without it the slide shows the summary */
  gist?: Gist;
  /** the link Share and Copy link hand on: the gist's page, or the item's own URL */
  shareUrl: string;
  saved?: boolean;
  /** Save renders only with this; called with the item's id */
  onToggleSave?: (id: string) => void;
  /** the swipe hint, for the first slide. Default off. */
  hint?: boolean;
  /** copy: m.save, m.saved, share.share, share.copy, share.copied, m.source ("Open {source}"), m.swipe */
  labels?: { save?: string; saved?: string; share?: string; copy?: string; copied?: string; source?: string; swipe?: string };
}
export declare function ReaderSlide(props: ReaderSlideProps): JSX.Element;
