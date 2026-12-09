# Spec: AIB-173i, module 6 `extension-gist-first`

Status: **approved 9 Dec 2026.** Module 6 of 6 in
`docs/specs/AIB-173i-capability-map.md`. Depends on 1 `read-history` and 2
`ledger-gist-first-ui`. Design: `docs/decisions/product/AIB-173i-gist-first-home-design.md`
(G1 H2); prototype `docs/ux/prototypes/AIB-173i-gist-first/` (`#view=ext`).
Builds on `docs/specs/AIB-76n-extension-popup.md`.
Amended 9 Dec 2026 after review: the popup marks read by calling the timer's
`leave()` at 3 seconds, not `markRead` directly; every gist the popup shows
counts as the reader's own opening.
Amended 9 Dec 2026 after review: while the gist file loads, the bars show
around an empty, busy body, because `GistView` has no loading state; once the
reader has acted, the popup never opens a gist by itself or writes the cursor
for one; over a gist, the header's Saved button always goes to Saved.

## Objective

Each press of the toolbar icon opens the popup on a gist: the next unread item
of today's edition, by rank, a different one each time. All items, up/down,
Save, Copy link and View on Web are one click away.

Who: extension users. Reaches them with the next store version (with module 3's
icons).

Success looks like:

- First open of the day: the top-ranked item with a gist, its whole gist,
  "1 of 33" in the bar.
- Close and press the icon again: the next unread item after the last one
  shown.
- All items shows today's list with read rows faded and ticked.
- With every item read, the popup opens on the list with "You've read the
  8 December edition."
- `manifest.json` permissions are exactly what they were.

## Behaviour

**Storage.** Two keys in `chrome.storage.local`, both under the existing
`storage` permission:

- `aibytes-read`, through `extensionStorage(chrome, READ_KEY)` and
  `localReadHistory` (module 1). Separate from the site's.
- `aibytes-popup-last`: `{ "date": "2026-12-08", "item_id": "…" }`, the item
  the last popup opened on.

**Which item.** When the popup opens and today's edition is loaded (from the
cache first, as today): if `aibytes-popup-last.date` is today's edition,
`nextUnread(items, isRead, last.item_id)`; otherwise `nextUnread(items,
isRead)`. `items` is the edition in rank order. The chosen item is written to
`aibytes-popup-last` at once, so the next open moves on even if this one
closes in a second. If `nextUnread` returns null, the popup opens on the list
with the done state.

**The gist.** The gist bar (`PopupGistBar` in its All items mode): All items
(`pop.all`) on the left, then "{n} of {total}" and up/down, which move through
the edition's items with a gist and update `aibytes-popup-last`. The whole
gist scrolls (H2). `PopupActionBar`: Save, Copy link (`copyHref` = the gist's
aibytes.io URL), View on Web. While the gist file loads, the bars show around
an empty, busy body (`aria-busy`), because `GistView` has no loading state; if
it fails, the popup opens on the list (as a failed gist does today).

**Read.** The dwell timer from module 1. A gist the popup opens on an icon
press counts as the reader's own act, and so does a gist opened from a row:
both are shown with `counts: true`. A move (up/down, All items) calls
`leave()`, which marks the item read after 3 seconds. Closing the popup gives
no reliable moment to write, so the popup also calls `leave()` itself, on a
timeout, when `elapsed()` reaches 3 seconds; it never calls `markRead`
directly. The outcome is the decision's rule (read once it has been on screen
3 seconds and the reader has left), written early. No analytics.

**The list.** All items is today's list as now, with `read` and
`onMarkUnread` on each row and the heading "Today · {count} unread"
(`pop.list.head`). A row with a gist opens it in the gist view; its bar is in
All items mode. A gist opened from Saved keeps "← Saved" (`onBack`). The done
state: "You've read the {date} edition." and "The next edition is published
at 13:30 IST." (`pop.done`, `pop.done.body`).

**Store listing.** `apps/extension/CHROMEWEBSTORE.md` gets the change for the
release notes; no new permission justification is needed.

## Commands

```bash
npm test -w @aibytes/extension
npm run dev:extension    # load apps/extension/dist unpacked; press the icon five times
```

## Project structure

```
apps/extension/src/popup/next.js          new, pure: the item to open, from items, read state and the last-shown record
apps/extension/src/popup/next.test.js     its tests
apps/extension/src/popup/Popup.jsx        opens on the gist; All items; read wiring; done state
apps/extension/src/popup/GistPanel.jsx    the bar's All items mode, up/down, Copy link
apps/extension/src/copy.js                pop.* strings from the prototype's copy.js
apps/extension/CHROMEWEBSTORE.md          release note
```

## Testing strategy

- `next.test.js`: first open, the next open, wrapping, a stale `date`, all
  read, an edition with no gists, a missing or corrupt `aibytes-popup-last`.
- Read wiring, with a fake clock: the 3-second timeout calls `leave()` once
  and marks the item read; a move before 3 seconds marks nothing; a gist
  opened from a row is shown with `counts: true`.
- `extension.test.js`: the production manifest's permissions unchanged.
- `extensionStorage.test.js`: `READ_KEY` round trip (module 1).
- By hand in Chrome: five presses give five items in rank order; mark one
  unread from the list and it comes round again; read all and see the done
  state; light and dark.

## Boundaries

- **Always:** paint from the cache first; every new string from `copy.js`.
- **Ask first:** sharing read state with the site; analytics in the popup.
- **Never:** a new permission, host permission or content script; a network
  call the popup does not already make.

## Success criteria

- [ ] Each "Success looks like" bullet, in Chrome with the unpacked build.
- [ ] `npm test -w @aibytes/extension` passes, including the manifest test.
- [ ] `CHROMEWEBSTORE.md` updated for the release.

## Open questions

None.
