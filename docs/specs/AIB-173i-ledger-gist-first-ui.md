# Spec: AIB-173i, module 2 `ledger-gist-first-ui`

Status: **approved 9 Dec 2026.** Amended 9 Dec 2026 after review: `aria-disabled`
at the ends of up/down, and the position announced. Module 2 of 6 in
`docs/specs/AIB-173i-capability-map.md`. Depends on nothing. Design:
`docs/decisions/product/AIB-173i-gist-first-home-design.md` (A3 B2 C3 D1 E2 F2
G1 H2). The prototype, `docs/ux/prototypes/AIB-173i-gist-first/`, is the
visual reference: `proto.css` is where each look was worked out, and is
rewritten here on tokens, not copied.

## Objective

Give Ledger every visual piece the three gist-first surfaces need, so modules
4, 5 and 6 only wire behaviour. Each piece is a prop or component that is off
or absent by default, so aibytes.io and the extension look the same after this
module as before, with two deliberate exceptions noted below.

Who: modules 4, 5 and 6, and anyone building on Ledger after them.

## The pieces

### Frame (B2)

- **Token `--chrome`**: `#e9edf5` light, `#0a0a0c` dark, in
  `tokens/token.css` in the light block, the `[data-theme="dark"]` block and
  the OS-dark block (the drift test checks all three agree).
- **`.redesign.is-framed`** on the app root (a class the app sets, not a
  component): the header and the rail take `--chrome`; the feed and the gist
  panel sit on one sheet (`--bg`) that starts at the rail, stops 12px from the
  right edge, has 14px top corners and a hairline (`--line`) between the feed
  and the panel. The rail's active category takes the sheet's tone. The
  workspace is laid out from the rail and the panel, not centred on the
  viewport (today's `margin-left: max(280px, …)` rule does not apply when
  framed), and the feed column is at most 760px, centred in what is left.
- Contrast: text on `--chrome` passes the same checks as on `--bg-elev` in
  `tests/test_design_system.py`.

### Cards (A3, C3)

- **`open` changes look (exception 1).** The open card gets a full 1px accent
  border (`--accent`) and a notch on its right edge pointing at the panel (a
  rotated square, 10px, bordered on two sides), instead of today's 3px inset
  edge. `open` is only set while the gist panel shows that card's gist, so
  this restyles a state the site already has, as decided (A3).
- **`read` and `onMarkUnread`** on `Card` and `ListRow`. A read card fades
  to 55% opacity and returns to full on hover, `:focus-within` and `open`. A
  16px circled tick (`ReadTick`, an 8px check in a 1px `--line-strong`
  circle) sits at the bottom right, on the source row's baseline, at full
  strength. It is a button: name and tooltip "Mark as unread"
  (`unreadLabel`, default from the copy key `web.unmark`), and pressing it
  calls `onMarkUnread`. Without `onMarkUnread` no tick is drawn.
- Both are absent by default.

### Gist panel

- **`nav`**: a node rendered in the panel bar after the page link and before
  ×. Ledger provides **`GistNav`** for it: "{n} of {total}" (`web.pos`) and
  two 28px icon buttons, up and down, named "Previous item" and "Next item"
  (`web.prev`, `web.next.label`), each `aria-disabled="true"` at the ends
  (not `disabled`, so keyboard focus is never dropped), with no action. The
  position is a polite live region. The same holds for `ReaderBar` and
  `PopupGistBar`.
- **`autoFocus`** (default `true`, today's behaviour): `false` mounts the
  panel without moving focus into it and without the return-focus-on-close
  (there is no opener).
- Width is unchanged in Ledger (460 default; the app passes `width`). The
  framed layout reads `--gist-panel-w` as today.

### Toolbar

- In a narrow feed (container width ≤ 640px) the toolbar wraps to two rows:
  count and date, then the order switch and search. Nothing is clipped.
  Today it clips the date, so this is **exception 2**, a fix.
- `onView` already hides the List | Grid switch when absent; no change.

### Gist actions

- **`CopyLinkButton`** (`href`, `label` = `share.copy`, `copiedLabel` =
  `share.copied`): copies `href` with `navigator.clipboard.writeText`, shows
  "Link copied" for 2 seconds in a polite live region, and falls back to
  selecting a read-only input if the clipboard is refused.
- **`ShareButton`** (`title`, `url`, `label` = `share.share`): calls
  `navigator.share`; renders nothing where `navigator.share` is missing; an
  `AbortError` (the reader dismissed the sheet) is silent.

### Phone reader (E2, F2), `components/reader/`

- **`ReaderBar`**: the logo (`BrandIcon` from module 3 when it lands; the
  current mark until then), "{n} of {total}" (`m.count`), up and down buttons
  (`m.prev`, `m.next`), a 2px progress line under it.
- **`ReaderSlide`**: one item, full height of the reader, `scroll-snap-align:
  start`; the item's source row and title, then the `GistView` (or the
  summary and source link when there is no gist); an action row pinned to the
  slide's bottom (`position: sticky`) with Save (`m.save`/`m.saved`),
  `ShareButton`, `CopyLinkButton` and "Open {source}" (`m.source`). The first
  slide can carry the hint "Swipe up for the next item" (`m.swipe`).
- **`ReaderTabs`**: Read and All items (`m.tab.read`, `m.tab.all`), fixed at
  the bottom, `role="tablist"`, the current one marked.
- **`ReaderEnd`**: "That's the {date} edition." and "{read} of {total} read."
  (`m.end.title`, `m.end.body`), with See all items and Back to the first item
  (`m.end.list`, `m.end.top`).

### Popup (G1, H2)

- **`PopupGistBar`** gains an "All items" mode: `onAll` (label `pop.all`),
  `pos` ("{n} of {total}", `pop.pos`), `onPrev`, `onNext` (labels
  `pop.prev`, `pop.nextlabel`). 40px, `--bg` with a `--line` bottom border.
  The existing `backLabel` / `onBack` mode stays for a gist opened from Saved.
- **`PopupActionBar`** gains `copyHref`, which adds a `CopyLinkButton`
  before View on Web. No Share in the popup.

## Strings

Every label above has a default from the prototype's `copy.js` by its key,
and every one is a prop, so the apps pass their own copy modules. Ledger keeps
no string the reader sees without a prop to change it.

## Tech stack

React 18 components in `packages/design-system/components/`, CSS in
`components.css` and `styles.css` on tokens only, each component with `.jsx`,
`.d.ts`, `.prompt.md` and a `node --test` file.

## Commands

```bash
npm test -w @aibytes/design-system
python3 -m unittest tests.test_design_system -v     # tokens, theme parity, contrast
npm run preview:design-system                      # then the UI-kit screens
npm test -w @aibytes/web && npm test -w @aibytes/extension   # nothing else changed
```

## Project structure

```
tokens/token.css                         --chrome, three blocks
styles.css                               .is-framed shell and sheet
components/content/Card.* ListRow.*      open (A3), read, onMarkUnread
components/content/ReadTick.*            new
components/content/GistPanel.*           nav, autoFocus
components/content/GistNav.*             new
components/content/CopyLinkButton.* ShareButton.*   new
components/navigation/Toolbar.*          two-row wrap
components/reader/ReaderBar|ReaderSlide|ReaderTabs|ReaderEnd.*   new
components/extension/PopupGistBar.* PopupActionBar.*   new props
ui_kits/aibytes-app/                     a "Gist-first" screen: desktop framed, phone reader, popup
readme.md                                the new pieces, and the two visible changes
```

## Code style

As the existing components: function components, props destructured with
defaults, class names `ldg-…` for new components, no inline colours.

```jsx
export function ReadTick({ onMarkUnread, label = "Mark as unread" }) {
  return (
    <button type="button" className="ldg-readtick" aria-label={label} data-tip={label} onClick={onMarkUnread}>
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6 9.5 3.6" /></svg>
    </button>
  );
}
```

## Testing strategy

- Each new component renders with its defaults and its props (server
  rendering, as `Card.test.js` does).
- `Card`/`ListRow`: `read` adds the class and the tick only with
  `onMarkUnread`; the tick is a button with the label.
- `GistPanel`: `autoFocus={false}` leaves `document.activeElement` alone;
  `nav` renders before the close button.
- `ShareButton` renders nothing without `navigator.share`.
- `CopyLinkButton` calls the clipboard and announces the copied label.
- `tests/test_design_system.py`: `--chrome` in all three blocks; contrast of
  `--text` and `--text-2` on `--chrome` in both themes.
- By eye: the UI-kit screen at 1280, 1920 and 390px, light and dark, against
  the prototype.

## Boundaries

- **Always:** tokens only; every new string a prop with a copy default;
  keyboard focus visible on the tick, nav and tabs; `prefers-reduced-motion`
  turns off scroll smoothing in the reader.
- **Ask first:** any further change to what the site looks like by default
  beyond the two exceptions; a new token beyond `--chrome`.
- **Never:** an override layer, a one-off colour, or app logic (read state,
  ranking) inside a component.

## Success criteria

- [ ] All pieces above exist with `.d.ts`, `.prompt.md` and tests; the suites
      pass.
- [ ] The UI-kit "Gist-first" screen matches the prototype at 1280, 1920 and
      390px in both themes.
- [ ] aibytes.io and the extension, built with this module, differ from
      today only in the open card (A3) and the narrow toolbar.
- [ ] `readme.md` documents the new pieces.

## Open questions

None.
