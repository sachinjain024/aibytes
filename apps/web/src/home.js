// The gist-first home on desktop (spec AIB-173i app-desktop-home), as pure
// functions so node --test covers them: which gist the panel shows, moving
// down and up the list, where the open item sits, what a category or search
// does to the open gist, the panel's width, and which keys move. App.jsx wires
// them; the URL helpers they lean on are in gistPanel.js.
//
// `items` is always the visible list (the category and search applied) in the
// order on screen. Moves and the position count only items with a gist.
import { nextUnread } from "@aibytes/app-core/readHistory.js";
import { groupedItems } from "./order.js";
import { planClose, withoutGist } from "./gistPanel.js";

/** The visible list in the order on screen: Grouped reads category by category, Ranked as ranked. */
export function screenOrder(items, mode) {
  if (!Array.isArray(items)) return items;
  return mode === "grouped" ? groupedItems(items).flatMap((group) => group.items) : items;
}

// An item id as the contract writes them (`ph-chatcut-2026-08-27`), with room to spare.
const ITEM_ID = /^[a-z0-9][a-z0-9-]{0,199}$/;

/** The phone reader's `?item=<id>`: one well-formed id, else null (a hand-edited link opens the page as if it were absent). */
export function itemParam(search) {
  const all = new URLSearchParams(search).getAll("item");
  return all.length === 1 && ITEM_ID.test(all[0]) ? all[0] : null;
}

const hasGist = (item) => Boolean(item) && typeof item.gist === "string" && item.gist !== "";
const gistItems = (items) => (Array.isArray(items) ? items.filter(hasGist) : []);

/**
 * The gist the panel shows: the URL's (?gist=, or ?item= naming an item with a
 * gist), else the default unless the panel was closed in this page view.
 * `current` is the item the default already shows: it stays while it is in the
 * list, so a tick or another tab never moves the panel under the reader.
 * Returns { slug, id?, byDefault } or null for no panel.
 */
export function shownGist({ urlSlug, urlItem, closed, items, isRead, current = null }) {
  if (urlSlug) return { slug: urlSlug, byDefault: false };
  const list = gistItems(items);
  const linked = urlItem && list.find((item) => item.id === urlItem);
  if (linked) return { slug: linked.gist, id: linked.id, byDefault: false };
  if (closed) return null;
  const kept = current && list.find((item) => item.id === current);
  const item = kept || nextUnread(list, isRead) || list[0];
  return item ? { slug: item.gist, id: item.id, byDefault: true } : null;
}

/**
 * The card the shown gist belongs to: the id it names, else the card clicked
 * (`opened`, from gistPanel.js) when it is that gist's, else the first card of
 * that gist in the list. Null when none is in the list.
 */
export function selectedItem(items, shown, opened) {
  if (!shown || !Array.isArray(items)) return null;
  const id = shown.id || (opened && opened.slug === shown.slug ? opened.id : null);
  return (id && items.find((item) => item.id === id && item.gist === shown.slug))
    || items.find((item) => item.gist === shown.slug) || null;
}

/** The item with a gist after (`dir` 1) or before (-1) `id`, or null at an end. From an id not in the list, down goes to the first. */
export function stepItem(items, id, dir) {
  const list = gistItems(items);
  const at = list.findIndex((item) => item.id === id);
  if (at === -1) return dir > 0 ? list[0] || null : null;
  return list[at + dir] || null;
}

/** "{n} of {total}" over the items with a gist; null when `id` is not among them (no "0 of N"). */
export function position(items, id) {
  const list = gistItems(items);
  const n = list.findIndex((item) => item.id === id) + 1;
  return n ? { n, total: list.length } : null;
}

/**
 * What × or Escape does to the URL: null when it holds no gist (a default
 * opening: only the page-view flag changes); Back when this page view pushed
 * the panel open on this same list; else replace it without ?gist=. Called
 * with the page as it is at the press, never as it was when the panel opened.
 */
export function closeLink({ linked, historyState, location }) {
  if (!linked) return null;
  return planClose(historyState, location) === "back" ? { back: true } : { to: withoutGist(location) };
}

/**
 * The ?gist= to keep when a category or search changes the list to
 * `nextItems`: the shown gist when it came from the URL and its card is still
 * there; otherwise null, and the new list's default opens. A gist from ?item=
 * is written as ?gist= (the filter query keeps only ?gist=).
 */
export function gistAfterFilter({ shown, selectedId, nextItems }) {
  if (!shown || shown.byDefault) return null;
  const list = gistItems(nextItems);
  const stays = selectedId
    ? list.some((item) => item.id === selectedId && item.gist === shown.slug)
    : list.some((item) => item.gist === shown.slug);
  return stays ? shown.slug : null;
}

// The rail, the gaps and the column the panel's default width leaves room for.
const RAIL = 250;
const COLUMN = 760;
const GAPS = 48;

/** The panel's width: the reader's stored width, else clamp(560, innerWidth − 250 − 760 − 48, 760). */
export function panelWidth(innerWidth, stored) {
  if (Number.isFinite(stored)) return stored;
  return Math.min(760, Math.max(560, innerWidth - RAIL - COLUMN - GAPS));
}

/**
 * The two reasons a gist is not on screen, as one pause for the dwell timer:
 * the page is hidden (`page`), or the panel is (`offScreen`: the window is at
 * phone width). Time runs only while neither holds.
 */
export function dwellGate(timer) {
  let page = false;
  let off = false;
  const set = (next) => {
    const was = page || off;
    next();
    const now = page || off;
    if (now && !was) timer.hide();
    else if (!now && was) timer.resume();
  };
  return {
    page(hidden) { set(() => { page = Boolean(hidden); }); },
    offScreen(hidden) { set(() => { off = Boolean(hidden); }); },
  };
}

/**
 * The home's item for the dwell timer, once per render. `current` is what the
 * timer holds ({ id } or null); `next` is { desktop, item, counts }: whether the
 * window is wider than 760px, the selected item with its gist shown (or null),
 * and false for a default opening. Returns the new `current`.
 *
 * Only a gist on screen is timed: at phone width the timer is paused and is
 * never shown a new item, so a phone never reads the desktop default. Crossing
 * 760px pauses and resumes the same item; it is not a move. On desktop a
 * different item is a move (show leaves the last one), and no item (×, or a
 * list without gists) leaves it.
 */
export function syncDwell(timer, gate, current, { desktop, item, counts }) {
  gate.offScreen(!desktop);
  const id = item ? item.id : null;
  const held = current ? current.id : null;
  if (id === held) return current;
  if (!desktop) {
    // Moved on while at phone width: the item it held is left, nothing new is shown.
    if (held !== null) timer.leave();
    return null;
  }
  if (id === null) {
    timer.leave();
    return null;
  }
  timer.show({ id: item.id, gist: item.gist }, { counts });
  return { id };
}

/**
 * The page's side of a dwell timer (read-history's dwellTimer): time stops
 * while the page is hidden, and leaving the page is a close, never a move.
 * `pagehide` calls `timer.leave({ closed: true })`, so a default opening is
 * not marked read by closing the tab. `gate` is the timer's dwellGate when the
 * caller also pauses it for another reason. Returns the unwire.
 */
export function wireDwell(timer, { doc = globalThis.document, win = globalThis, gate = dwellGate(timer) } = {}) {
  const onVisibility = () => gate.page(doc.visibilityState === "hidden");
  // Never pass timer.leave itself: the Event would arrive as its options.
  const onPageHide = () => timer.leave({ closed: true });
  onVisibility();
  doc.addEventListener("visibilitychange", onVisibility);
  win.addEventListener("pagehide", onPageHide);
  return () => {
    doc.removeEventListener("visibilitychange", onVisibility);
    win.removeEventListener("pagehide", onPageHide);
  };
}

const TEXT_FIELD = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";

/**
 * "next" for j, "prev" for k, else null: also null with a modifier held, while
 * typing in a text field, while a dialog is open, or when something else has
 * already handled the key.
 */
export function moveKey(event, { dialogOpen = false } = {}) {
  if (!event || event.defaultPrevented || dialogOpen) return null;
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return null;
  const target = event.target;
  if (target && (target.isContentEditable || (typeof target.closest === "function" && target.closest(TEXT_FIELD)))) return null;
  if (event.key === "j") return "next";
  if (event.key === "k") return "prev";
  return null;
}
