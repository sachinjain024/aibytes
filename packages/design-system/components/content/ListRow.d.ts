import type { EditionItem } from "./Card";
/** List-view row, two lines: title over one-line summary; 24px image, mono meta (source · signals), save star, ⋮ context menu. 1px borders between rows, --surface-2 on hover. */
export interface ListRowProps {
  item: EditionItem;
  saved?: boolean;
  /** the item was on the Hacker News front page: a "Front page" label before the source name. Default off. */
  front?: boolean;
  /** the gist's page, for an item that has a gist. The title becomes this link, in the same tab; the source name still opens the source. Without it the title opens the item's own URL in a new tab, as before. */
  gistHref?: string;
  /** called on a plain click on the title or anywhere else on the card except its own links, buttons and menu, and not while text is selected (never a modified click, which follows `gistHref`). The app opens its panel here. */
  onOpenGist?: (item: EditionItem) => void;
  /** this card's gist is the one open in the panel: a full accent border with a notch on its right edge pointing at the panel (A3, AIB-173i), and `aria-current`. Needs `gistHref`. */
  open?: boolean;
  /** the reader has read this item (AIB-173i): it fades to 55% and comes back on hover, focus and `open`. Default off. The app decides what is read. */
  read?: boolean;
  /** with `read`, draws a ReadTick on the source row; pressing it calls this with the item's id */
  onMarkUnread?: (id: string) => void;
  /** the tick's name and tooltip; copy key web.unmark, default "Mark as unread" */
  unreadLabel?: string;
  /** the save star renders only when this is passed */
  onToggleSave?: (id: string) => void;
  /** Where the save star sits: "actions" = after the ⋮ menu (default); "visual" = under the source image, in its column. */
  starPos?: "actions" | "visual";
  /** Narrow frames (the extension popup): the title (up to two lines) with the ⋮ menu beside it, the summary (up to two lines), then the source and its counts on a smaller line at the bottom. Default off: the source sits on the title line as before. */
  stacked?: boolean;
}
export declare function ListRow(props: ListRowProps): JSX.Element;
