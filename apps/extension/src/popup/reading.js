// When the popup marks an item read (spec AIB-173i extension-gist-first): the
// dwell timer from read-history, with the popup writing early. A closing popup
// gives no reliable moment to write, so once the gist has been on screen for
// 3 seconds of visible time the popup calls the timer's leave() itself, from a
// timeout, and never markRead directly. After that the timer holds no item,
// so a later move or close counts nothing twice. Every gist the popup shows,
// on an icon press or from a row, is the reader's own opening (counts: true).
// No analytics.
import { DWELL_MS, dwellTimer } from "@aibytes/app-core/readHistory.js";

/**
 * onRead(item): the read store's markRead. `timer`, `now`, `setTimeout` and
 * `clearTimeout` are injectable for the tests.
 */
export function popupReader({
  onRead,
  ms = DWELL_MS,
  now = () => Date.now(),
  setTimeout: later = globalThis.setTimeout,
  clearTimeout: cancel = globalThis.clearTimeout,
  timer = dwellTimer({ ms, now, onRead }),
}) {
  let current = null; // the item on screen, until it is read or left
  let hidden = false;
  let handle = null;

  const clear = () => {
    if (handle !== null) cancel(handle);
    handle = null;
  };
  // Wake when the visible time reaches `ms`; while hidden, time stands still.
  const schedule = () => {
    clear();
    if (current === null || hidden) return;
    handle = later(fire, Math.max(0, ms - timer.elapsed()));
  };
  function fire() {
    handle = null;
    if (current === null) return;
    if (timer.elapsed() < ms) return schedule();
    current = null;
    timer.leave();
  }

  return {
    /** A gist is on screen. One already there is left as a move on. */
    show(item) {
      clear();
      current = item;
      timer.show(item, { counts: true });
      schedule();
    },
    /** The reader moved away from the gist (All items, Saved). */
    leave() {
      clear();
      current = null;
      timer.leave();
    },
    /** visibilitychange to hidden: time stops. */
    hide() {
      hidden = true;
      clear();
      timer.hide();
    },
    /** The popup is unmounting: clear the timeout. Marks nothing. */
    dispose() {
      clear();
      current = null;
    },
    /** Visible again: time runs, and the timeout is set for what is left. */
    resume() {
      hidden = false;
      timer.resume();
      schedule();
    },
  };
}
