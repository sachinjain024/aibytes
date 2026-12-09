/** The top of a gist in the Chrome extension popup. With `onAll` (AIB-173i, G1): a 40px bar on --bg with a --line under it: "All items" at the left (it replaces the ×), then "3 of 33" and up and down icon buttons named "Previous item" and "Next item", aria-disabled and inert at the ends (never `disabled`, so focus stays); the position is a polite live region. Without it (AIB-76n, D2): one back button, to the list the gist was opened from. */
export interface PopupGistBarProps {
  /** Back mode: "← Today" (pop.back.today) or "← Saved" (pop.back.saved): the list the gist was opened from */
  backLabel?: string;
  /** Back mode: called by the back button */
  onBack?: () => void;
  /** All items mode: called by All items. Passing it switches the bar to this mode. */
  onAll?: () => void;
  /** All items mode: the position, as { n, total } (formatted with labels.pos, and disabling up and down at the ends) or a ready string */
  pos?: { n: number; total: number } | string;
  /** All items mode: up; drawn only when passed */
  onPrev?: () => void;
  /** All items mode: down; drawn only when passed */
  onNext?: () => void;
  /** All items mode copy: pop.all ("All items"), pop.pos ("{n} of {total}"), pop.prev ("Previous item"), pop.nextlabel ("Next item") */
  labels?: { all?: string; pos?: string; prev?: string; next?: string };
}
export declare function PopupGistBar(props: PopupGistBarProps): JSX.Element;
