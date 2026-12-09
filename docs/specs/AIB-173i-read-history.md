# Spec: AIB-173i, module 1 `read-history`

Status: **approved 9 Dec 2026.** Module 1 of 6 in
`docs/specs/AIB-173i-capability-map.md`. Depends on nothing. Design:
`docs/decisions/product/AIB-173i-gist-first-home-design.md`. Absorbs the
`readHistory` part of AIB-165y (map decision 1).
Amended 9 Dec 2026 after review: `leave(opts)` and what `counts: false`
changes (closing does not mark a default opening read); `nextUnread` with an
`afterId` that is no longer in the list.

## Objective

Every gist-first surface needs to know which items this reader has read: the
site to fade them and to open on the first unread one, the extension to open
on the next unread one each time. This module is that knowledge, as a pure
module in `packages/app-core` with no UI, plus the two rules every surface
applies the same way: **when** an item becomes read (the 3-second dwell) and
**which** item a surface opens on (`nextUnread`).

Who: the three app modules (4, 5, 6). Readers see nothing until one of those
ships.

Success looks like:

- An item marked read stays read across a reload, a new tab, and another
  edition or weekly issue that carries the same gist.
- Marking it unread brings it back everywhere in this browser.
- Entries older than 30 days are gone the next time the store is read or
  written.
- A store that is empty, corrupt, hand-edited, full or blocked never breaks a
  render: nothing is read, and marking still works for the page view.
- A change in one tab reaches the others without a reload; in the extension, a
  change the site made does not (they are separate stores, map Out of scope).

### Not in this module

- Fading cards, the tick, any UI: module 2.
- Calling `markRead` from a surface: modules 4, 5 and 6.
- Syncing to the account: deferred (map Out of scope).

## What gets stored

One storage key, `aibytes-read` (`READ_KEY`), a JSON array, newest first:

```json
[
  { "item_id": "hn-48211930-2026-12-08", "gist": "2026-12-08-claude-5-launch", "read_at": "2026-12-09T08:14:03.120Z" },
  { "item_id": "ph-chatcut-2026-12-08", "read_at": "2026-12-09T08:11:40.002Z" }
]
```

- `item_id`: the item's `id` from the edition. Required, a non-empty string.
- `gist`: the item's gist slug, when it has one. Optional.
- `read_at`: an ISO time. Required and parseable.

An entry that fails any of these is dropped on read. Duplicates keep the first
(newest) of each `item_id`. On the site the key is in `localStorage`; in the
extension it is in `chrome.storage.local` through `extensionStorage(chrome,
READ_KEY)` (module 6), as saves are.

**Pruning.** Entries whose `read_at` is more than 30 days before now are
dropped when the store is read, and the pruned list is written back on the
next write. **Cap:** at most 2,000 entries, oldest dropped first: about 40
editions' worth, comfortably under storage limits.

**Matching.** `isRead(item)` is true when an entry has the item's `id`, or
when the item has a `gist` and an entry has the same `gist`. So a story read
in Monday's edition shows as read when it reappears in the weekly issue.

## The interface (`packages/app-core/src/readHistory.js`)

```js
export const READ_KEY = "aibytes-read";
export const READ_DAYS = 30;
export const READ_CAP = 2000;
export const DWELL_MS = 3000;

/** The stored entries, newest first: valid, unexpired, the first of each item_id. */
export function readEntries(storage = browserStorage(), now = Date.now()) {}

/** The read store, the same shape as localSaves: a list, queries, writes and a subscription. */
export function localReadHistory(storage = browserStorage(), events = globalThis, now = () => Date.now()) {
  return {
    list,            // () => entries; the same array until something changes
    isRead,          // (item) => boolean, by id or gist slug
    markRead,        // (item) => { kept }; a no-op if already read, except that an entry read by id alone gains the item's gist
    markUnread,      // (item) => { kept }; removes every entry matching by id or gist
    subscribe,       // (listener) => unsubscribe; own writes and other tabs' `storage` events
  };
}

/** The item a gist-first surface opens on: the first unread item with a gist
 *  after `afterId` in `items` (already in rank order), wrapping to the top and
 *  round to `afterId` itself;
 *  from the top when `afterId` is null or not in `items`; null when every
 *  item with a gist is read. */
export function nextUnread(items, isRead, afterId = null) {}

/** The 3-second rule (map decision 3). One timer per page, with a view for each
 *  surface: on the site the desktop home and the phone reader share one
 *  (apps/web dwell.js, held by hooks.js pageDwell), so crossing 760px pauses
 *  and resumes it and one dwell is one read; the popup has its own. */
export function dwellTimer({ ms = DWELL_MS, now = () => Date.now(), onRead }) {
  return {
    show(item, { counts = true } = {}),  // an item's gist is now on screen; `counts: false` for a default opening
    hide(),                              // the page or popup is hidden: time stops
    resume(),                            // visible again: time runs
    leave({ closed = false } = {}),      // the reader moved on (or, closed: true, closed the page): onRead(item)
                                         // if it was on screen ≥ ms, unless closed and shown with counts: false
    elapsed(),                           // ms the current item has been on screen
  };
}
```

`dwellTimer` is pure: the surface calls `show` when a gist comes on screen,
`hide`/`resume` on `visibilitychange`, `leave()` when the reader moves on, and
`leave({ closed: true })` on `pagehide`. A `show` while another item is current
is a `leave()` of that one first.

The rule (map decision 3): an item becomes read when its gist was on screen
for at least 3 seconds of visible time and the reader then moves on: up/down,
j/k, a swipe, a card click, ×, All items, or a category or search that drops
it. Closing or leaving the page counts only for a gist the reader opened.

- `leave()`: `onRead(item)` if visible time ≥ `ms`, whatever `counts` was.
- `leave({ closed: true })`: the same, except that an item shown with
  `counts: false` (a gist the surface opened by default, not the reader) is
  never marked read.

The timer never calls `onRead` on its own. Module 6 calls `leave()` itself
when `elapsed()` reaches 3 seconds, because a closing popup cannot be relied
on to finish a write (see its spec).

## Tech stack

Plain ES modules, no dependencies, like `saves.js`. `browserStorage()` from
`storage.js`. Node's built-in test runner.

## Commands

```bash
npm test -w @aibytes/app-core
npm test -w @aibytes/extension    # extensionStorage with READ_KEY
```

## Project structure

```
packages/app-core/src/readHistory.js        the module
packages/app-core/src/readHistory.test.js   its tests
packages/app-core/package.json              "./readHistory.js" in exports
apps/extension/src/extensionStorage.test.js one case for READ_KEY (the adapter is unchanged)
```

## Code style

As `saves.js`: a header comment naming the spec, validated reads, injectable
`storage`, `events` and `now`, JSDoc on each export, no classes.

```js
export function asEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  const { item_id, gist, read_at } = entry;
  if (typeof item_id !== "string" || !item_id) return null;
  if (typeof read_at !== "string" || Number.isNaN(Date.parse(read_at))) return null;
  return typeof gist === "string" && gist ? { item_id, gist, read_at } : { item_id, read_at };
}
```

## Testing strategy

`node --test`, an in-memory storage and a fake clock, as `saves.test.js`:

- Round trip: `markRead` then `isRead`, by id and by gist slug across two
  item objects with different ids.
- `markUnread` removes id and gist matches; `isRead` is then false for both.
- Invalid JSON, a non-array, entries missing fields: read as empty or dropped.
- Storage whose `getItem`/`setItem` throw: `isRead` false, `markRead` returns
  `{ kept: false }` and `isRead` is true for the page view.
- Pruning at 30 days (29 days 23h kept, 30 days 1 min dropped) and the cap.
- A `storage` event for the key, and for `null` (cleared), notifies
  subscribers; other keys do not.
- `nextUnread`: from the top, after an id, wrapping, skipping items without a
  gist, from the top when `afterId` is not in `items` (an item hidden by
  `hide.py`, or filtered out), null when all are read, null on an empty list.
- `dwellTimer`: under 3s no call; at 3s a call; hidden time not counted;
  `counts: false` then `leave()` after 3s calls; `counts: false` then
  `leave({ closed: true })` after 3s does not call; `counts: true` then
  `leave({ closed: true })` after 3s calls; `show` of a second item leaves
  the first.

## Boundaries

- **Always:** validate every read; never throw into a render; keep the
  `localSaves`-style interface so a synced store can implement it later.
- **Ask first:** a different key name; storing anything beyond id, gist and
  time; syncing to Firestore.
- **Never:** store titles, URLs or anything that says what the reader read
  beyond ids; read from or write to the network.

## Success criteria

- [ ] `readHistory.js` exports the interface above, with `node --test` cases
      for every bullet in Testing strategy, all passing.
- [ ] `@aibytes/app-core` exports `./readHistory.js`.
- [ ] `extensionStorage(chrome, READ_KEY)` round-trips the key in its tests.
- [ ] No change in `apps/web` or `apps/extension` behaviour.

## Open questions

None.
