# Spec: AIB-173i, module 5 `app-phone-reader`

Status: **approved 9 Dec 2026.** Module 5 of 6 in
`docs/specs/AIB-173i-capability-map.md`. Depends on 1 `read-history` and 2
`ledger-gist-first-ui`. Design: `docs/decisions/product/AIB-173i-gist-first-home-design.md`
(E2 F2); prototype `docs/ux/prototypes/AIB-173i-gist-first/` (`#view=phone`).
Amended 9 Dec 2026 after review: which slides count as the reader's own
opening, `visibilitychange` and `pagehide`; `?gist=` links from desktop;
crossing 760px keeps the current item.
Amended 9 Dec 2026 after review of PR #96: `proximity` snapping, with
`mandatory` as the device-check fallback; the prerender is `createRoot` with a
`reader-pending` guard, not hydration; the end screen's date is the
prototype's short date; the start item stays pinned until the reader's first
interaction; gists load in a window round the item on screen.

## Objective

On a phone (760px and under), aibytes.io opens as a reader: one item's whole
gist per screen, and a swipe up brings the next. The list is one tab away.

Who: phone readers of a daily edition (`/`, `/YYYY-MM-DD`). Weekly issues,
Saved and gist pages are unchanged.

Success looks like:

- At 390px the home shows the first unread item's gist full screen, with
  "3 of 33" and up/down at the top and the action row at the bottom.
- A swipe up (or the down button) snaps to the next item; the URL becomes
  `/?item=<id>` without a new history entry.
- After 3 seconds on an item, moving on marks it read.
- The All items tab shows the ranked list with read rows faded and ticked; a
  row opens the reader on that item.
- The last screen reads "That's the Dec 8 edition. 12 of 33 read.", and the
  top bar shows the date ("Tue, Dec 8") in place of the position.

## Behaviour

**The sequence.** The edition's items in rank order (`rankedItems` from
`order.js`, whatever the Ranked | Grouped preference), with the active
category applied if the URL has one, hidden items left out. Read items stay
in the sequence. Items without a gist are included: their slide shows the
summary and "Open {source}".

**Where it starts.** `?item=<id>` if it names an item in the sequence;
otherwise `?gist=<slug>` (desktop's parameter) if an item in the sequence has
that gist, the reader starting on that item; otherwise
`nextUnread(sequence, isRead)`; otherwise the first item. The phone reads both
parameters and writes only `?item=` (`replaceState`); the first slide change
drops `?gist=`.

**Crossing 760px.** A resize or rotation keeps the current item. Going from
desktop to the phone starts the reader on the open gist's item; going from the
phone to desktop opens the current item's gist (module 4). Crossing is not a
move: the dwell timer is not left, and the item keeps its `counts` and its time
on screen. The page has one read store and one dwell timer, shared by the
desktop home and the reader (`hooks.js` `readHistory` and `pageDwell`; the
timer is `dwell.js`): the surface on screen drives it, the one going pauses it,
and the one coming carries on with the same item, so one dwell sends at most
one `gist-read`, with the `surface` it ended on.

**The reader.** A vertical scroll container with `scroll-snap-type: y
proximity` (Ledger's `.ldg-reader`); each `ReaderSlide` is at least the
container's height and longer gists scroll inside the flow, the next one
snapping in when its top reaches the top (E2). Proximity, because a gist many
screens long must scroll freely and never be skipped. If the real-phone check
finds swipes stopping between two items, switch to `mandatory` (one line in the
app's `reader.css`) and check again. `ReaderBar` at the top: the position, the progress line, and
up/down, which scroll to the previous and next slide (instant under reduced
motion). The first slide shows "Swipe up for the next item" until the reader
has moved once (kept in `sessionStorage`).

An `IntersectionObserver` (threshold 0.6, measured against the screen: the
slide across a line 40% down the scroller, so the slide that fills 60% of it)
decides which slide is current.
On change: `replaceState` to `?item=<id>` (on top of the existing route and
filters), the previous item is `leave()`d, and the dwell timer `show`s the new
one. `onRead` calls `markRead` and sends `gist-read` with `{ surface:
"phone" }`.

Which slides count (decision 3): the start item the reader lands on without
choosing it (from `nextUnread` or the first item) is shown with `counts:
false`. An item reached by a swipe, the up/down buttons or a row in All items
is `counts: true`, and so is the start item of a `?item=` or `?gist=` link,
which counts as the reader opening it. `hide`/`resume` on `visibilitychange`;
`leave({ closed: true })` on `pagehide`, so closing the tab marks the
reader's own openings read after 3 seconds but never the default start.

**Actions.** Save; Share (the device's share sheet, with the gist's title and
`https://aibytes.io/gists/<slug>/`); Copy link (the same URL); Open {source}
(the item's link, new tab). For an item without a gist, Share and Copy link
use the item's own link.

**Tabs.** `ReaderTabs` at the bottom: Read (the reader) and All items. All
items is today's phone feed (header, toolbar, filters, `ListRow`s) with read
rows faded and ticked; a row's click opens the reader on that item instead of
the full-screen gist dialog. The tab is in the URL as `?tab=all` (pushed, so
Back returns to the reader).

**The end.** After the last item, `ReaderEnd`: "That's the {date} edition."
with the prototype's short date ("Dec 8", `m.end.title`), "{read} of {total}
read." over the sequence, and the bar showing the date ("Tue, Dec 8") in place
of the position; See all items opens the All items tab, Back to
the first item scrolls to the top.

**The prerender.** The prerendered snapshot (AIB-171i) stays the feed, for
search engines and for no-JS, and is unchanged. Feed pages mount with
`createRoot` (only gist pages hydrate), whose first commit replaces the
snapshot. Until then, a head script in `index.html` marks a daily edition at
760px and under (not `?tab=all`) as `reader-pending`, and a CSS rule hides the
snapshot's list until the reader adds `is-reading` to the root, so the phone
never flashes the list. Without JavaScript nothing is marked. If the app never
comes, the script's 4-second timer (not a CSS animation, which reduced motion
turns off) unmarks the page and the list shows.

**Late gists.** Gist files load for the item on screen and two either side,
below first, the window moving with the reader. Until the reader's first own
touch, wheel, key, focus or button press, the start item is pinned: content
growing above it never moves it, and the observer never makes another item
current, counts it or writes it to the URL. After that, the growth above the
current slide is added to the scroll (the reader's own scroll anchoring; iOS
Safari has none).

## Commands

```bash
npm test -w @aibytes/web
npm run build:web
npm run dev:web     # 390x844 and 360x740, light and dark; also a real phone over the LAN
```

## Project structure

```
apps/web/src/reader.js          new, pure: the sequence, the start item, the ?item / ?tab URL helpers, the end counts
apps/web/src/reader.test.js     its tests
apps/web/src/Reader.jsx         the reader: slides, observer, bar, tabs, end
apps/web/src/App.jsx            mounts Reader on a phone feed page; All items tab
apps/web/src/route.js           itemParam, tabParam
apps/web/src/siteText.js        the m.* strings from the prototype's copy.js
```

## Code style

As module 4: decisions in `reader.js`, tested; the component wires the
observer and the timer.

## Testing strategy

- `reader.test.js`: the sequence with and without a category, hidden items
  dropped; the start for `?item=` valid, invalid, and absent; the start for
  `?gist=` matching an item, matching none, and beside `?item=` (`?item=`
  wins); whether the start counts (`?item=`/`?gist=` yes, `nextUnread` or the
  first item no); the item carried across 760px from desktop; all read; the
  end counts.
- `route.test.js`: `?item=` and `?tab=all` alongside existing filters.
- Snapshot test unchanged.
- By eye on a real phone (iOS Safari and Android Chrome): snap (proximity;
  `mandatory` if swipes stop between items), long gists, starting on a
  non-first item (a `?item=` link, or with earlier items read) and waiting for
  its gists to load without the reader moving, the sticky action row over the
  home indicator (`env(safe-area-inset-bottom)`), share sheet, copy, light and
  dark.

## Boundaries

- **Always:** Back leaves the reader rather than stepping through items; the
  device's text size is respected (no fixed heights on text).
- **Ask first:** hiding read items from the sequence; swiping between
  editions.
- **Never:** block the prerendered list for crawlers; take over a weekly or
  Saved page.

## Success criteria

- [ ] Each "Success looks like" bullet, on a real phone.
- [ ] Back from the reader goes to wherever the reader came from.
- [ ] `gist-read` arrives with `surface: phone`.
- [ ] Tests and the build pass; the snapshot is unchanged.

## Open questions

None.
