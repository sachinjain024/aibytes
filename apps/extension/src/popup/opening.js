// The popup's opening decision (spec AIB-173i extension-gist-first), pure so
// node --test drives it. Once the reader has acted (opened a row, moved, gone
// to All items or Saved), the popup never opens a gist by itself and never
// writes the cursor for one: that is checked first, before anything else.

/**
 * What the popup does about opening on a gist now:
 * - "skip": the reader has acted; no auto-open, no cursor write.
 * - "wait": today's edition, the read store or the cursor is not in yet.
 * - "done": the choice for this edition is made.
 * - "choose": run chooseItem (null opens the list with the done state). Also
 *   for a newer edition replacing the cached one, the reader not having moved.
 * shownDate: the edition on screen, or null; ready: the read store and the
 * cursor are loaded; decided: the edition date of the last choice, or null.
 */
export function openingStep({ shownDate, ready, decided, acted }) {
  if (acted) return "skip";
  if (!shownDate || !ready) return "wait";
  if (decided === shownDate) return "done";
  return "choose";
}

/** The view after the header's Saved button: over a gist, always Saved; over a list, the other list. */
export const viewAfterSavedPress = ({ open, view }) => (open ? "saved" : view === "saved" ? "today" : "saved");
