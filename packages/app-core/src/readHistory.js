// The reader's read items in local storage (spec AIB-173i read-history), and
// the two rules every gist-first surface applies the same way: when an item
// becomes read (the 3-second dwell) and which item a surface opens on
// (nextUnread). An entry names only the item's id, its gist slug when it has
// one, and when it was read; nothing that says what the item was.
//
// As saves.js: every read is validated, so a corrupt or hand-edited entry is
// dropped instead of breaking a render, and a storage that throws (private
// mode, blocked site data) behaves like an empty one; a mark then still holds
// for the page view. `storage`, `events` (where other tabs' `storage` events
// arrive) and `now` are injectable for the tests. localReadHistory() keeps the
// localSaves() shape so a synced store can implement it later.
import { browserStorage } from "./storage.js";

export const READ_KEY = "aibytes-read";
export const READ_DAYS = 30;
export const READ_CAP = 2000;
export const DWELL_MS = 3000;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The entry as stored, with only the known fields, or null if it is not one. */
export function asEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  const { item_id, gist, read_at } = entry;
  if (typeof item_id !== "string" || !item_id) return null;
  if (typeof read_at !== "string" || Number.isNaN(Date.parse(read_at))) return null;
  return typeof gist === "string" && gist ? { item_id, gist, read_at } : { item_id, read_at };
}

// Entries within READ_DAYS of `now`, at most READ_CAP of them (the list is newest first).
const current = (entries, now) =>
  entries.filter((entry) => now - Date.parse(entry.read_at) <= READ_DAYS * DAY_MS).slice(0, READ_CAP);

/** The stored entries, newest first: valid, unexpired, the first of each item_id, at most READ_CAP. */
export function readEntries(storage = browserStorage(), now = Date.now()) {
  let parsed;
  try {
    parsed = JSON.parse(storage.getItem(READ_KEY) ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const seen = new Set();
  const valid = parsed.map(asEntry).filter((entry) => entry && !seen.has(entry.item_id) && seen.add(entry.item_id));
  return current(valid, now);
}

// Does `entry` stand for `item`: the same id, or the same gist slug.
const matches = (entry, item) => entry.item_id === item.id || (typeof item.gist === "string" && item.gist !== "" && entry.gist === item.gist);
const isItem = (item) => Boolean(item) && typeof item.id === "string" && item.id !== "";

/**
 * The read store, the same shape as localSaves: a list, queries, writes and a
 * subscription. Expired entries are dropped on read; the pruned list is
 * written back on the next write.
 */
export function localReadHistory(storage = browserStorage(), events = globalThis, now = () => Date.now()) {
  let entries = readEntries(storage, now());
  const listeners = new Set();
  const notify = () => listeners.forEach((listener) => listener());
  // Another tab changed the key, or cleared storage (key null).
  const onStorage = (event) => {
    if (event.key !== READ_KEY && event.key !== null) return;
    entries = readEntries(storage, now());
    notify();
  };
  // Replace the list, write it, tell subscribers. `kept` is false if the write
  // failed; the change still holds for this page view.
  const write = (next) => {
    entries = current(next, now());
    let kept = true;
    try {
      storage.setItem(READ_KEY, JSON.stringify(entries));
    } catch {
      kept = false;
    }
    notify();
    return { kept };
  };
  const isRead = (item) => isItem(item) && entries.some((entry) => matches(entry, item));

  return {
    /** The entries, newest first. The same array until something changes. */
    list: () => entries,
    /** True when an entry has the item's id, or the item has a gist and an entry has the same gist. */
    isRead,
    /**
     * Mark `item` ({ id, gist? }) read now. If an entry has its id but no gist
     * and the item now has one, the gist is added to that entry, which keeps
     * its read_at and place. Otherwise a no-op returning { kept: true } if it
     * is already read.
     */
    markRead(item) {
      if (!isItem(item)) throw new Error("A read entry needs an id");
      const hasGist = typeof item.gist === "string" && item.gist !== "";
      const at = entries.findIndex((entry) => entry.item_id === item.id);
      if (at !== -1 && hasGist && !entries[at].gist) {
        return write(entries.map((entry, i) => (i === at ? { item_id: entry.item_id, gist: item.gist, read_at: entry.read_at } : entry)));
      }
      if (isRead(item)) return { kept: true };
      const read_at = new Date(now()).toISOString();
      const entry = typeof item.gist === "string" && item.gist ? { item_id: item.id, gist: item.gist, read_at } : { item_id: item.id, read_at };
      return write([entry, ...entries]);
    },
    /** Mark `item` unread: removes every entry matching it by id or gist. A no-op returning { kept: true } if none does. */
    markUnread(item) {
      if (!isItem(item)) throw new Error("A read entry needs an id");
      if (!isRead(item)) return { kept: true };
      return write(entries.filter((entry) => !matches(entry, item)));
    },
    /** Call `listener` on every change, here or in another tab. Returns the unsubscribe. */
    subscribe(listener) {
      if (!listeners.size && events && events.addEventListener) events.addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size && events && events.removeEventListener) events.removeEventListener("storage", onStorage);
      };
    },
  };
}

/**
 * The item a gist-first surface opens on: the first unread item with a gist
 * after `afterId` in `items` (already in rank order), wrapping to the top and
 * round to `afterId` itself; from the top when `afterId` is null or not in
 * `items`. Null when every item with a gist is read, or `items` is empty.
 */
export function nextUnread(items, isRead, afterId = null) {
  const list = Array.isArray(items) ? items : [];
  const at = afterId === null ? -1 : list.findIndex((item) => item && item.id === afterId);
  for (let step = 1; step <= list.length; step += 1) {
    const item = list[(at + step + list.length) % list.length];
    if (item && typeof item.gist === "string" && item.gist && !isRead(item)) return item;
  }
  return null;
}

/**
 * The 3-second rule (map decision 3, as the publisher settled it). One timer
 * per surface. The surface calls `show` when a gist comes on screen,
 * `hide`/`resume` on `visibilitychange`, and `leave` when the reader moves on
 * or closes. The timer never calls `onRead` on its own.
 *
 * An item becomes read when its gist was on screen for at least `ms` of
 * visible time and the reader then moves on. Closing or leaving the page
 * counts only for a gist the reader opened, not for one the surface opened by
 * default:
 *
 * - `show(item, { counts })`: `counts` is true (the default) for a gist the
 *   reader opened, false for one the surface opened by default.
 * - `leave({ closed })`: `closed` is true when the reader closed or left the
 *   page (pagehide, popup closing), false (the default) when they moved on.
 *   If `closed` is true and the current item was shown with `counts: false`,
 *   `onRead` is not called. Otherwise `onRead(item)` is called when the item
 *   was on screen for at least `ms`.
 * - A `show` while another item is current leaves that one as a move on, not
 *   a close.
 *
 * A surface that writes early (the popup) calls `leave()` itself at the
 * 3-second mark for a gist the reader opened.
 */
export function dwellTimer({ ms = DWELL_MS, now = () => Date.now(), onRead }) {
  let item = null;
  let counts = true; // false for a default opening: a close does not read it
  let counted = 0; // visible ms banked before the last hide
  let since = null; // when the current visible stretch began, or null while hidden
  let hidden = false;

  const elapsed = () => (item === null ? 0 : counted + (since === null ? 0 : now() - since));
  const leave = ({ closed = false } = {}) => {
    if (item === null) return;
    const left = item;
    const read = elapsed() >= ms && !(closed && !counts);
    item = null;
    counts = true;
    counted = 0;
    since = null;
    if (read && onRead) onRead(left);
  };

  return {
    /** An item's gist is now on screen; `counts: false` for a default opening. A `show` while another item is current leaves that one first, as a move on. */
    show(next, { counts: reader = true } = {}) {
      leave();
      item = next;
      counts = reader !== false;
      counted = 0;
      since = hidden ? null : now();
    },
    /** The page or popup is hidden: time stops. */
    hide() {
      hidden = true;
      if (since !== null) counted += now() - since;
      since = null;
    },
    /** Visible again: time runs. */
    resume() {
      hidden = false;
      if (item !== null && since === null) since = now();
    },
    /** The reader moved on, or closed with `{ closed: true }`: onRead(item) if it was on screen at least `ms`, except a closed default opening. */
    leave,
    /** Visible ms the current item has been on screen; 0 when there is none. */
    elapsed,
  };
}
