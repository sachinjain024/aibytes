# Capability map: AIB-173i, the gist-first home

Status: **draft, 9 Dec 2026, for review.** No module spec is written until the
map (module boundaries, dependency direction, build order) and the answers
below are approved. Progress is tracked in the ticket's checklist.

Source of the work: `.longclaw/tickets/AIB-173i/ticket.md`, and the design
approved on 9 Dec 2026 in
`docs/decisions/product/AIB-173i-gist-first-home-design.md` (A3 B2 C3 D1 E2
F2 G1 H2). The prototype, `docs/ux/prototypes/AIB-173i-gist-first/`, is the
reference for layout and behaviour, and its `copy.js` holds the agreed copy:
every reader-facing string in the module specs comes from there by key.

## Objective

Make every surface open on a gist instead of a list. Today a reader lands on
a feed of 30–50 cards and has to choose; the gists, which exist for almost
every item, are a click away. After this, the first unread gist is already
open: beside the feed on a wide screen, as the whole screen on a phone, and in
the popup each time the toolbar icon is pressed. Items the reader has read
fade, on every surface, and can be marked unread.

**Who:** aibytes.io readers on desktop and phone, and extension users.
**Success:** more gists read per visit (the `gist-panel-open` event and a new
read count), without losing the scan-the-list path.

What a reader can do when the map is done:

1. **Desktop (over 760px).** Land on one column of cards, at most 760px, with
   the first unread item selected (accent border and a notch) and its gist
   open beside it, in one sheet framed by the header and rail. Move with the
   panel's up/down buttons or `j`/`k`. Close the gist and keep the column; a
   new visit opens it again. Pick a category and the gist follows (kept if
   the item is in it, else that category's first unread).
2. **Phone (760px and under).** Land in the reader: one item's whole gist per
   screen, swiped up to the next, with "3 of 33" and up/down in the top bar,
   and Save, Share, Copy link and Open {source} pinned at the bottom of each.
   Switch to All items with the tabs at the bottom; a row opens the reader
   there.
3. **Extension.** Press the toolbar icon and the popup opens on the next
   unread item with a gist, by rank; press it again and it shows the next
   one. All items, up/down, Save, Copy link, View on Web.
4. **Everywhere.** A read card fades, with a small circled tick at its bottom
   right; the tick says "Mark as unread" and undoes it.

## Why a map rather than one spec

The work splits into groups that ship and are tested apart, in four places:
a pure module in `packages/app-core`, Ledger components in
`packages/design-system`, the site (`apps/web`, whose desktop and phone homes
are separate layouts behind the 760px breakpoint), and the extension. Read
state is the one piece all three surfaces consume, and it has no UI, so it
can land and be tested first with nothing visible changing.

## Modules

| Module id | Responsibility | Depends on |
|---|---|---|
| `read-history` | A pure module in `packages/app-core`, `readHistory.js`, with `node --test` coverage: the reader's read items, kept in browser storage under one key (`aibytes-read`), each entry `{ item_id, gist?, read_at }`. `isRead` matches by item id, or by gist slug so an item read in one edition counts as read when it reappears in another or in a weekly issue. `markRead`, `markUnread`, and pruning after 30 days. Every read is validated, so a corrupt entry is dropped, and a storage that throws behaves like an empty one, as `saves.js` does. A subscribe hook, so another tab's change arrives (the `storage` event). The extension uses it through `extensionStorage.js` with the read key added to what it copies. Local only in this version; sync is deferred (below). No visible change | — |
| `ledger-gist-first-ui` | The new visual pieces in Ledger, each with `.d.ts`, `.prompt.md`, a test and a UI-kit screen, every option off by default so aibytes.io is unchanged until the app modules opt in. **Frame:** a `--chrome` token in both themes (and the OS-dark block, which the drift test checks), and a `framed` shell where the header and rail share it round one rounded sheet. **Cards:** `Card` and `ListRow` take `selected` (A3: full accent border and a notch, replacing today's inset edge for the open card) and `read` with `onMarkUnread` (C3: fade to about 55%, restored on hover, focus and selection; a 16px circled tick at the bottom right in line with the source row, labelled "Mark as unread"). **Gist panel:** a `nav` slot in `GistPanel`'s bar before ×, a wider default (560px; up to 760px when the column leaves room), and `autoFocus` (default true, as today) so an opening the reader didn't ask for keeps focus where it is. **Toolbar:** wraps to two rows in a narrow column (count and date; then order and search). **Reader (phone):** the reader bar (logo, position, up/down), a reader slide with a pinned action row (Save, Share, Copy link, Open source), the Read / All items tab bar, and the end screen. **Popup:** a gist bar (All items, position, up/down) and Copy link in `PopupActionBar`; Share is not offered in the popup. **Shared:** `ShareButton` (shown only where `navigator.share` exists) and `CopyLinkButton` with its "Link copied" notice | — |
| `app-desktop-home` | `apps/web` over 760px. The feed is always one column of `Card`s at most 760px, centred in what the rail and panel leave; the List / Grid toggle is removed and the stored `aibytes-view` value is ignored (not deleted). On load the first unread item with a gist is selected and its gist opened, without taking focus and without a `gist-panel-open` event (or with `trigger: "default"`; open question 4). `j`/`k` and the panel's up/down move the selection; leaving an item or closing the panel marks it read (`read-history`). × keeps the column and shows "Show gist"; a new visit opens it again. A category keeps the open gist if its item is in it, else moves to that category's first unread; a closed panel stays closed. The panel width: 560px default, or what a 760px column leaves up to 760px; a width the reader dragged to is still kept (`aibytes-gist-panel-w`). Copy link under the gist. The prerendered feed snapshot from AIB-171i is unchanged: the default-open panel is client-side only | `read-history`, `ledger-gist-first-ui` |
| `app-phone-reader` | `apps/web` at 760px and under. The home is the reader: today's edition in ranked order, one whole gist per screen with scroll snapping, starting at the first unread item. The top bar's up/down and a swipe both move; moving on marks an item read. The Read / All items tabs; All items is the ranked list with read rows faded and ticked, and a row opens the reader there. Share uses the device's share sheet; Copy link copies the gist's aibytes.io URL. An item without a gist shows its summary and source. The last screen: "That's the {date} edition. {read} of {total} read." Where the reader is lives in the URL (open question 5), so Back and a shared link land on the same item. The prerendered snapshot is unchanged | `read-history`, `ledger-gist-first-ui` |
| `extension-gist-first` | `apps/extension`. A fresh popup opens on the next unread item with a gist after the last one shown, by rank (G1), with the whole gist (H2); the last-shown id is kept in `chrome.storage.local` so the next open moves on. The gist bar's All items goes to the list (it replaces the gist view's "← Today"); up/down move; Copy link and View on Web in the bottom bar. An item shown and moved on from, or left by closing the popup, is read. When every item is read the popup opens on the list with "You've read the {date} edition." The list fades and ticks read rows. No new permission: `storage` is already granted, and the frozen permission set stays as it is. `apps/extension/CHROMEWEBSTORE.md` records the change | `read-history`, `ledger-gist-first-ui` |

Not a module here: **the raised icon** (logo and favicon on the site, the
phone and the popup). It is AIB-162b's change, with its own open question on a
simpler 16 and 32px version; the prototype shows the target. See open
question 2.

## Build order

```
read-history ───────────┐
                        ├─► app-desktop-home ─┐
ledger-gist-first-ui ───┤                     ├─► (all three can ship apart)
                        ├─► app-phone-reader ─┤
                        └─► extension-gist-first
```

1. `read-history` and `ledger-gist-first-ui`, in either order. Neither
   changes anything a reader sees.
2. `app-desktop-home`, `app-phone-reader` and `extension-gist-first`, in any
   order, each its own PR. Desktop first is the suggestion: it carries the
   most of the design and is the easiest to check. The extension ships to
   readers only with a store update, so it can land on `main` and wait.

## Commands

```bash
npm test -w @aibytes/app-core          # read-history
npm test -w @aibytes/design-system     # Ledger component tests
python3 -m unittest discover -s tests -p test_design_system.py   # tokens, theme parity, contrast
npm test -w @aibytes/web               # the site
npm run build:web                      # the static build, one page per edition
npm test -w @aibytes/extension         # the extension, including the production manifest
npm run dev:web                        # check at 1280 and 390px, light and dark
npm run dev:extension                  # load apps/extension/dist unpacked
```

## Boundaries

- **Always:** Ledger owns the look (tokens only, no override layers); every
  string from the prototype's `copy.js`; tests beside the code they cover;
  `validate.py` untouched because `content/` does not change; check each
  surface at its real size in both themes before its PR.
- **Ask first:** syncing read history to the account (a Firestore rules
  change); any new extension permission (none is expected); changing the
  `gist-panel-open` event's shape; deleting a stored preference.
- **Never:** change `content/` or its schemas; take focus on a page load;
  add a permission to the extension without the publisher's yes.

## Out of scope (deferred)

- **Read-history sync** for signed-in readers, so the site and the extension
  agree: needs a rules change and a merge; local first, sync later.
- **The raised icon**: AIB-162b.
- **A daily counter and "hide read for 30 days" in the reader**, from
  AIB-165y: the approved design keeps read items in the sequence and fades
  them instead. See open question 1.
- **Swipe left/right between editions** on the phone: the reader moves within
  one edition.
- **Weekly issues and the Saved list in the reader**: this version covers
  today's edition.

## Open questions

1. **AIB-165y.** Its reading mode overlaps the phone reader and the popup,
   and its `readHistory` module is `read-history` here. Recommendation: this
   map absorbs it. Take its 30-day pruning and slug-or-id matching; keep the
   approved design's choice that read items stay in the sequence, faded,
   rather than being hidden. Close AIB-165y as superseded once this map is
   approved.
2. **The raised icon.** Recommendation: leave it to AIB-162b and do that
   ticket next, so the icon change ships across the site, the extension and
   the store at once, with its small-size decision.
3. **What counts as read.** The prototype marks an item read when the reader
   moves on from it or closes it. AIB-165y asked that a quick bounce not
   count. Recommendation: moving on with Next, `j`, a swipe or a click counts
   only after the gist has been on screen for 2 seconds; closing the panel or
   the popup counts after the same 2 seconds. The default-opened gist counts
   only once the reader moves on.
4. **Analytics.** The default-open would inflate `gist-panel-open`.
   Recommendation: no event for the default opening; one new event,
   `gist-read`, with `surface` (`desktop`, `phone`, `extension`) when an item
   is marked read. (The extension has no analytics today; it stays without.)
5. **The phone reader's URL.** Recommendation: `/?item=<id>` with
   `history.replaceState` as the reader moves, so Back leaves the reader
   rather than stepping through every item, and a link opens on that item.
