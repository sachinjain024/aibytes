# Gist-first home: aibytes.io on desktop and phone, and the extension popup

- **Status:** approved 9 Dec 2026, spec and build not started
- **Decided:** 9 Dec 2026, from a clickable prototype with eight open choices
  over three rounds of feedback
- **Ticket:** AIB-173i (related: AIB-165y reading mode, AIB-162b the raised
  icon everywhere, AIB-159n mobile navigation, AIB-158v More-from rows)
- **Prototype:** `docs/ux/prototypes/AIB-173i-gist-first/`, a local file built
  on the live Ledger components over the 2026-12-08 edition with
  `node docs/ux/prototypes/AIB-173i-gist-first/build.mjs`. Its strings in
  `copy.js` are the agreed copy.

## Decision

| | Choice | Picked | Not picked |
|---|---|---|---|
| A | Desktop: the selected card | **A3 · full accent border and a notch pointing at the gist** | A1 · tinted fill · A2 · left accent edge (today's) |
| B | Desktop: the sidebar against the feed | **B2 · header and rail as one frame round a single sheet** | B1 · recessed rail · B3 · raised rail |
| C | Read items | **C3 · faded, with a circled tick that undoes it** (added in review) | C1 · faded only · C2 · dimmed title and a Read mark |
| D | Desktop: after the gist is closed | **D1 · one column stays** | D2 · back to grid or list |
| E | Phone: one item on screen | **E2 · the whole gist, scrolled** | E1 · short card, full gist as a sheet |
| F | Phone: getting to the list | **F2 · Read and All items tabs at the bottom** | F1 · All items button at the top |
| G | Popup: which item each open shows | **G1 · the next unread, by rank** | G2 · any unread of the top ten |
| H | Popup: the gist | **H2 · the whole gist** | H1 · short, full gist on demand |

## How it behaves

**Read state.** An item counts as read when the reader moves on from its gist
(the next or previous item, another card, a category that does not hold it) or
closes the gist. It is kept per browser, `{ id: when }`, in `packages/app-core`
beside saves, so the site and the extension share the code but not the data
unless sync is added (open below). A read card fades to about 55% and comes
back on hover, focus or selection. At its bottom right a 16px circled tick, in
line with the source and counts, stays at full strength: hovering or focusing
it says "Mark as unread", and pressing it brings the card back.

**Desktop.**
- The home is one column of cards, at most 760px wide, with the first unread
  item selected and its gist open beside it on every visit. The List | Grid
  toggle goes: there is only one layout.
- The header and the rail share a darker frame tone (`--chrome`, a new token:
  `#e9edf5` light, `#0a0a0c` dark). The feed and the gist sit on one sheet
  inside it, rounded at both top corners and 12px in from the right, with a
  hairline between them. The rail's selected category takes the sheet's tone.
- The selected card has a full accent border and a notch on its right edge
  pointing at the gist; no bar down one side.
- The gist panel opens at 560px, and on a wide screen at whatever the 760px
  column leaves, up to 760px. Past about 1900px the column stays centred with
  margins. The reader can still drag its edge.
- The panel's bar holds the gist's link, then "4 of 33" with up and down
  buttons (Previous item, Next item; `k` and `j`), then ×. Up and down, not
  left and right: the feed is a vertical list, and left and right would read
  as the previous and next edition. Under the gist: Save, Copy link, Next.
- × closes the panel and leaves the column centred, with Show gist to bring
  it back. A new visit opens it again.
- A category in the rail keeps the open gist when its item is in that
  category; otherwise the gist moves to the category's first unread item. A
  closed panel stays closed. The position and `j`/`k` count within the category.
- In a narrow column the toolbar wraps to two rows: the count and the date,
  then Ranked | Grouped and search. Nothing is clipped.
- Opening by default must not take keyboard focus; only a click on a card
  moves focus into the panel.

**Phone.**
- The home is the reader: one item's whole gist per screen, scrolled, with the
  next item snapping in when its top reaches the screen.
- The top bar: the logo, "3 of 33", up and down buttons. A 2px progress line
  under it. The first item carries "Swipe up for the next item".
- An action row pinned at the bottom of each item: Save, Share (the device's
  share sheet), Copy link, Open {source}.
- Read and All items tabs at the bottom of every screen. All items is the
  ranked list with read rows faded and ticked; a row opens the reader there.
- The last screen: "That's the {date} edition. {read} of {total} read." with
  See all items and Back to the first item.

**Extension popup.**
- Each click on the toolbar icon opens a fresh popup on the next unread item
  with a gist, in ranked order; once all are read it shows the list with
  "You've read the {date} edition."
- Under the header, a light bar on the gist's own background: All items at the
  left (it replaces the ×), then "3 of 33" with up and down buttons.
- The whole gist scrolls. The bottom bar: Save, Copy link, View on Web. No
  Share in the popup.

**The icon.** The logo and the favicon take the raised store icon (blue bolt
tile, white outline, orange offset shadow) in place of the flat bolt and the
⚡, on the site, the phone and the popup. This is AIB-162b's change.

**The small sizes: S2** (publisher, 9 Dec 2026, from the review prototype
`docs/ux/prototypes/AIB-173i-brand-icon/`, A2). Under 48px the icon drops the
white outline: the blue tile sits straight on its orange shadow, offset on
whole pixels (2px at 16, 4px at 32), with a larger bolt. From 48px up it is the
full raised icon. S1 (the raised icon at every size) and S3 (the flat tile
with a 1px orange edge) were not chosen. Two calls made in the prototype and
kept:

- The apple-touch icon (180px) is the raised icon inset on an opaque white
  square, since iOS fills transparency with black.
- At 48px and up, including the 128px extension icon, the raised icon is drawn
  full-bleed, without the store icon's transparent margin.

## Ledger changes the build needs

- `--chrome` token in both themes, and the frame and sheet in `styles.css`.
- `Card` / `ListRow`: the A3 selected state (replacing today's inset edge for
  the open card) and a read state with the tick control.
- `GistPanel`: a slot in its bar for position and up/down, a wider default,
  no focus grab when opened by default.
- `Toolbar`: the two-row wrap in a narrow column.
- `Wordmark` and `AppHeader`: the raised icon.
- Popup: the gist bar with All items and up/down; Copy link in
  `PopupActionBar`.

## Open for the spec

- AIB-165y (reading mode, daily counter, hide read for 30 days) overlaps the
  phone reader and read state: absorb it here or build on it.
- Whether read state syncs for signed-in readers, so the site and the
  extension agree.
- How long read state is kept (AIB-165y proposes 30 days).
