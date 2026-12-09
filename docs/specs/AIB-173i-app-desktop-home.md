# Spec: AIB-173i, module 4 `app-desktop-home`

Status: **approved 9 Dec 2026.** Module 4 of 6 in
`docs/specs/AIB-173i-capability-map.md`. Depends on 1 `read-history` and 2
`ledger-gist-first-ui`. Design: `docs/decisions/product/AIB-173i-gist-first-home-design.md`
(A3 B2 C3 D1); prototype `docs/ux/prototypes/AIB-173i-gist-first/` (`#view=web`).
Builds on the gist panel of `docs/specs/AIB-145y-app-gist-panel.md`.
Amended 9 Dec 2026 after review: closing the tab does not mark the default
gist read (`leave({ closed: true })`); `?item=` links from the phone; crossing
760px keeps the current item.

## Objective

On aibytes.io wider than 760px, the edition opens with a gist already showing:
one column of cards, the first unread item selected, its gist open beside it.
The reader reads down the edition with `j`/`k` or the panel's arrows, and the
cards they have read fade.

Who: desktop readers of a daily edition (`/`, `/YYYY-MM-DD`). The Saved page
and weekly issue pages keep today's layout, apart from read cards fading.

Success looks like:

- On load at 1280px: one column, the first unread item with a gist has the
  A3 border and notch, its gist is open in the panel, focus is still at the
  top of the page, and no `gist-panel-open` event was sent.
- `j` / `k` and the panel's down / up buttons move the selection and the gist
  together, scrolling the selected card into view.
- After 3 seconds on a gist, moving on marks the item read: its card fades
  and shows the tick; the tick marks it unread.
- × closes the panel and leaves the column centred with "Show gist"; reload
  opens it again.

## Behaviour

**Layout.** The app root gets `is-framed` (module 2). The feed is always one
column of `Card`s, at most 760px. The List | Grid switch is removed (`Toolbar`
gets no `onView`); the stored `aibytes-view` value is left in storage and
ignored on the feed. (The Saved page keeps its switch and the pref.)

**Shared links.** Desktop reads both parameters and writes only `?gist=`.
`?item=<id>` (the phone's parameter) opens that item's gist exactly as
`?gist=<its slug>` would. If the item has no gist or is not in the list,
`?item=` is ignored and the default opening applies. When both are present,
`?gist=` wins. The first move replaces the URL with `?gist=` alone.

**Which gist opens.** On a feed page with no `?gist=` or usable `?item=` in the URL and the panel
not closed in this page view, the app shows the gist of `nextUnread(items,
isRead)` from `read-history`, where `items` is the visible list (the current
category and search applied) in the order on screen. If every item with a gist
is read, the first item with a gist opens. If there is none, no panel.

- The default opening is **not written to the URL**: the page's URL, the
  canonical link and the prerendered feed snapshot (AIB-171i) are unchanged,
  and Back still leaves the site. The panel renders `?gist=` when there is
  one, otherwise the default.
- It mounts with `autoFocus={false}` and sends no `gist-panel-open`.
- It is shown to the dwell timer with `counts: false` (decision 3), so
  closing the tab never marks it read; moving on from it after 3 seconds
  does.

**Moving.** Down / `j` and up / `k` move to the next and previous item with a
gist in the visible list. A move writes `?gist=<slug>` with `replace`, so
history gets no entry per item and a reload lands on the same one. A card
click still opens as today (`planOpen`: a pushed entry and `gist-panel-open`).
`j`/`k` are ignored while focus is in a text field, a dialog is open, or a
modifier key is held. The selected card scrolls into view (`block:
"nearest"`, no smooth scroll under reduced motion). The position reads
"{n} of {total}" over items with a gist in the visible list.

**Read.** The dwell timer from `read-history`: `show` on each gist shown
(`counts: false` for the default opening, `counts: true` for a gist from the
URL, a move or a click), `hide`/`resume` on `visibilitychange`, `leave()` on a
move, a card click, ×, and a category or search that drops the item, and
`leave({ closed: true })` on `pagehide`. `onRead` calls
`markRead(item)` and sends `gist-read` with `{ surface: "desktop" }`. Cards
and rows take `read` and `onMarkUnread` from the store on the feed, the Saved
page and weekly issue pages.

**Closing.** × closes the panel (as today when `?gist=` is set; for a default
opening it sets a page-view flag) and shows "Show gist" (`web.reopen`) above
the column, which reopens the selected item with focus. The column stays one
column, centred. A new page view opens the panel again.

**Categories.** Choosing a category in the rail keeps the open gist when its
item is in the new list; otherwise the panel moves to that list's
`nextUnread`, and the old item is left (so it can become read). A closed panel
stays closed. Search behaves the same way.

**Crossing 760px.** A resize or rotation keeps the current item. Going from
the phone reader to desktop opens that item's gist in the panel, written as
`?gist=<slug>` with `replace`; going from desktop to the phone starts the
reader on the open gist's item (module 5). Crossing is not a move: the
dwell timer is not left, and the item keeps its `counts` and its time on screen.

**Width.** The panel opens at the reader's stored width
(`aibytes-gist-panel-w`) if there is one; otherwise at 560px, or, on a wider
screen, at whatever is left after the rail, a 760px column and the gaps, up
to 760px: `clamp(560, innerWidth − 250 − 760 − 48, 760)`. Past about 1900px
the column keeps 760px with margins.

**Actions under the gist.** Save, "Copy link" (`share.copy`, the gist's
`https://aibytes.io/gists/<slug>/`), and Next (`web.next`). No Share on
desktop.

## Tech stack

React 18 in `apps/web/src`, Ledger from module 2, `read-history` from module 1,
node `--test` for pure helpers.

## Commands

```bash
npm test -w @aibytes/web
npm run build:web
npm run dev:web     # 1280, 1440 and 1920px, light and dark
python3 packages/feed-schema/validate.py   # content/ untouched
```

## Project structure

```
apps/web/src/home.js          new, pure: which gist shows (url, closed, items, isRead), next/prev, panel width
apps/web/src/home.test.js     its tests
apps/web/src/App.jsx          FeedShell: is-framed, one column, default panel, j/k, read wiring, Show gist
apps/web/src/hooks.js         useReadHistory(store), as useSaves
apps/web/src/siteText.js      the new strings, from the prototype's copy.js
apps/web/src/GistActions.jsx  Copy link
```

## Code style

Logic that decides goes in a pure module beside `gistPanel.js` and is tested
there; `App.jsx` wires it.

```js
/** The gist the panel shows: the URL's (?gist=, or ?item= naming an item with a gist), else the default unless closed. */
export function shownGist({ urlSlug, urlItem, closed, items, isRead }) {
  if (urlSlug) return { slug: urlSlug, byDefault: false };
  const linked = urlItem && items.find((i) => i.id === urlItem && i.gist);
  if (linked) return { slug: linked.gist, byDefault: false };
  if (closed) return null;
  const item = nextUnread(items, isRead) ?? items.find((i) => i.gist);
  return item ? { slug: item.gist, byDefault: true } : null;
}
```

## Testing strategy

- `home.test.js`: `shownGist` for URL, closed, all read, none with a gist;
  `?item=` for an item with a gist (opens it, not by default), an item without
  one and an unknown id (both ignored), and `?gist=` beside `?item=`; the item
  carried across 760px from the phone;
  next/prev at the ends and across a category change; panel width at 1280,
  1440, 1920 and with a stored width.
- `route.test.js` / `gistPanel.test.js`: the replace-on-move URL, which drops
  `?item=`.
- Read wiring: `pagehide` on the default opening after 3s marks nothing;
  `pagehide` on a gist from the URL or a click after 3s marks it read.
- The feed snapshot test still matches (no default gist in the prerender).
- By eye at 1280 and 1920px, light and dark: against the prototype.

## Boundaries

- **Always:** focus stays put on load; Back never steps through items.
- **Ask first:** sending `gist-panel-open` for anything but a click; deleting
  `aibytes-view` from storage.
- **Never:** change `content/`; write the default gist into the prerendered
  HTML.

## Success criteria

- [ ] Each "Success looks like" bullet, checked at 1280px.
- [ ] Categories and search follow the rule above; a closed panel stays closed.
- [ ] `gist-read` arrives in Umami with `surface: desktop`; `gist-panel-open`
      only on clicks.
- [ ] Read cards fade on the feed, Saved and weekly pages.
- [ ] `npm test -w @aibytes/web` and `npm run build:web` pass; the snapshot is
      unchanged.

## Open questions

None.
