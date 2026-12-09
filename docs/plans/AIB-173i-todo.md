# Task list: AIB-173i

Plan: `docs/plans/AIB-173i-plan.md`. Map and specs: `docs/specs/AIB-173i-*.md`.
Task ids match the ticket's checklist: T1.1 is item 1.1. Tick both together.

## Module 1 `read-history` (PR A)

### T1.1 readHistory.js
- **Description:** `READ_KEY`, `readEntries`, `localReadHistory`,
  `nextUnread`, `dwellTimer` as in the spec, test first.
- **Acceptance:** every case in the spec's Testing strategy passes.
- **Verify:** `npm test -w @aibytes/app-core`
- **Files:** `packages/app-core/src/readHistory.js`, `readHistory.test.js`

### T1.2 Export and extension storage
- **Description:** add `./readHistory.js` to app-core's exports, and an
  `extensionStorage(chrome, READ_KEY)` round-trip test.
- **Acceptance:** importable as `@aibytes/app-core/readHistory.js` from web
  and extension; no behaviour change.
- **Verify:** `npm test -w @aibytes/app-core && npm test -w @aibytes/extension && npm run build:web`
- **Files:** `packages/app-core/package.json`, `apps/extension/src/extensionStorage.test.js`

## Module 2 `ledger-gist-first-ui` (PR B)

### T2.1 `--chrome` and the framed shell
- **Acceptance:** token in light, dark and OS-dark blocks; `.redesign.is-framed`
  lays out the rail, the one sheet, the hairline and a 760px column as in the
  prototype; without the class nothing changes.
- **Verify:** `python3 -m unittest tests.test_design_system -v`; UI-kit at 1280 and 1920.
- **Files:** `tokens/token.css`, `styles.css`, `tests/test_design_system.py`

### T2.2 Open card (A3), read state and ReadTick
- **Acceptance:** `open` draws the accent border and notch; `read` fades to
  55% and restores on hover, focus and open; the tick shows only with
  `onMarkUnread` and is a labelled button.
- **Verify:** `npm test -w @aibytes/design-system`
- **Files:** `components/content/Card.*`, `ListRow.*`, `ReadTick.*`, `components.css`

### T2.3 GistPanel `nav` and `autoFocus`, GistNav
- **Acceptance:** `nav` renders before ×; `autoFocus={false}` leaves focus
  put; GistNav disables at the ends.
- **Verify:** `npm test -w @aibytes/design-system`
- **Files:** `components/content/GistPanel.*`, `GistNav.*`

### T2.4 Toolbar wrap
- **Acceptance:** at a feed width of 640px and under, two rows (count and
  date; order and search), nothing clipped.
- **Verify:** UI-kit at 1024 and 1280 with the panel open.
- **Files:** `components/navigation/Toolbar.*`, `components.css`

### T2.5 CopyLinkButton and ShareButton
- **Acceptance:** as the spec; Share renders nothing without `navigator.share`.
- **Verify:** `npm test -w @aibytes/design-system`
- **Files:** `components/content/CopyLinkButton.*`, `ShareButton.*`

### T2.6 Reader components
- **Acceptance:** ReaderBar, ReaderSlide (pinned action row, no-gist form),
  ReaderTabs (tablist), ReaderEnd render with their props.
- **Verify:** tests; UI-kit at 390 and 360, light and dark.
- **Files:** `components/reader/*`

### T2.7 Popup bar and action bar
- **Acceptance:** `PopupGistBar` All items mode with position and up/down;
  `onBack` mode unchanged; `PopupActionBar` `copyHref`.
- **Verify:** `npm test -w @aibytes/design-system && npm test -w @aibytes/extension`
- **Files:** `components/extension/PopupGistBar.*`, `PopupActionBar.*`

### T2.8 UI kit, readme, final check
- **Acceptance:** a Gist-first UI-kit screen (desktop framed, phone reader,
  popup); readme documents the pieces and the two visible changes; site
  built from the branch differs only in those two.
- **Verify:** `npm run preview:design-system`; `impeccable shot` of aibytes.io before and after at 1280 and 390.
- **Files:** `ui_kits/aibytes-app/*`, `readme.md`

## Module 3 `brand-icon` (PR C, extension PNGs ship with F)

### T3.1 Small-size choice
- **Acceptance:** local prototype `docs/ux/prototypes/AIB-173i-brand-icon/`
  with S1–S3 at 16, 32, 48, 128, 180px in tab, toolbar and home-screen
  mocks, light and dark; the publisher's pick recorded in the decision record.
- **Verify:** the publisher's answer.

### T3.2 BrandIcon in Ledger
- **Acceptance:** `BrandIcon` (`raised`/`small`, by size); AppHeader,
  Wordmark and ExtensionIcon use it.
- **Verify:** `npm test -w @aibytes/design-system`
- **Files:** `components/brand/BrandIcon.*`, `AppHeader.*`, `Wordmark.*`, `ExtensionIcon.*`

### T3.3 Generated icons
- **Acceptance:** `brand-icons.mjs` writes `favicon.svg`, `favicon.ico`,
  `apple-touch-icon.png` and the four extension PNGs from one source; a test
  checks the sizes.
- **Verify:** `node packages/design-system/scripts/brand-icons.mjs && npm test -w @aibytes/design-system && npm test -w @aibytes/extension && npm run build:web`
- **Files:** `packages/design-system/scripts/brand-icons.mjs`, `apps/web/public/*`, `packages/design-system/assets/extension/*`

### T3.4 Check by eye
- **Verify:** a browser tab, a phone home-screen bookmark, the Chrome toolbar, light and dark.

### T3.5 Publisher, by hand
- Substack publication icon; X and LinkedIn if wanted.

## Module 4 `app-desktop-home` (PR D)

### T4.1 home.js
- **Acceptance:** `shownGist`, next/prev over items with a gist, panel width
  formula, key filter; tested as the spec lists.
- **Verify:** `npm test -w @aibytes/web`
- **Files:** `apps/web/src/home.js`, `home.test.js`

### T4.2 Framed one-column feed
- **Acceptance:** feed pages are framed, one column at most 760px, no
  List/Grid switch; Saved keeps its switch; `aibytes-view` untouched.
- **Verify:** dev at 1280 and 1920.
- **Files:** `apps/web/src/App.jsx`, `app.css`

### T4.3 Default gist, j/k, panel nav
- **Acceptance:** first unread gist open on load, focus unmoved, URL
  unchanged, no event; j/k and up/down move with `replace`; card click as today;
  `?item=<id>` opens that item's gist; crossing 760px keeps the item.
- **Verify:** tests; dev with the Umami debug log.
- **Files:** `App.jsx`, `gistPanel.js`, `route.js` and their tests

### T4.4 Read wiring and Show gist
- **Acceptance:** dwell 3s, `markRead`, `gist-read {surface: desktop}`; the
  default gist shown with `counts: false`; `pagehide` wired as
  `() => timer.leave({ closed: true })` (never `timer.leave` itself); read
  cards with ticks on feed, Saved and weekly; × shows "Show gist".
- **Files:** `App.jsx`, `hooks.js` (`useReadHistory`), `siteText.js`

### T4.5 Categories, width, Copy link
- **Acceptance:** the category and search rule; stored or computed width;
  Copy link under the gist.
- **Files:** `App.jsx`, `GistActions.jsx`, `prefs.js`

### T4.6 Check
- **Verify:** 1280, 1440, 1920px, light and dark, against the prototype;
  `npm run build:web`; snapshot test unchanged.

## Module 5 `app-phone-reader` (PR E)

### T5.1 reader.js
- **Acceptance:** sequence, start item (`?item=`, else `?gist=`, else
  `nextUnread`), `?item=`/`?tab=` helpers, end counts; tested.
- **Files:** `apps/web/src/reader.js`, `reader.test.js`, `route.js`

### T5.2 Reader
- **Acceptance:** snap scrolling, observer, `replaceState`, dwell (start item
  `counts: false` unless linked; `pagehide` as `() => timer.leave({ closed: true })`;
  crossing 760px is not a move), `gist-read {surface: phone}`.
- **Files:** `apps/web/src/Reader.jsx`, `App.jsx`

### T5.3 Actions, tabs, end
- **Acceptance:** Save, Share, Copy link, Open source; Read / All items with
  `?tab=all` pushed; end screen.
- **Files:** `Reader.jsx`, `App.jsx`, `siteText.js`

### T5.4 Prerender
- **Acceptance:** snapshot unchanged; no flash of the list at ≤760px.
- **Verify:** `npm run build:web`; throttled reload at 390.

### T5.5 Check
- **Verify:** iOS Safari and Android Chrome, light and dark.

## Module 6 `extension-gist-first` (PR F)

### T6.1 next.js
- **Acceptance:** the item to open from items, read state and
  `aibytes-popup-last`; tested as the spec lists.
- **Files:** `apps/extension/src/popup/next.js`, `next.test.js`

### T6.2 Popup on the gist
- **Acceptance:** opens on the chosen gist, writes the cursor; All items,
  up/down, Copy link; done state.
- **Files:** `Popup.jsx`, `GistPanel.jsx`, `copy.js`

### T6.3 Read wiring
- **Acceptance:** read at 3s; read rows faded and ticked; tick marks unread.
- **Files:** `Popup.jsx`

### T6.4 Release
- **Acceptance:** `CHROMEWEBSTORE.md` notes; manifest test unchanged; five
  presses give five items in Chrome; the T3.3 icons in the same version.
- **Verify:** `npm test -w @aibytes/extension`; unpacked build by hand.
