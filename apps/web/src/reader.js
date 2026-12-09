// The phone reader's decisions (AIB-173i app-phone-reader:
// docs/specs/AIB-173i-app-phone-reader.md), as pure functions so `node --test`
// covers them: which items it walks through, where it starts and whether that
// start counts as the reader's own opening, the ?item= / ?tab= URLs, and the
// end screen's counts. Reader.jsx wires the scroller, the observer and the
// dwell timer to these.
import { rankedItems } from "@aibytes/app-core/order.js";
import { dwellTimer, nextUnread } from "@aibytes/app-core/readHistory.js";
import { inFeed } from "@aibytes/app-core/visibility.js";
import { gistParam, itemParam } from "./route.js";

/** The width at and under which a daily edition opens as the reader. */
export const READER_MEDIA = "(max-width: 760px)";

const query = (params) => {
  // Commas read better unescaped, as filtersToSearch writes them: ?t=agents,open-source
  const text = params.toString().replace(/%2C/g, ",");
  return text ? "?" + text : "";
};

/**
 * The items the reader walks through: the whole edition in rank order (whatever
 * the Ranked | Grouped preference), hidden items left out, then only the active
 * category when there is one ("all" or absent means every category). Read items
 * stay; items without a gist stay (their slide shows the summary).
 */
export function readerSequence(items, category = "all") {
  const ranked = rankedItems(Array.isArray(items) ? items : []).filter(inFeed);
  return category && category !== "all" ? ranked.filter((item) => item.category === category) : ranked;
}

/**
 * Where the reader starts, and whether that opening counts (map decision 3):
 * `{ id, counts }`, or null for an empty sequence.
 *
 * 1. `?item=<id>` if it names an item in the sequence (a link, a row picked
 *    in All items, or where the reader was: counts);
 * 2. `?gist=<slug>` (desktop's parameter) if an item in the sequence has that
 *    gist (a link, or the item carried across 760px: counts);
 * 3. the next unread item with a gist (a default opening: does not count);
 * 4. the first item (does not count).
 */
export function startItem(sequence, { search = "", isRead } = {}) {
  if (!sequence.length) return null;
  const has = (id) => id !== null && sequence.some((item) => item.id === id);
  const linked = itemParam(search);
  if (has(linked)) return { id: linked, counts: true };
  const slug = gistParam(search);
  const byGist = slug && sequence.find((item) => item.gist === slug);
  if (byGist) return { id: byGist.id, counts: true };
  const unread = nextUnread(sequence, isRead);
  return { id: (unread || sequence[0]).id, counts: false };
}

/**
 * The page's one dwell timer (readHistory.js dwellTimer) as the reader drives
 * it, kept above the reader so crossing 760px is not a move: opening the item
 * already on screen keeps its time and its `counts`.
 *
 * - `open(item, { counts })`: the item is on screen. Another item is left first,
 *   as a move on; the same item is kept as it is.
 * - `leave()`: a move away with nothing new on screen (All items, the end).
 * - `closed()`: pagehide, `leave({ closed: true })`, so a default opening
 *   (counts: false) is never read by closing the tab.
 * - `restored()`: the page came back from the back-forward cache; the item
 *   last on screen is shown again as it was.
 * - `hidden(yes)`: visibilitychange; hidden time does not count.
 * - `current()`: the id on screen, or null.
 */
export function readerTimer({ onRead, now, ms } = {}) {
  const timer = dwellTimer({ onRead, ...(now ? { now } : {}), ...(ms ? { ms } : {}) });
  let shown = null; // { item, counts } on screen
  let last = null; // the one on screen before a close
  return {
    open(item, { counts = true } = {}) {
      if (shown && shown.item.id === item.id) return;
      shown = { item, counts };
      timer.show(item, { counts });
    },
    leave() {
      shown = null;
      timer.leave();
    },
    closed() {
      last = shown;
      shown = null;
      timer.leave({ closed: true });
    },
    restored() {
      if (!last || shown) return;
      shown = last;
      timer.show(last.item, { counts: last.counts });
      last = null;
    },
    hidden(yes) {
      if (yes) timer.hide();
      else timer.resume();
    },
    current: () => (shown ? shown.item.id : null),
  };
}

/** The end screen's "{read} of {total} read." over the sequence. */
export function endCounts(sequence, isRead) {
  return { read: sequence.filter((item) => isRead(item)).length, total: sequence.length };
}

/** The path and query with the reader on `id`: filters kept, ?gist= and ?tab= dropped. */
export function withItem(location, id) {
  const params = new URLSearchParams(location.search);
  params.delete("gist");
  params.delete("tab");
  params.delete("item");
  params.set("item", id);
  return location.pathname + query(params);
}

/** The path and query on the phone's tab: `?tab=all` for All items, none for Read. */
export function withTab(location, tab) {
  const params = new URLSearchParams(location.search);
  params.delete("tab");
  if (tab === "all") params.set("tab", "all");
  return location.pathname + query(params);
}

/** Opening All items: pushed, so Back returns to the reader, and marked as this page's own entry. */
export function planAll(location) {
  return { to: withTab(location, "all"), state: { readerTab: true } };
}

/**
 * Back to the reader from All items, on `id` (a row) or where it was (null,
 * the Read tab). When this page pushed All items (`historyState.readerTab`),
 * pop it: `{ back: true }`, the app then starts the reader on `id`; so no
 * entry is left behind and Back leaves the reader. Otherwise (a shared
 * ?tab=all link, a reload) replace the URL: `{ to, replace: true }`.
 */
export function planRead(historyState, location, id) {
  if (historyState && historyState.readerTab) return { back: true };
  return { to: id ? withItem(location, id) : withTab(location, "read"), replace: true };
}

/** `next` (a new filter query) with `current`'s ?item= and ?tab= carried over. */
export function keepReader(current, next) {
  const from = new URLSearchParams(current);
  const params = new URLSearchParams(next);
  for (const key of ["item", "tab"]) {
    const value = from.get(key);
    if (value) params.set(key, value);
  }
  return query(params);
}
