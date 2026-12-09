# Capability map: AIB-173i, the gist-first home

Status: **approved 9 Dec 2026**, with the answers under Decisions. Each module
has its own spec, `docs/specs/AIB-173i-<module id>.md`, and its own numbered
group in the ticket's checklist (1.x for module 1, and so on).
Amended 9 Dec 2026 after review: decisions 3 and 5 made exact (closing the
page, links across surfaces); the module rows aligned with the specs (`open`,
panel width, the popup's All items, the read rule).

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
| `read-history` | A pure module in `packages/app-core`, `readHistory.js`, with `node --test` coverage: the reader's read items, kept in browser storage under one key (`aibytes-read`), each entry `{ item_id, gist?, read_at }`. `isRead` matches by item id, or by gist slug so an item read in one edition counts as read when it reappears in another or in a weekly issue. `markRead`, `markUnread`, and pruning after 30 days. Also the two rules every surface shares: the 3-second dwell that makes an item read, and `nextUnread`, which picks the item a gist-first surface opens on. Every read is validated, so a corrupt entry is dropped, and a storage that throws behaves like an empty one, as `saves.js` does. A subscribe hook, so another tab's change arrives (the `storage` event). The extension uses it through `extensionStorage.js` with the read key added to what it copies. Local only in this version; sync is deferred (below). No visible change | — |
| `ledger-gist-first-ui` | The new visual pieces in Ledger, each with `.d.ts`, `.prompt.md`, a test and a UI-kit screen, every option off by default so aibytes.io is unchanged until the app modules opt in. **Frame:** a `--chrome` token in both themes (and the OS-dark block, which the drift test checks), and a `framed` shell where the header and rail share it round one rounded sheet. **Cards:** `Card`'s existing `open` state changes look (A3: full accent border and a notch, replacing today's inset edge), and `Card` and `ListRow` take `read` with `onMarkUnread` (C3: fade to about 55%, restored on hover, focus and selection; a 16px circled tick at the bottom right in line with the source row, labelled "Mark as unread"). **Gist panel:** a `nav` slot in `GistPanel`'s bar before × (`GistNav`), its width unchanged in Ledger (460px default; the app passes `width`), and `autoFocus` (default true, as today) so an opening the reader didn't ask for keeps focus where it is. **Toolbar:** wraps to two rows in a narrow column (count and date; then order and search). **Reader (phone):** the reader bar (logo, position, up/down), a reader slide with a pinned action row (Save, Share, Copy link, Open source), the Read / All items tab bar, and the end screen. **Popup:** a gist bar (All items, position, up/down) and Copy link in `PopupActionBar`; Share is not offered in the popup. **Shared:** `ShareButton` (shown only where `navigator.share` exists) and `CopyLinkButton` with its "Link copied" notice | — |
| `brand-icon` | The raised store icon (blue bolt tile, white outline, orange offset shadow) as aiBytes_' one icon, absorbing AIB-162b. A small-size version for 16 and 32px, chosen from a local review prototype first. Ledger's `BrandIcon` component, used by `AppHeader`'s logo mark, `Wordmark` and `ExtensionIcon`; the site's `favicon.svg`, `favicon.ico` and `apple-touch-icon.png`; the extension's toolbar and store icons (`assets/extension/icon-16/32/48/128.png`). The Substack publication icon is the publisher's, by hand | — |
| `app-desktop-home` | `apps/web` over 760px. The feed is always one column of `Card`s at most 760px, centred in what the rail and panel leave; the List / Grid toggle is removed and the stored `aibytes-view` value is ignored (not deleted). On load the first unread item with a gist is selected and its gist opened, without taking focus and without a `gist-panel-open` event (decision 4). `j`/`k` and the panel's up/down move the selection; moving on from an item after 3 seconds marks it read, and closing the tab does so only for a gist the reader opened, not the default one (decision 3). `?item=` links from the phone open that item's gist; crossing 760px keeps the current item (decision 5). × keeps the column and shows "Show gist"; a new visit opens it again. A category keeps the open gist if its item is in it, else moves to that category's first unread; a closed panel stays closed. The panel width, which the app passes to Ledger: the reader's stored width (`aibytes-gist-panel-w`) if there is one, otherwise `clamp(560, innerWidth − 250 − 760 − 48, 760)`. Copy link under the gist. The prerendered feed snapshot from AIB-171i is unchanged: the default-open panel is client-side only | `read-history`, `ledger-gist-first-ui` |
| `app-phone-reader` | `apps/web` at 760px and under. The home is the reader: today's edition in ranked order, one whole gist per screen with scroll snapping, starting at the first unread item. The top bar's up/down and a swipe both move; moving on marks an item read after 3 seconds, and closing the tab does so only for an item the reader reached or was linked to, not the default start (decision 3). The Read / All items tabs; All items is the ranked list with read rows faded and ticked, and a row opens the reader there. Share uses the device's share sheet; Copy link copies the gist's aibytes.io URL. An item without a gist shows its summary and source. The last screen: "That's the {date} edition. {read} of {total} read." Where the reader is lives in the URL (decision 5), so Back and a shared link land on the same item; a desktop `?gist=` link starts the reader on that gist's item. The prerendered snapshot is unchanged | `read-history`, `ledger-gist-first-ui` |
| `extension-gist-first` | `apps/extension`. A fresh popup opens on the next unread item with a gist after the last one shown, by rank (G1), with the whole gist (H2); the last-shown id is kept in `chrome.storage.local` so the next open moves on. The gist bar's All items goes to the list (it replaces the ×, as the approved design and `copy.js` `pop.all` show; in today's popup that place holds the "← Today" back button); up/down move; Copy link and View on Web in the bottom bar. Every gist the popup shows counts as the reader's own opening; it is marked read at 3 seconds through the dwell timer's `leave()`, since a closing popup cannot be relied on to write. When every item is read the popup opens on the list with "You've read the {date} edition." The list fades and ticks read rows. No new permission: `storage` is already granted, and the frozen permission set stays as it is. `apps/extension/CHROMEWEBSTORE.md` records the change | `read-history`, `ledger-gist-first-ui` |

Module numbers, used by the specs and the ticket's checklist: 1
`read-history`, 2 `ledger-gist-first-ui`, 3 `brand-icon`, 4 `app-desktop-home`,
5 `app-phone-reader`, 6 `extension-gist-first`.

## Build order

```
1 read-history ──────────┐
                         ├─► 4 app-desktop-home
2 ledger-gist-first-ui ──┼─► 5 app-phone-reader
                         └─► 6 extension-gist-first
3 brand-icon  (independent; ships whenever its small-size choice is made)
```

1. `read-history` and `ledger-gist-first-ui`, in either order. Neither
   changes anything a reader sees, apart from Ledger's open-card look (A3).
   `brand-icon` runs alongside; its new extension icons ride the same store
   update as module 6.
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
- **A daily counter and "hide read for 30 days" in the reader**, from
  AIB-165y: the approved design keeps read items in the sequence and fades
  them instead (decision 1).
- **Swipe left/right between editions** on the phone: the reader moves within
  one edition.
- **Weekly issues and the Saved list in the reader**: this version covers
  today's edition.

## Decisions (answered 9 Dec 2026)

1. **AIB-165y is absorbed.** Its 30-day pruning and its id-or-slug matching
   are in `read-history`. Read items stay in the sequence, faded, as the
   approved design shows; they are not hidden. AIB-165y is closed as
   superseded.
2. **The raised icon is done here**, as module 3 `brand-icon`. AIB-162b is
   closed as superseded, its checklist carried into module 3.
3. **What counts as read:** the gist has been on screen for **3 seconds** of
   visible time and the reader then moves on: up/down, `j`/`k`, a swipe, a
   card click, ×, All items, or a category or search that drops it. Closing
   or leaving the page (`pagehide`, the tab closing) counts only for a gist
   the reader opened, not for one the surface opened by default. In
   `read-history`: `show(item, { counts: false })` for a default opening, and
   `leave({ closed: true })` on `pagehide`. Desktop's default gist and the
   phone's unchosen start item are default openings; a `?gist=`/`?item=` link,
   a move, a click or a row is the reader's. In the extension every gist the
   popup shows is the reader's (an icon press is their act), and the popup
   calls `leave()` itself at 3 seconds because a closing popup cannot be
   relied on to write.
4. **Analytics:** no `gist-panel-open` for the default opening; one new event,
   `gist-read`, with `surface` (`desktop` or `phone`). The extension stays
   without analytics.
5. **The phone reader's URL:** `/?item=<id>`, updated with `replaceState`.
   Desktop writes `?gist=<slug>` (replace on move). Both surfaces read both:
   on desktop `?item=` opens that item's gist as `?gist=` would (ignored if the
   item has no gist or is not in the list); on the phone `?gist=` starts the
   reader on the item with that gist. Crossing 760px (a resize or rotation)
   keeps the current item. `nextUnread` with an `afterId` no longer in the
   list starts from the top.
