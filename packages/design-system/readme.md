> **Current app UI:** The approved static redesign supersedes conflicting historical visual rules below. `styles.css` is the app’s single stylesheet entry point and contains the current presentation, layout and accessibility utilities. All shared design values live in `tokens/token.css`; base rules live in `styles.css` and reusable component rules remain in `components/components.css`. Newsletter styles remain independent.

## Editing the current app UI

Edit `styles.css` for layouts, responsive rules and component states; edit `tokens/token.css` for shared design values. `apps/web/src/main.jsx` imports only `@aibytes/design-system/styles.css`; there is no separate app stylesheet or versioned stylesheet. The `tokens/` directory already belongs to Ledger; no separate redesign directory is needed.

`tokens/token.css` is the only palette, typography, spacing, shape and language-token source. It defines complete light/dark palettes, the OS fallback, and per-theme aliases. Links use `--link`; filled actions use `--accent` and `--accent-fg`, so neutral buttons do not make link text unreadable. `styles.css` loads the fonts and owns base/focus/layout rules. `components/components.css` owns reusable primitive styles. The former `fonts.css`, `colors.css`, `typography.css`, `spacing.css`, and `base.css` files have been removed; update this source rather than adding override layers.

`Card` and `ListRow` share `components/content/FeedItem.jsx`. `components/content/signals.jsx` holds the existing shared `Signals`, `LangDot`, `SOURCE_NAMES`, `fmtNum`, and comment-icon helpers. `FeedItem` imports them directly; `Card.jsx` re-exports them so existing imports remain compatible. Keep these helpers independent of `Card` and `FeedItem` to avoid a circular dependency. This extraction adds no new feature. The app shell, toolbar, navigation and filters live in `apps/web/src/Redesign.jsx`. Preserve edition loading, URL filters, ranking, persisted preferences, item links and actions. Dates and counts come from published content.

The current layout uses a 52px header, 250px desktop rail, 1200px maximum reading column, 20px mobile gutters, and 12px grid gaps. Navigation becomes a drawer at 760px. Inter is the UI face; Bricolage Grotesque is used for the brand and edition heading. Older UI-kit screens below remain historical examples.

Tests follow the existing co-location convention: `components/content/Card.test.js` sits beside `Card.jsx`, just as `imageUrl.test.js` sits beside `imageUrl.js`. It renders the real component to check preserved tags/language/TOP metadata, public display options, optional save controls, and safe destination links. It adds no app functionality and is not imported into the production browser bundle. `npm test -w @aibytes/design-system` discovers it automatically, including in CI.

Validate changes with `npm run build:web`, `npm test -w @aibytes/web`, `npm test -w @aibytes/design-system`, `python3 -m unittest discover -s tests -p test_design_system.py`, and `git diff --check`.

The redesign's edition search and `/` shortcut, tag search, removable filter chips, calendar, and responsive drawer are intentionally retained. Edition loading, URL filters, ranking and preference storage retain their original contracts. Grid presentation follows each card’s `story--grid` class, so shared cards and UI-kit previews receive the same styling without an app-wrapper dependency. Segmented controls draw keyboard focus inside their clipped boundaries. Card options (`signalsPos`, `tagStyle`, `maxTags`, `topToday`) remain supported; the daily feed explicitly selects source-row signals. Drawer state is cleared above 760px, and its lock/trap are active only while mobile navigation is visible.

## Redesign verification (2026-10-28)

Compared the fixed production build with pre-redesign commit `e2be0b4`, built in an isolated temporary checkout using the same installed dependencies. Combined minified JS: 180,250 → 180,198 bytes; gzipped JS: 58,872 → 59,271 bytes. CSS: 22,146 → 56,791 bytes; gzipped CSS: 4,378 → 10,949 bytes. The redesign adds 6,571 bytes of compressed CSS; JavaScript weight is effectively unchanged. No runtime dependencies or tracking/storage behavior were added by these fixes.

Three local browser navigation smoke runs per version measured time from navigation request to visible feed (including automation overhead): baseline 488/178/112ms; redesign 156/150/123ms. These checks showed no local responsiveness regression; they are not throttled production, LCP, INP or device benchmarks. Dock measurements are coalesced with animation frames and unchanged measurements do not update state.

Regression checks cover rendered card options, effective theme/alias contrast, theme parity, URL/filter/ranking/preferences utilities, and existing shared component contracts. Browser verification covers the drawer's mobile-to-desktop reset and focus restoration, mouse versus keyboard focus rings, edition paging, metadata rendering and the shared UI-kit page. No pre-existing issue required modification for this scoped work.

# Ledger — the aiBytes_ design system

Design system for **aiBytes_** (`aibytes.io`): a curated daily feed of AI resources for developers. Each day is an **edition** — a dated snapshot of launches, repos, news, and HN threads. Ledger serves three surfaces on the same content: the daily app, the weekly Beehiiv newsletter, and the Chrome extension (a popup today, a new tab later).

**Sources given:** `uploads/aibytes-app-product-spec.md` (App Product Spec v0.2.2) and `uploads/aibytes-design-system-brief.md` (design brief — wins on conflicts). No codebase, Figma, or font binaries were provided.

**One-liner:** The latest in AI for developers — launches, repos, threads, and news in one daily edition.

**The job of the main page:** let a developer scan 30–50 items in under three minutes and know, from the card alone, where each came from and whether it's worth a click.

## CONTENT FUNDAMENTALS

- **Tone:** dense, calm, honest, technical, quietly opinionated. Never playful-startup, never marketing.
- **Voice:** plain declarative sentences. Summaries are one line, factual, no adjectives-as-hype: "AI video editor inside ChatGPT with a real timeline and XML export."
- **Person:** the product speaks in neutral third person; direct address ("you") only in functional copy ("Sign in with Google to sync them to your account").
- **Casing:** sentence case everywhere. Category/tag labels are Title Case nouns ("Dev Tool", "Open Source"). No ALL CAPS except tiny mono labels (e.g. TOP).
- **Numbers and dates are content**, set in mono with tabular numerals: `▲776`, `+6.4k ★`, `Wed, Aug 27, 2026 · 39 items · updated 4h ago`. Numbering must encode something true — editions are dated, sections are counted; nothing decorative.
- **Emoji:** none in UI copy. The wordmark's ⚡ is the only pictogram; ▲ ★ ☆ 💬-style glyphs on cards are signal icons (we render ▲/★/comment as glyphs, not emoji).
- **Empty states are invitations, not mood:** "No Repos in this edition. ← Aug 26 had 9."
- **Newsletter heritage:** wordmark `⚡ aiBytes_` with trailing underscore in cobalt; hex section numbers (`0x01`) are a *newsletter-only* device — the app uses dates and counts instead.

## VISUAL FOUNDATIONS

- **Text is the interface.** Images are 40px accents in a fixed slot, never heroes or banners. No illustration, no photography.
- **Color:** neutral warm-grey field (`--bg` #F7F7F4 light / #0F1115 dark). One accent (cobalt `--accent`) for everything interactive; one hot (orange `--hot`) only for "top today" and the HN tile; yellow `--save` only in the filled star. Green `--success`, with `--success-fg` for the mark drawn on it, only in a confirmation tick (signed in, subscribed). Same layout in both themes — only the palette flips.
- **Type:** Bricolage Grotesque (500/700/800) for logo/headings/section titles; Inter with Linear-style tight tracking (`--tracking-body:-0.01em`) for body/UI (incl. chips and header nav, weight 500); JetBrains Mono for meta, signals, tags, dates, the edition bar. Scale 13/14/16/20/28 (+12 mono meta). Headings tracked slightly tight (−0.02em), mono slightly loose (+0.02em), tabular numerals on all mono.
- **Backgrounds:** flat fills only. No gradients, no glass, no textures, no patterns. One exception: the selected category in the desktop Sidebar keeps a faint horizontal gradient and soft shadow, so the current section reads as raised.
- **Borders & shadows:** 1px borders everywhere; **no shadows at rest**. Popovers (calendar, filter panel, card menu) may carry a soft drop shadow, since they float over the feed, and so may the Sidebar's selected category (above). Hover = border swaps to `--accent` + 1px lift (`translateY(-1px)`).
- **Hover states:** border-color change + subtle lift on cards; darker/lighter accent on links & buttons; `--surface-2` wash on chips.
- **Press states:** `--accent-active` (darker in light, deeper in dark); no shrink transforms.
- **Motion:** 120ms ease, color/border/transform only. `prefers-reduced-motion`: drop the lift, keep the color change. No bounces, no fades-in-on-scroll.
- **Radii:** 10px cards, 6px chips, 8px images, 2px focus-ring offset.
- **Spacing:** 4px base scale; card padding 16, grid gap 16, section gap 40. Content max-width 1200px centered; 20px mobile gutters.
- **Focus:** visible 2px `--accent` ring, 2px offset, on every interactive element. AA contrast in both themes (dark accent lifted to #6C86FF for this; text on dark-accent fills is dark `--accent-fg`).
- **Layout constants:** header + edition bar sticky together. Grid 3 cols ≥1200, 2 tablet, 1 mobile. No infinite scroll, no Load more — editions end with an end-card.
- **Transparency/blur:** none.
- **Signature element:** the **edition bar** — a dated, pageable ledger of days set in JetBrains Mono. Everything around it stays quiet.

## ICONOGRAPHY

- **No icon font, no icon library.** Iconography is limited to: (1) per-source marks, (2) signal glyphs, (3) a handful of functional strokes (star, arrows, sun/moon, calendar, ×) drawn as 1.5px-stroke inline SVGs matching text color.
- **Per-source marks** (`assets/marks/*.svg`, 40px tiles, theme-aware via CSS vars with fallbacks): `producthunt.svg` (orange P on white tile), `hackernews.svg` (white Y on `--hot` tile), `github.svg` (Octocat mark in `--text`), `techcrunch.svg` (green TC on white tile). Also inlined by the `SourceMark` component.
- **Signal glyphs:** ▲ upvotes/points, ★ stars, a stroked speech-bubble for comments — always mono, always with tabular numbers.
- **Emoji:** never. Unicode glyphs (▲, ·, ←, →) are used as typographic devices in mono strings.
- **The brand icon** (AIB-173i) is the one drawn mark: `BrandIcon`, the raised store icon (a `#285ed1` bolt tile, white outline, `#ff7a00` shadow down and right), and under 48px its small form S2 (no outline), so it stays crisp in a tab and the toolbar. Fixed colours in both themes, never tokens. Its shapes live in `components/brand/brandIcon.js`, the one source for the component and for every favicon and extension PNG. It leads `AppHeader`'s brand and `Wordmark`'s full and compact forms, in place of the ⚡, and draws `ExtensionIcon`. The letters stay typographic: `aiBytes_`, Bricolage Grotesque 800, underscore in `--accent`.

## Open decisions (section 11) — recommendations made and shown

1. **Top-today marker:** mono label `TOP` in `--hot-text` (the AA-safe text shade of `--hot`) in the meta row + 2px `--hot` left edge on the card. Shown on the ChatCut card. (Label carries meaning; edge makes it scannable in a grid.) → simplified to **left edge stripe + mono label**, pick shown in components card.
2. **Edition date as H1:** **yes** — the edition-bar date is the page `<h1>`; the wordmark is a link, not a heading. Encodes the truth that a page = a day.
3. **Repo language dot:** **reduced palette** — 8 muted hues mapped from GitHub's set, defined as tokens in the Card component, so dots never outshine the accent.
4. **Hex-numbered sections:** **no echo.** The app's section headings use name + mono count (`Repos · 9`). The mono count is the only rhyme with the newsletter's numbering.

## Index

- `styles.css` → fonts, base/accessibility, layouts, and component states; imports `tokens/token.css` and `components/components.css`
- `assets/marks/` — per-source SVGs (standalone, theme-aware)
- `components/brand/` — BrandIcon (and `brandIcon.js`, its shapes), Wordmark, SourceMark
- `components/navigation/` — the app shell: AppHeader, Sidebar, Toolbar, FilterPanel, ActiveFilters; and EditionBar (the toolbar's date picker), CalendarPopover. The app (`apps/web`) is built from these, so what ships and what Claude Design shows are the same components.
- `components/content/` — Card, ListRow, CardGrid / RowList / StatusMessage (`Feed.jsx`), ItemImage, SectionHeading, Tag, SaveStar, CardMenu, SaveBanner, EmptyState, EndCard, Dialog
- `components/forms/` — Button (`size="lg"` for the one sign-in on a page), Input
- `components/extension/` — the Chrome extension (AIB-76n): ExtensionIcon; the popup's PopupHeader, PopupFooter, PopupGistBar, PopupActionBar; the onboarding page's OnboardingStep (with OnboardingStatus) and PinAnimation; ExtensionPromo, the install box for Sidebar's `promo`. See `guidelines/extending-ledger.md`
- `ui_kits/aibytes-app/` — the screens + interactive `index.html`, shared `data.js`; 12–14 show saves and sign-in; 15 shows the newsletter prompt in `Dialog`; 16–18 show the gists (`GistPanel` beside the feed, the gist page, the phone sheet), with sample gists in `gists.js`; 19–21 show the Chrome extension (the popup, the onboarding page, the install box in the rail)

### Saves and sign-in (AIB-75v)

Every option is off unless passed, so a page that passes none renders as before.

- **Star position.** `Card` and `ListRow` take `starPos`: `"actions"` (default) keeps the star beside the ⋮ menu; `"visual"` puts it under the source icon (28px target, 16px glyph). Either way it renders only with `onToggleSave`.
- **Sidebar.** `onSaved` adds a `LIBRARY` section with a Saved row (filled `--save` star, `savedCount`, shown at 0). `savedActive` marks it the current page and no category.
- **AppHeader.** Signed out, `onSignIn` adds a `Sign in` control after the theme toggle. Signed in, `user` (`{ name, photoUrl? }`) with `onSignOut` shows a 30px avatar — the Google photo, or the initial when there is none or it fails — opening the account menu: name, "Signed in with Google", Saved (with `onSaved`) and Sign out. It shares `CardMenu`'s popover and dismissal.
- **Links in running text.** The base `a` rule inherits the text colour with no underline, which suits nav, card, row and button links but hides a link inside a sentence. A link in a paragraph of `.app-main`, or anywhere under `.ldg-prose`, takes `--link` with a 1px underline, thickened to 2px on hover (WCAG 1.4.1). Put prose outside a `<p>` or outside the shell (lists, the extension) under `.ldg-prose`.
- **SaveBanner.** A warning icon leads the centred message. `sticky` sticks it under the header over the rail and publishes its height as `--redesign-banner`; the rail, drawer, backdrop and toolbar are offset by `--redesign-top` (`--redesign-header` plus that height), so they clear it and move back up on dismissal. `--redesign-header` stays the masthead's height.
- `guidelines/` — foundation specimen cards, `extending-ledger.md`
- `SKILL.md` — agent skill entry point

## Caveats / intentional notes

- **Fonts:** no binaries provided; Inter and Bricolage Grotesque are loaded from Google Fonts in `styles.css`. The site and the extension serve them themselves from `@fontsource` and strip that `@import` at build (AIB-171i, AIB-76n), so a reader's browser never asks Google for them. The redesign uses Inter for metadata as well as UI; the historical mono specimens below are reference material.
- **Intentional additions:** `SourceMark`, `SaveStar`, `EndCard`, `EmptyState` as named components (the brief describes them inside other components; splitting keeps cards composable).
- **`ItemImage`** (added in the app build, not the Claude Design export) is the image slot shared by `Card` and `ListRow`: it requests each image at the slot's size from hosts that support it, and falls back to the source mark when an image is missing or fails to load.
- The newsletter's own system ("Bitmark") is *not* recreated here; Ledger is the app system, per the brief.
