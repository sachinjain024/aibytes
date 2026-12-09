// The phone reader's decisions (AIB-173i app-phone-reader:
// docs/specs/AIB-173i-app-phone-reader.md), as pure functions so `node --test`
// covers them: which items it walks through, where it starts and whether that
// start counts as the reader's own opening, the ?item= / ?tab= URLs, and the
// end screen's counts. Reader.jsx wires the scroller, the observer and the
// dwell timer to these.
import { rankedItems } from "@aibytes/app-core/order.js";
import { nextUnread } from "@aibytes/app-core/readHistory.js";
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
 * 1. `chosen`, a row picked in All items, if it is in the sequence (counts);
 * 2. `?item=<id>` if it names an item in the sequence (a link: counts);
 * 3. `?gist=<slug>` (desktop's parameter) if an item in the sequence has that
 *    gist (a link, or the item carried across 760px: counts);
 * 4. the next unread item with a gist (a default opening: does not count);
 * 5. the first item (does not count).
 */
export function startItem(sequence, { search = "", isRead, chosen = null } = {}) {
  if (!sequence.length) return null;
  const has = (id) => id !== null && sequence.some((item) => item.id === id);
  if (has(chosen)) return { id: chosen, counts: true };
  const linked = itemParam(search);
  if (has(linked)) return { id: linked, counts: true };
  const slug = gistParam(search);
  const byGist = slug && sequence.find((item) => item.gist === slug);
  if (byGist) return { id: byGist.id, counts: true };
  const unread = nextUnread(sequence, isRead);
  return { id: (unread || sequence[0]).id, counts: false };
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
