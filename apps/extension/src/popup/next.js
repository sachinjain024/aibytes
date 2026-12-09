// Which item the popup opens on (spec AIB-173i extension-gist-first, G1): the
// next unread item with a gist in today's edition, by rank, after the one the
// last popup opened on. The cursor, `aibytes-popup-last`, lives in
// chrome.storage.local under the existing `storage` permission and is written
// as soon as an item is chosen, so the next press moves on even if this popup
// closes in a second. Pure apart from the two storage calls, which take
// `chrome` so node --test drives them.
import { nextUnread } from "@aibytes/app-core/readHistory.js";
import { isRealDate } from "@aibytes/app-core/dates.js";

export const LAST_KEY = "aibytes-popup-last";

/** The cursor as stored, { date, item_id } and nothing else, or null if it is not one. */
export function asLast(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { date, item_id } = value;
  if (typeof date !== "string" || !isRealDate(date)) return null;
  if (typeof item_id !== "string" || !item_id) return null;
  return { date, item_id };
}

/** The items with a gist, in the order given: what up/down move through. */
export const gistItems = (items) => (Array.isArray(items) ? items : []).filter((item) => item && typeof item.gist === "string" && item.gist !== "");

/**
 * The item to open: after `last.item_id` when `last` is from today's edition
 * (`date`), otherwise from the top. Null when every item with a gist is read,
 * or there are none: the popup then opens on the list with the done state.
 * `items` is the edition in rank order.
 */
export function chooseItem({ items, isRead, last, date }) {
  const cursor = asLast(last);
  return cursor && cursor.date === date ? nextUnread(items, isRead, cursor.item_id) : nextUnread(items, isRead);
}

/** The stored cursor, or null if there is none, it is corrupt, or the storage fails. */
export async function readLast(chrome) {
  try {
    const found = await chrome.storage.local.get(LAST_KEY);
    return asLast(found?.[LAST_KEY]);
  } catch (error) {
    console.warn("chrome.storage.local:", error);
    return null;
  }
}

/** Store the cursor. A rejected write is logged, not thrown: this popup carries on. */
export async function writeLast(chrome, { date, item_id }) {
  try {
    await chrome.storage.local.set({ [LAST_KEY]: { date, item_id } });
  } catch (error) {
    console.warn("chrome.storage.local:", error);
  }
}
