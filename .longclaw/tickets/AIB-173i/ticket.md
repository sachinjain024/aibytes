---
format: longclaw.ticket/v1
id: 49c52a25-c687-4ac2-858d-a6ab0c26e2c2
key: AIB-173i
title: "Gist-first home screen: desktop split view, mobile swipe reader, extension popup"
status: done
priority: p2
labels:
  - app
type: feature
created_at: 2026-12-09T10:49:05.331Z
updated_at: 2026-12-09T16:55:34.525Z
---

Redesign the aibytes.io home screen and the extension popup so they open on a gist instead of on the feed. Reported 2026-12-09.

**Order of work:** designs first (this ticket's first step), then a spec in `docs/specs/`, then the build. No code changes until the designs are approved.

## Desktop web (home screen)
- The default layout is the **card layout in a single column**.
- The **first card is selected** on load, and its **gist view** opens in a panel on the right.
- The selected card is clearly marked: a border, a left accent bar or an outline. The designs propose options.
- The gist panel has a close (×) button. Closing it shows the feed at full width. It is **open by default** on every visit.
- **The sidebar needs to look different from the feed.** Today the side nav and the background behind the cards look almost the same. Give them clear visual separation (surface tone, divider, elevation). Review this with the impeccable design skill.
- **Read cards fade slightly.** Read state is kept in localStorage.

## Mobile web
- The default screen is **the gist alone**, full screen. Swipe up to go to the next item, like a short-news reader app.
- The reader can still leave the gist view and browse the full list.

## Chrome extension popup
- The popup opens on **one item's gist**.
- **Each time the reader clicks the extension icon, it shows a different item:** the next unread one.
- The reader can close the gist (×) and see all the items, but every new popup opens on a gist.

## Related
- **AIB-165y** (reading mode on mobile and in the extension: one gist at a time, daily counter, hide read items for 30 days) covers much of the mobile and extension part, and its "what counts as read" and `readHistory` work is what the fade-on-read needs. Decide at spec time whether this ticket absorbs AIB-165y or builds on it.
- **AIB-159n** (seamless mobile navigation) and **AIB-158v** (More-from rows open the source, not the gist) touch the same flows.
- **AIB-141i** (list view: two-line summaries) changes the list rows this layout sits beside.

## Constraints
- Ledger (`packages/design-system`) owns the visual language. New states (selected card, read card, split layout) are Ledger changes, not one-off CSS in `apps/web`. Use the aibytes-design skill.
- The extension's permissions are frozen (`.claude/rules/extension.md`). Rotating items on each popup open must work with storage the popup already has.
- Read state lives in `packages/app-core` (browser storage), shared by the site and the extension, not in `apps/web/src`.

## Done when
- Designs for desktop, mobile and the extension popup, in light and dark, are approved.
- A spec in `docs/specs/AIB-<key>-…md` is recorded on this ticket.
- The build ships, checked at 1280px and 390px and in the popup.

## Checklist

- [x] Designs: desktop split view (single-column cards, selected-card marker, right-hand gist panel with close, read cards faded) <!-- longclaw:item=ck_636f536a -->
- [x] Designs: sidebar visually separated from the feed background; review with the impeccable design skill <!-- longclaw:item=ck_3249516a -->
- [x] Designs: mobile gist-first swipe-up reader, with a way back to the list <!-- longclaw:item=ck_059f8c93 -->
- [x] Designs: extension popup opens on a gist, a different item on each open, close to see all items <!-- longclaw:item=ck_20dfff5b -->
- [x] Designs approved by the publisher <!-- longclaw:item=ck_ce3ae4d9 -->
- [x] Decide the relationship with AIB-165y (absorb or build on it) <!-- longclaw:item=ck_a6f915f7 -->
- [x] Spec in docs/specs/, recorded on the ticket <!-- longclaw:item=ck_17f6688d -->
- [x] Implementation plan in docs/plans/AIB-173i-plan.md, then build in module order <!-- longclaw:item=ck_a272a488 -->
- [x] Checked at 1280px and 390px, in the extension popup, light and dark <!-- longclaw:item=ck_d813e007 -->
- [x] 1.1 read-history: readHistory.js (store, nextUnread, dwellTimer) with node tests (merged: #91) <!-- longclaw:item=ck_1c8d6fe4 -->
- [x] 1.2 read-history: app-core export, and extensionStorage round trip for aibytes-read (merged: #91) <!-- longclaw:item=ck_3a45a30b -->
- [x] 2.1 Ledger: --chrome token in all three blocks, and the framed shell (is-framed) (merged: #93) <!-- longclaw:item=ck_25f4cd80 -->
- [x] 2.2 Ledger: open card restyled to A3, and read + ReadTick on Card and ListRow (merged: #93) <!-- longclaw:item=ck_7bbf6e07 -->
- [x] 2.3 Ledger: GistPanel nav slot and autoFocus, and GistNav (merged: #93) <!-- longclaw:item=ck_521e421d -->
- [x] 2.4 Ledger: Toolbar two-row wrap in a narrow column (merged: #93) <!-- longclaw:item=ck_8b6c976f -->
- [x] 2.5 Ledger: CopyLinkButton and ShareButton (merged: #93) <!-- longclaw:item=ck_d5ec19b4 -->
- [x] 2.6 Ledger: phone reader components (ReaderBar, ReaderSlide, ReaderTabs, ReaderEnd) (merged: #93) <!-- longclaw:item=ck_a1c02dc7 -->
- [x] 2.7 Ledger: PopupGistBar All items mode, PopupActionBar copyHref (merged: #93) <!-- longclaw:item=ck_4eec51ba -->
- [x] 2.8 Ledger: UI-kit Gist-first screen, readme, contrast tests (merged: #93) <!-- longclaw:item=ck_52151139 -->
- [x] 3.1 Brand icon: local prototype of small-size versions S1-S3; publisher picks one (merged: #92) <!-- longclaw:item=ck_d864041d -->
- [x] 3.2 Brand icon: BrandIcon in Ledger, used by AppHeader, Wordmark and ExtensionIcon (merged: #92) <!-- longclaw:item=ck_595357be -->
- [x] 3.3 Brand icon: brand-icons.mjs writes favicons, apple-touch icon and extension PNGs (merged: #92) <!-- longclaw:item=ck_8546a135 -->
- [x] 3.4 Brand icon: checked in a browser tab, phone home screen and Chrome toolbar, light and dark <!-- longclaw:item=ck_622e0d07 -->
- [x] 3.5 Publisher: update the Substack publication icon (and X, LinkedIn if wanted) <!-- longclaw:item=ck_0d7b1a3f -->
- [x] 4.1 Desktop: home.js (shown gist, next/prev, panel width) with tests (merged: #97) <!-- longclaw:item=ck_4c5a5ec3 -->
- [x] 4.2 Desktop: framed one-column feed, List/Grid switch removed (merged: #97) <!-- longclaw:item=ck_b69cb091 -->
- [x] 4.3 Desktop: default-open gist (no focus, no URL, no event), j/k and panel up/down (merged: #97) <!-- longclaw:item=ck_ee59564f -->
- [x] 4.4 Desktop: read wiring with gist-read event; read cards on feed, Saved and weekly; Show gist (merged: #97) <!-- longclaw:item=ck_9ac250e1 -->
- [x] 4.5 Desktop: category and search rule, panel width, Copy link (merged: #97) <!-- longclaw:item=ck_04695fc9 -->
- [x] 4.6 Desktop: checked at 1280px by the publisher; 1440 and 1920px not tested (no device) <!-- longclaw:item=ck_81057f9c -->
- [x] 5.1 Phone: reader.js (sequence, start item, URL helpers) with tests (merged: #96) <!-- longclaw:item=ck_545db019 -->
- [x] 5.2 Phone: Reader with scroll snap, ?item= URL, dwell and gist-read (merged: #96) <!-- longclaw:item=ck_7367dbdb -->
- [x] 5.3 Phone: action row (Save, Share, Copy link, source), tabs, end screen (merged: #96) <!-- longclaw:item=ck_b051cfef -->
- [x] 5.4 Phone: prerendered snapshot kept, no list flash before the reader mounts (merged: #96) <!-- longclaw:item=ck_3464db8f -->
- [x] 5.5 Phone: checked on iOS Safari and Android Chrome, light and dark (merged: #96; checked by the publisher) <!-- longclaw:item=ck_24cab2ab -->
- [x] 6.1 Extension: next.js (item to open, last-shown record) with tests (merged: #95) <!-- longclaw:item=ck_93a26fd3 -->
- [x] 6.2 Extension: popup opens on the gist; All items, up/down, Copy link, done state (merged: #95) <!-- longclaw:item=ck_e91f9d5f -->
- [x] 6.3 Extension: read wiring at 3 seconds; read rows in the list (merged: #95) <!-- longclaw:item=ck_14684c9c -->
- [x] 6.4 Extension: CHROMEWEBSTORE.md, manifest test unchanged, checked in Chrome; ship with 3.x icons (merged: #95; popup checked by the publisher) <!-- longclaw:item=ck_d1c6eb1a -->

## Ticket References

<!-- longclaw:reference
id: ref_1ec0ed22
path: docs/ux/prototypes/AIB-173i-gist-first/aib-173i-gist-first.html
added_at: 2026-12-09T11:00:22.116Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[aib-173i-gist-first.html](../../../docs/ux/prototypes/AIB-173i-gist-first/aib-173i-gist-first.html)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_61e97665
path: docs/decisions/product/AIB-173i-gist-first-home-design.md
added_at: 2026-12-09T12:11:23.392Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-173i-gist-first-home-design.md](../../../docs/decisions/product/AIB-173i-gist-first-home-design.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_85f2bc30
path: docs/ux/prototypes/AIB-173i-gist-first/App.jsx
added_at: 2026-12-09T12:20:10.428Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[App.jsx](../../../docs/ux/prototypes/AIB-173i-gist-first/App.jsx)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_68c3bbba
path: docs/ux/prototypes/AIB-173i-gist-first/copy.js
added_at: 2026-12-09T12:20:10.470Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[copy.js](../../../docs/ux/prototypes/AIB-173i-gist-first/copy.js)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_a9a37dbf
path: docs/ux/prototypes/AIB-173i-gist-first/proto.css
added_at: 2026-12-09T12:20:10.508Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[proto.css](../../../docs/ux/prototypes/AIB-173i-gist-first/proto.css)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_e891b29d
path: docs/ux/prototypes/AIB-173i-gist-first/build.mjs
added_at: 2026-12-09T12:20:10.543Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[build.mjs](../../../docs/ux/prototypes/AIB-173i-gist-first/build.mjs)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_78bb9b81
path: docs/specs/AIB-145y-app-gist-panel.md
added_at: 2026-12-09T12:20:10.612Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-145y-app-gist-panel.md](../../../docs/specs/AIB-145y-app-gist-panel.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_9a851206
path: docs/specs/AIB-145y-ledger-gist-ui.md
added_at: 2026-12-09T12:20:10.695Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-145y-ledger-gist-ui.md](../../../docs/specs/AIB-145y-ledger-gist-ui.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_17696500
path: docs/specs/AIB-83x-single-column-view.md
added_at: 2026-12-09T12:20:10.730Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-83x-single-column-view.md](../../../docs/specs/AIB-83x-single-column-view.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_ec038835
path: docs/specs/AIB-76n-extension-popup.md
added_at: 2026-12-09T12:20:10.808Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-76n-extension-popup.md](../../../docs/specs/AIB-76n-extension-popup.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_d61d4601
path: docs/specs/AIB-76n-ledger-extension-ui.md
added_at: 2026-12-09T12:20:10.846Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-76n-ledger-extension-ui.md](../../../docs/specs/AIB-76n-ledger-extension-ui.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_6375c191
path: docs/specs/AIB-76n-app-core.md
added_at: 2026-12-09T12:20:10.883Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-76n-app-core.md](../../../docs/specs/AIB-76n-app-core.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_04912988
path: docs/specs/AIB-75v-app-local-saves.md
added_at: 2026-12-09T12:20:10.922Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-75v-app-local-saves.md](../../../docs/specs/AIB-75v-app-local-saves.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_9aeb7e6d
path: docs/specs/AIB-77u-app-side-nav.md
added_at: 2026-12-09T12:20:10.969Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-77u-app-side-nav.md](../../../docs/specs/AIB-77u-app-side-nav.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_02608303
path: docs/specs/AIB-77u-app-feed-order.md
added_at: 2026-12-09T12:20:11.094Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-77u-app-feed-order.md](../../../docs/specs/AIB-77u-app-feed-order.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_ae3b4d41
path: docs/aibytes-design-system-brief.md
added_at: 2026-12-09T12:20:11.141Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[aibytes-design-system-brief.md](../../../docs/aibytes-design-system-brief.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_2da9a2b7
path: docs/aibytes-app-product-spec.md
added_at: 2026-12-09T12:20:11.192Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[aibytes-app-product-spec.md](../../../docs/aibytes-app-product-spec.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_a8a7ea00
path: packages/design-system/readme.md
added_at: 2026-12-09T12:20:11.233Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[readme.md](../../../packages/design-system/readme.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_fa7424d2
path: docs/specs/AIB-173i-capability-map.md
added_at: 2026-12-09T12:22:48.389Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-173i-capability-map.md](../../../docs/specs/AIB-173i-capability-map.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_b899beda
path: docs/specs/AIB-173i-read-history.md
added_at: 2026-12-09T12:32:08.922Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-173i-read-history.md](../../../docs/specs/AIB-173i-read-history.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_8b4ff2ce
path: docs/specs/AIB-173i-ledger-gist-first-ui.md
added_at: 2026-12-09T12:32:08.969Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-173i-ledger-gist-first-ui.md](../../../docs/specs/AIB-173i-ledger-gist-first-ui.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_a219f451
path: docs/specs/AIB-173i-brand-icon.md
added_at: 2026-12-09T12:32:09.055Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-173i-brand-icon.md](../../../docs/specs/AIB-173i-brand-icon.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_28d8dc4f
path: docs/specs/AIB-173i-app-desktop-home.md
added_at: 2026-12-09T12:32:09.107Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-173i-app-desktop-home.md](../../../docs/specs/AIB-173i-app-desktop-home.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_380672dc
path: docs/specs/AIB-173i-app-phone-reader.md
added_at: 2026-12-09T12:32:09.157Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-173i-app-phone-reader.md](../../../docs/specs/AIB-173i-app-phone-reader.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_53f57ab8
path: docs/specs/AIB-173i-extension-gist-first.md
added_at: 2026-12-09T12:32:09.232Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-173i-extension-gist-first.md](../../../docs/specs/AIB-173i-extension-gist-first.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_bcf5e5e3
path: docs/plans/AIB-173i-plan.md
added_at: 2026-12-09T12:34:29.430Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-173i-plan.md](../../../docs/plans/AIB-173i-plan.md)
<!-- /longclaw:reference -->

<!-- longclaw:reference
id: ref_61948766
path: docs/plans/AIB-173i-todo.md
added_at: 2026-12-09T12:34:29.458Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
[AIB-173i-todo.md](../../../docs/plans/AIB-173i-todo.md)
<!-- /longclaw:reference -->

## Activity

<!-- longclaw:event
id: evt_09385a5f
kind: create
occurred_at: 2026-12-09T10:49:05.331Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_09614847
kind: update
occurred_at: 2026-12-09T10:50:55.422Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: todo
    to: in_progress
-->
### Claude Code updated this ticket

Started: designs for desktop, mobile and extension popup on branch AIB-173i-gist-first-home.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_0faf034b
kind: update
occurred_at: 2026-12-09T11:00:22.116Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_1ec0ed22.added
    to: aib-173i-gist-first.html
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_76ec158a
kind: comment
occurred_at: 2026-12-09T11:00:22.149Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Review prototype published: https://claude.ai/artifact/PKqk3mNX5yjtKrU8gCm5n7 (source docs/ux/prototypes/AIB-173i-gist-first/). Eight open choices A–H across desktop, phone and popup; awaiting the publisher's picks.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_9e315d32
kind: comment
occurred_at: 2026-12-09T11:01:00.307Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Prototype is a local file only: docs/ux/prototypes/AIB-173i-gist-first/aib-173i-gist-first.html (build: node docs/ux/prototypes/AIB-173i-gist-first/build.mjs). Ignore the earlier claude.ai link.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_bc3d2c94
kind: comment
occurred_at: 2026-12-09T11:48:15.177Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Desktop decided 2026-12-09: A3 (border + pointer), B2 (header and rail as one frame; feed and gist as two rounded sheets), C3 (faded + circled tick, hover 'Mark as unread', click undoes), D1 (one column stays; List/Grid toggle removed). Also: gist panel opens at 560px, up to 760 on wide screens (column capped at 760, centred); Prev/Next + position in the gist panel bar before ×; toolbar wraps to two rows in a narrow column; logo and favicon use the raised store icon (overlaps AIB-162b).
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_0440a895
kind: comment
occurred_at: 2026-12-09T12:03:36.779Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Decided 2026-12-09: E2 (phone: whole gist scrolls) F2 (Read | All items tabs) G1 (popup: next unread by rank) H2 (popup: whole gist). Desktop: feed and gist are one sheet with a hairline; category change keeps the open gist if it is in the category, else moves to that category's first unread; prev/next are up/down everywhere; Share + Copy link on phone and popup (Copy link on desktop); popup's × became 'All items'.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_6d4b66b8
kind: update
occurred_at: 2026-12-09T12:11:23.392Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_61e97665.added
    to: AIB-173i-gist-first-home-design.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_8c68b710
kind: update
occurred_at: 2026-12-09T12:11:23.414Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_636f536a.checked
    from: "false"
    to: "true"
  - field: checklist.ck_3249516a.checked
    from: "false"
    to: "true"
  - field: checklist.ck_059f8c93.checked
    from: "false"
    to: "true"
  - field: checklist.ck_20dfff5b.checked
    from: "false"
    to: "true"
  - field: checklist.ck_ce3ae4d9.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Design approved by the publisher 2026-12-09. Decision record: docs/decisions/product/AIB-173i-gist-first-home-design.md. Next: spec.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3f975424
kind: update
occurred_at: 2026-12-09T12:20:10.428Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_85f2bc30.added
    to: App.jsx
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_814972c9
kind: update
occurred_at: 2026-12-09T12:20:10.470Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_68c3bbba.added
    to: copy.js
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_17443e85
kind: update
occurred_at: 2026-12-09T12:20:10.508Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_a9a37dbf.added
    to: proto.css
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_ac2e82d4
kind: update
occurred_at: 2026-12-09T12:20:10.543Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_e891b29d.added
    to: build.mjs
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_edb7b289
kind: update
occurred_at: 2026-12-09T12:20:10.612Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_78bb9b81.added
    to: AIB-145y-app-gist-panel.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_7e111d3d
kind: update
occurred_at: 2026-12-09T12:20:10.695Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_9a851206.added
    to: AIB-145y-ledger-gist-ui.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_8eb2fec0
kind: update
occurred_at: 2026-12-09T12:20:10.730Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_17696500.added
    to: AIB-83x-single-column-view.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_38eacffb
kind: update
occurred_at: 2026-12-09T12:20:10.808Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_ec038835.added
    to: AIB-76n-extension-popup.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_7868c51a
kind: update
occurred_at: 2026-12-09T12:20:10.846Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_d61d4601.added
    to: AIB-76n-ledger-extension-ui.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_182bb494
kind: update
occurred_at: 2026-12-09T12:20:10.883Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_6375c191.added
    to: AIB-76n-app-core.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_27fb2037
kind: update
occurred_at: 2026-12-09T12:20:10.922Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_04912988.added
    to: AIB-75v-app-local-saves.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_5dc5cc5b
kind: update
occurred_at: 2026-12-09T12:20:10.969Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_9aeb7e6d.added
    to: AIB-77u-app-side-nav.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3f11ce3c
kind: update
occurred_at: 2026-12-09T12:20:11.094Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_02608303.added
    to: AIB-77u-app-feed-order.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_c9e93a03
kind: update
occurred_at: 2026-12-09T12:20:11.141Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_ae3b4d41.added
    to: aibytes-design-system-brief.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b4253f17
kind: update
occurred_at: 2026-12-09T12:20:11.192Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_2da9a2b7.added
    to: aibytes-app-product-spec.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_da9c16b0
kind: update
occurred_at: 2026-12-09T12:20:11.233Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_a8a7ea00.added
    to: readme.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_25ab0354
kind: update
occurred_at: 2026-12-09T12:22:48.389Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_fa7424d2.added
    to: AIB-173i-capability-map.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_724772fb
kind: update
occurred_at: 2026-12-09T12:32:08.880Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_a6f915f7.checked
    from: "false"
    to: "true"
  - field: checklist.ck_a272a488.text
    from: Implementation plan and build
    to: Implementation plan in docs/plans/AIB-173i-plan.md, then build in module order
  - field: checklist.ck_1c8d6fe4.added
    to: "1.1 read-history: readHistory.js (store, nextUnread, dwellTimer) with node tests"
  - field: checklist.ck_3a45a30b.added
    to: "1.2 read-history: app-core export, and extensionStorage round trip for aibytes-read"
  - field: checklist.ck_25f4cd80.added
    to: "2.1 Ledger: --chrome token in all three blocks, and the framed shell (is-framed)"
  - field: checklist.ck_7bbf6e07.added
    to: "2.2 Ledger: open card restyled to A3, and read + ReadTick on Card and ListRow"
  - field: checklist.ck_521e421d.added
    to: "2.3 Ledger: GistPanel nav slot and autoFocus, and GistNav"
  - field: checklist.ck_8b6c976f.added
    to: "2.4 Ledger: Toolbar two-row wrap in a narrow column"
  - field: checklist.ck_d5ec19b4.added
    to: "2.5 Ledger: CopyLinkButton and ShareButton"
  - field: checklist.ck_a1c02dc7.added
    to: "2.6 Ledger: phone reader components (ReaderBar, ReaderSlide, ReaderTabs, ReaderEnd)"
  - field: checklist.ck_4eec51ba.added
    to: "2.7 Ledger: PopupGistBar All items mode, PopupActionBar copyHref"
  - field: checklist.ck_52151139.added
    to: "2.8 Ledger: UI-kit Gist-first screen, readme, contrast tests"
  - field: checklist.ck_d864041d.added
    to: "3.1 Brand icon: local prototype of small-size versions S1-S3; publisher picks one"
  - field: checklist.ck_595357be.added
    to: "3.2 Brand icon: BrandIcon in Ledger, used by AppHeader, Wordmark and ExtensionIcon"
  - field: checklist.ck_8546a135.added
    to: "3.3 Brand icon: brand-icons.mjs writes favicons, apple-touch icon and extension PNGs"
  - field: checklist.ck_622e0d07.added
    to: "3.4 Brand icon: checked in a browser tab, phone home screen and Chrome toolbar, light and dark"
  - field: checklist.ck_0d7b1a3f.added
    to: "3.5 Publisher: update the Substack publication icon (and X, LinkedIn if wanted)"
  - field: checklist.ck_4c5a5ec3.added
    to: "4.1 Desktop: home.js (shown gist, next/prev, panel width) with tests"
  - field: checklist.ck_b69cb091.added
    to: "4.2 Desktop: framed one-column feed, List/Grid switch removed"
  - field: checklist.ck_ee59564f.added
    to: "4.3 Desktop: default-open gist (no focus, no URL, no event), j/k and panel up/down"
  - field: checklist.ck_9ac250e1.added
    to: "4.4 Desktop: read wiring with gist-read event; read cards on feed, Saved and weekly; Show gist"
  - field: checklist.ck_04695fc9.added
    to: "4.5 Desktop: category and search rule, panel width, Copy link"
  - field: checklist.ck_81057f9c.added
    to: "4.6 Desktop: checked at 1280, 1440 and 1920px, light and dark"
  - field: checklist.ck_545db019.added
    to: "5.1 Phone: reader.js (sequence, start item, URL helpers) with tests"
  - field: checklist.ck_7367dbdb.added
    to: "5.2 Phone: Reader with scroll snap, ?item= URL, dwell and gist-read"
  - field: checklist.ck_b051cfef.added
    to: "5.3 Phone: action row (Save, Share, Copy link, source), tabs, end screen"
  - field: checklist.ck_3464db8f.added
    to: "5.4 Phone: prerendered snapshot kept, no list flash before the reader mounts"
  - field: checklist.ck_24cab2ab.added
    to: "5.5 Phone: checked on iOS Safari and Android Chrome, light and dark"
  - field: checklist.ck_93a26fd3.added
    to: "6.1 Extension: next.js (item to open, last-shown record) with tests"
  - field: checklist.ck_e91f9d5f.added
    to: "6.2 Extension: popup opens on the gist; All items, up/down, Copy link, done state"
  - field: checklist.ck_14684c9c.added
    to: "6.3 Extension: read wiring at 3 seconds; read rows in the list"
  - field: checklist.ck_d1c6eb1a.added
    to: "6.4 Extension: CHROMEWEBSTORE.md, manifest test unchanged, checked in Chrome; ship with 3.x icons"
-->
### Claude Code updated this ticket

Capability map approved 9 Dec 2026 with decisions: AIB-165y absorbed; raised icon done here as module 3 (AIB-162b superseded); read after 3 seconds; gist-read event, no default gist-panel-open; phone URL /?item=<id>. Module specs: docs/specs/AIB-173i-{read-history,ledger-gist-first-ui,brand-icon,app-desktop-home,app-phone-reader,extension-gist-first}.md. Checklist items N.x follow module N.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_41710d29
kind: update
occurred_at: 2026-12-09T12:32:08.922Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_b899beda.added
    to: AIB-173i-read-history.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_5ed9530a
kind: update
occurred_at: 2026-12-09T12:32:08.969Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_8b4ff2ce.added
    to: AIB-173i-ledger-gist-first-ui.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_538d710d
kind: update
occurred_at: 2026-12-09T12:32:09.055Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_a219f451.added
    to: AIB-173i-brand-icon.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_0e5d3f49
kind: update
occurred_at: 2026-12-09T12:32:09.107Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_28d8dc4f.added
    to: AIB-173i-app-desktop-home.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_85af96cf
kind: update
occurred_at: 2026-12-09T12:32:09.157Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_380672dc.added
    to: AIB-173i-app-phone-reader.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b144a61c
kind: update
occurred_at: 2026-12-09T12:32:09.232Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_53f57ab8.added
    to: AIB-173i-extension-gist-first.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_916df227
kind: update
occurred_at: 2026-12-09T12:34:29.400Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_17f6688d.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Module specs approved 9 Dec 2026. Plan: docs/plans/AIB-173i-plan.md, task list docs/plans/AIB-173i-todo.md (task ids match checklist numbers).
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_17265108
kind: update
occurred_at: 2026-12-09T12:34:29.430Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_bcf5e5e3.added
    to: AIB-173i-plan.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_40a8df08
kind: update
occurred_at: 2026-12-09T12:34:29.458Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: references.ref_61948766.added
    to: AIB-173i-todo.md
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_986f2d8e
kind: update
occurred_at: 2026-12-09T12:46:58.022Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_1c8d6fe4.checked
    from: "false"
    to: "true"
  - field: checklist.ck_3a45a30b.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

PR A (read-history, 1.1 and 1.2) opened: https://github.com/sachinjain024/aibytes/pull/91, stacked on #90.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_dd380815
kind: update
occurred_at: 2026-12-09T12:50:38.109Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d864041d.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

3.1: publisher picked S2 (tile and shadow, no outline, under 48px). 3.2 and 3.3 started on aib-173i-brand-icon.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_f3ece47b
kind: update
occurred_at: 2026-12-09T13:10:44.933Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_595357be.checked
    from: "false"
    to: "true"
  - field: checklist.ck_8546a135.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

PR C (brand icon, 3.1–3.3) opened: https://github.com/sachinjain024/aibytes/pull/92, stacked on #90.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b449e3ba
kind: update
occurred_at: 2026-12-09T13:16:36.105Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_25f4cd80.checked
    from: "false"
    to: "true"
  - field: checklist.ck_7bbf6e07.checked
    from: "false"
    to: "true"
  - field: checklist.ck_521e421d.checked
    from: "false"
    to: "true"
  - field: checklist.ck_8b6c976f.checked
    from: "false"
    to: "true"
  - field: checklist.ck_d5ec19b4.checked
    from: "false"
    to: "true"
  - field: checklist.ck_a1c02dc7.checked
    from: "false"
    to: "true"
  - field: checklist.ck_4eec51ba.checked
    from: "false"
    to: "true"
  - field: checklist.ck_52151139.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

PR B (Ledger, 2.1–2.8) opened, stacked on #90. Still to check by eye: hover and focus, 360px, and aibytes.io before and after.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_56146206
kind: update
occurred_at: 2026-12-09T13:34:30.199Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_1c8d6fe4.text
    from: "1.1 read-history: readHistory.js (store, nextUnread, dwellTimer) with node tests"
    to: "1.1 read-history: readHistory.js (store, nextUnread, dwellTimer) with node tests (built, in review: #91)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2075a9e6
kind: update
occurred_at: 2026-12-09T13:34:30.256Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_3a45a30b.text
    from: "1.2 read-history: app-core export, and extensionStorage round trip for aibytes-read"
    to: "1.2 read-history: app-core export, and extensionStorage round trip for aibytes-read (built, in review: #91)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_98eaf4ae
kind: update
occurred_at: 2026-12-09T13:34:30.303Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_25f4cd80.text
    from: "2.1 Ledger: --chrome token in all three blocks, and the framed shell (is-framed)"
    to: "2.1 Ledger: --chrome token in all three blocks, and the framed shell (is-framed) (built, in review: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_687300cb
kind: update
occurred_at: 2026-12-09T13:34:30.357Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_7bbf6e07.text
    from: "2.2 Ledger: open card restyled to A3, and read + ReadTick on Card and ListRow"
    to: "2.2 Ledger: open card restyled to A3, and read + ReadTick on Card and ListRow (built, in review: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_42226510
kind: update
occurred_at: 2026-12-09T13:34:30.399Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_521e421d.text
    from: "2.3 Ledger: GistPanel nav slot and autoFocus, and GistNav"
    to: "2.3 Ledger: GistPanel nav slot and autoFocus, and GistNav (built, in review: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_f52af490
kind: update
occurred_at: 2026-12-09T13:34:30.438Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_8b6c976f.text
    from: "2.4 Ledger: Toolbar two-row wrap in a narrow column"
    to: "2.4 Ledger: Toolbar two-row wrap in a narrow column (built, in review: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_de2f849c
kind: update
occurred_at: 2026-12-09T13:34:30.482Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d5ec19b4.text
    from: "2.5 Ledger: CopyLinkButton and ShareButton"
    to: "2.5 Ledger: CopyLinkButton and ShareButton (built, in review: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3f22c03c
kind: update
occurred_at: 2026-12-09T13:34:30.526Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_a1c02dc7.text
    from: "2.6 Ledger: phone reader components (ReaderBar, ReaderSlide, ReaderTabs, ReaderEnd)"
    to: "2.6 Ledger: phone reader components (ReaderBar, ReaderSlide, ReaderTabs, ReaderEnd) (built, in review: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_487f18e4
kind: update
occurred_at: 2026-12-09T13:34:30.580Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_4eec51ba.text
    from: "2.7 Ledger: PopupGistBar All items mode, PopupActionBar copyHref"
    to: "2.7 Ledger: PopupGistBar All items mode, PopupActionBar copyHref (built, in review: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_6c43099b
kind: update
occurred_at: 2026-12-09T13:34:30.628Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_52151139.text
    from: "2.8 Ledger: UI-kit Gist-first screen, readme, contrast tests"
    to: "2.8 Ledger: UI-kit Gist-first screen, readme, contrast tests (built, in review: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b597d86c
kind: update
occurred_at: 2026-12-09T13:34:30.674Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d864041d.text
    from: "3.1 Brand icon: local prototype of small-size versions S1-S3; publisher picks one"
    to: "3.1 Brand icon: local prototype of small-size versions S1-S3; publisher picks one (built, in review: #92)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_a6c325a4
kind: update
occurred_at: 2026-12-09T13:34:30.719Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_595357be.text
    from: "3.2 Brand icon: BrandIcon in Ledger, used by AppHeader, Wordmark and ExtensionIcon"
    to: "3.2 Brand icon: BrandIcon in Ledger, used by AppHeader, Wordmark and ExtensionIcon (built, in review: #92)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_5e53f609
kind: update
occurred_at: 2026-12-09T13:34:30.762Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_8546a135.text
    from: "3.3 Brand icon: brand-icons.mjs writes favicons, apple-touch icon and extension PNGs"
    to: "3.3 Brand icon: brand-icons.mjs writes favicons, apple-touch icon and extension PNGs (built, in review: #92)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_546593e0
kind: update
occurred_at: 2026-12-09T13:34:30.814Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_a272a488.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_465a5ba5
kind: update
occurred_at: 2026-12-09T14:00:00.134Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_1c8d6fe4.text
    from: "1.1 read-history: readHistory.js (store, nextUnread, dwellTimer) with node tests (built, in review: #91)"
    to: "1.1 read-history: readHistory.js (store, nextUnread, dwellTimer) with node tests (merged: #91)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_86a50a5d
kind: update
occurred_at: 2026-12-09T14:00:00.190Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_3a45a30b.text
    from: "1.2 read-history: app-core export, and extensionStorage round trip for aibytes-read (built, in review: #91)"
    to: "1.2 read-history: app-core export, and extensionStorage round trip for aibytes-read (merged: #91)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_d8a32301
kind: update
occurred_at: 2026-12-09T14:00:00.238Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_25f4cd80.text
    from: "2.1 Ledger: --chrome token in all three blocks, and the framed shell (is-framed) (built, in review: #93)"
    to: "2.1 Ledger: --chrome token in all three blocks, and the framed shell (is-framed) (merged: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_11527670
kind: update
occurred_at: 2026-12-09T14:00:00.292Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_7bbf6e07.text
    from: "2.2 Ledger: open card restyled to A3, and read + ReadTick on Card and ListRow (built, in review: #93)"
    to: "2.2 Ledger: open card restyled to A3, and read + ReadTick on Card and ListRow (merged: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_672c0009
kind: update
occurred_at: 2026-12-09T14:00:00.357Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_521e421d.text
    from: "2.3 Ledger: GistPanel nav slot and autoFocus, and GistNav (built, in review: #93)"
    to: "2.3 Ledger: GistPanel nav slot and autoFocus, and GistNav (merged: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_7933b89c
kind: update
occurred_at: 2026-12-09T14:00:00.406Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_8b6c976f.text
    from: "2.4 Ledger: Toolbar two-row wrap in a narrow column (built, in review: #93)"
    to: "2.4 Ledger: Toolbar two-row wrap in a narrow column (merged: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_6ae291ad
kind: update
occurred_at: 2026-12-09T14:00:00.456Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d5ec19b4.text
    from: "2.5 Ledger: CopyLinkButton and ShareButton (built, in review: #93)"
    to: "2.5 Ledger: CopyLinkButton and ShareButton (merged: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_761f0f40
kind: update
occurred_at: 2026-12-09T14:00:00.670Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_a1c02dc7.text
    from: "2.6 Ledger: phone reader components (ReaderBar, ReaderSlide, ReaderTabs, ReaderEnd) (built, in review: #93)"
    to: "2.6 Ledger: phone reader components (ReaderBar, ReaderSlide, ReaderTabs, ReaderEnd) (merged: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_f5d9e6f3
kind: update
occurred_at: 2026-12-09T14:00:00.736Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_4eec51ba.text
    from: "2.7 Ledger: PopupGistBar All items mode, PopupActionBar copyHref (built, in review: #93)"
    to: "2.7 Ledger: PopupGistBar All items mode, PopupActionBar copyHref (merged: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_43bf3cec
kind: update
occurred_at: 2026-12-09T14:00:00.793Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_52151139.text
    from: "2.8 Ledger: UI-kit Gist-first screen, readme, contrast tests (built, in review: #93)"
    to: "2.8 Ledger: UI-kit Gist-first screen, readme, contrast tests (merged: #93)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_ad2edba1
kind: update
occurred_at: 2026-12-09T14:00:00.846Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d864041d.text
    from: "3.1 Brand icon: local prototype of small-size versions S1-S3; publisher picks one (built, in review: #92)"
    to: "3.1 Brand icon: local prototype of small-size versions S1-S3; publisher picks one (merged: #92)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_6a373339
kind: update
occurred_at: 2026-12-09T14:00:00.900Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_595357be.text
    from: "3.2 Brand icon: BrandIcon in Ledger, used by AppHeader, Wordmark and ExtensionIcon (built, in review: #92)"
    to: "3.2 Brand icon: BrandIcon in Ledger, used by AppHeader, Wordmark and ExtensionIcon (merged: #92)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_9bce2ddf
kind: update
occurred_at: 2026-12-09T14:00:00.963Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_8546a135.text
    from: "3.3 Brand icon: brand-icons.mjs writes favicons, apple-touch icon and extension PNGs (built, in review: #92)"
    to: "3.3 Brand icon: brand-icons.mjs writes favicons, apple-touch icon and extension PNGs (merged: #92)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_d89e7e50
kind: comment
occurred_at: 2026-12-09T14:00:01.045Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Merged 9 Dec 2026: #90 (docs), then #91 (A read-history), #93 (B Ledger), #92 (C brand icon). Next: D, E, F from main.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_378ea3b3
kind: comment
occurred_at: 2026-12-09T14:39:14.020Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

3.4 in part: the publisher checked the new favicon in a browser tab on aibytes.io and the unpacked extension's toolbar icon (S2) in Chrome; both look right. Still to check: the phone home-screen bookmark (apple-touch icon), and dark mode.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3bc2b7b5
kind: update
occurred_at: 2026-12-09T14:51:18.483Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_622e0d07.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

3.4 done: the publisher checked the phone home-screen icon in Safari and accepted the current apple-touch icon (the raised icon at 128px on a 180px white square, with a wider margin than most sites). Tightening it was offered and declined. The icon colours are fixed, so they don't change in dark mode.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_bbd81a50
kind: update
occurred_at: 2026-12-09T15:49:48.811Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_0d7b1a3f.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

3.5 done: the publisher confirmed Substack already has the latest logo. There are no X or LinkedIn accounts yet, so nothing to update there.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_70d5c75f
kind: update
occurred_at: 2026-12-09T15:59:10.130Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_4c5a5ec3.text
    from: "4.1 Desktop: home.js (shown gist, next/prev, panel width) with tests"
    to: "4.1 Desktop: home.js (shown gist, next/prev, panel width) with tests (merged: #97)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3bb268b2
kind: update
occurred_at: 2026-12-09T15:59:10.203Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_b69cb091.text
    from: "4.2 Desktop: framed one-column feed, List/Grid switch removed"
    to: "4.2 Desktop: framed one-column feed, List/Grid switch removed (merged: #97)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b78e173a
kind: update
occurred_at: 2026-12-09T15:59:10.268Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_ee59564f.text
    from: "4.3 Desktop: default-open gist (no focus, no URL, no event), j/k and panel up/down"
    to: "4.3 Desktop: default-open gist (no focus, no URL, no event), j/k and panel up/down (merged: #97)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_1e4dc7ed
kind: update
occurred_at: 2026-12-09T15:59:10.339Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_9ac250e1.text
    from: "4.4 Desktop: read wiring with gist-read event; read cards on feed, Saved and weekly; Show gist"
    to: "4.4 Desktop: read wiring with gist-read event; read cards on feed, Saved and weekly; Show gist (merged: #97)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_25d212cf
kind: update
occurred_at: 2026-12-09T15:59:10.418Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_04695fc9.text
    from: "4.5 Desktop: category and search rule, panel width, Copy link"
    to: "4.5 Desktop: category and search rule, panel width, Copy link (merged: #97)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_161996be
kind: update
occurred_at: 2026-12-09T15:59:10.486Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_93a26fd3.text
    from: "6.1 Extension: next.js (item to open, last-shown record) with tests"
    to: "6.1 Extension: next.js (item to open, last-shown record) with tests (merged: #95)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_58077882
kind: update
occurred_at: 2026-12-09T15:59:10.555Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_e91f9d5f.text
    from: "6.2 Extension: popup opens on the gist; All items, up/down, Copy link, done state"
    to: "6.2 Extension: popup opens on the gist; All items, up/down, Copy link, done state (merged: #95)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_8e847773
kind: update
occurred_at: 2026-12-09T15:59:10.628Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_14684c9c.text
    from: "6.3 Extension: read wiring at 3 seconds; read rows in the list"
    to: "6.3 Extension: read wiring at 3 seconds; read rows in the list (merged: #95)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_1dfb6100
kind: update
occurred_at: 2026-12-09T15:59:10.695Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d1c6eb1a.text
    from: "6.4 Extension: CHROMEWEBSTORE.md, manifest test unchanged, checked in Chrome; ship with 3.x icons"
    to: "6.4 Extension: CHROMEWEBSTORE.md, manifest test unchanged, checked in Chrome; ship with 3.x icons (code merged: #95; popup check in Chrome pending)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_acf5135e
kind: update
occurred_at: 2026-12-09T15:59:10.824Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_4c5a5ec3.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_26da72f7
kind: update
occurred_at: 2026-12-09T15:59:10.888Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_b69cb091.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_e4a3c5b6
kind: update
occurred_at: 2026-12-09T15:59:11.013Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_ee59564f.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_f54d4ea1
kind: update
occurred_at: 2026-12-09T15:59:11.083Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_9ac250e1.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_72433746
kind: update
occurred_at: 2026-12-09T15:59:11.147Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_04695fc9.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_0375d40c
kind: update
occurred_at: 2026-12-09T15:59:11.261Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_93a26fd3.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_65528573
kind: update
occurred_at: 2026-12-09T15:59:11.424Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_e91f9d5f.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_9681f2bb
kind: update
occurred_at: 2026-12-09T15:59:11.504Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_14684c9c.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_8c771bb6
kind: comment
occurred_at: 2026-12-09T15:59:11.571Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Progress: desktop home (4.1–4.5) merged in #97 and the extension popup (6.1–6.3) in #95; main's tests and Pages passed for both. The phone reader (5.1–5.4) is PR #96, in its review-fix round and being merged with main so desktop and phone share one read store and one dwell timer. Still open: 4.6 (desktop check at 1280/1440/1920, light and dark), 5.5 (iOS Safari and Android Chrome), 6.4's popup check in Chrome, and the overall check item.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_22c8aded
kind: update
occurred_at: 2026-12-09T16:29:31.899Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_545db019.text
    from: "5.1 Phone: reader.js (sequence, start item, URL helpers) with tests"
    to: "5.1 Phone: reader.js (sequence, start item, URL helpers) with tests (merged: #96)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_24fee4c0
kind: update
occurred_at: 2026-12-09T16:29:31.933Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_7367dbdb.text
    from: "5.2 Phone: Reader with scroll snap, ?item= URL, dwell and gist-read"
    to: "5.2 Phone: Reader with scroll snap, ?item= URL, dwell and gist-read (merged: #96)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_f929b54a
kind: update
occurred_at: 2026-12-09T16:29:31.968Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_b051cfef.text
    from: "5.3 Phone: action row (Save, Share, Copy link, source), tabs, end screen"
    to: "5.3 Phone: action row (Save, Share, Copy link, source), tabs, end screen (merged: #96)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_aca0f93c
kind: update
occurred_at: 2026-12-09T16:29:31.998Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_3464db8f.text
    from: "5.4 Phone: prerendered snapshot kept, no list flash before the reader mounts"
    to: "5.4 Phone: prerendered snapshot kept, no list flash before the reader mounts (merged: #96)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_6b0cb264
kind: update
occurred_at: 2026-12-09T16:29:32.030Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_24cab2ab.text
    from: "5.5 Phone: checked on iOS Safari and Android Chrome, light and dark"
    to: "5.5 Phone: checked on iOS Safari and Android Chrome, light and dark (code merged: #96; device check by the publisher pending)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_5d93d1ed
kind: update
occurred_at: 2026-12-09T16:29:32.065Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_545db019.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_fab5aa9c
kind: update
occurred_at: 2026-12-09T16:29:32.100Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_7367dbdb.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_ce5df94d
kind: update
occurred_at: 2026-12-09T16:29:32.136Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_b051cfef.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_8a5e5c22
kind: update
occurred_at: 2026-12-09T16:29:32.169Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_3464db8f.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_5c880e23
kind: comment
occurred_at: 2026-12-09T16:29:32.201Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Phone reader (5.1–5.4) merged in #96 as 87e60bf after three reviews (final verdict Approve at 2db9cc6). Desktop and phone share one read store and one dwell timer: crossing 760px hands the item over, leaving the page closes it. Still open: 4.6 desktop check, 5.5 iOS Safari and Android Chrome check, 6.4 popup check in Chrome, and the overall check item.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_900169dc
kind: update
occurred_at: 2026-12-09T16:55:21.490Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_81057f9c.text
    from: "4.6 Desktop: checked at 1280, 1440 and 1920px, light and dark"
    to: "4.6 Desktop: checked at 1280px by the publisher; 1440 and 1920px not tested (no device)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_71dbf125
kind: update
occurred_at: 2026-12-09T16:55:21.525Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_24cab2ab.text
    from: "5.5 Phone: checked on iOS Safari and Android Chrome, light and dark (code merged: #96; device check by the publisher pending)"
    to: "5.5 Phone: checked on iOS Safari and Android Chrome, light and dark (merged: #96; checked by the publisher)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_93a68aaa
kind: update
occurred_at: 2026-12-09T16:55:21.557Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d1c6eb1a.text
    from: "6.4 Extension: CHROMEWEBSTORE.md, manifest test unchanged, checked in Chrome; ship with 3.x icons (code merged: #95; popup check in Chrome pending)"
    to: "6.4 Extension: CHROMEWEBSTORE.md, manifest test unchanged, checked in Chrome; ship with 3.x icons (merged: #95; popup checked by the publisher)"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_ab7c8e05
kind: update
occurred_at: 2026-12-09T16:55:21.589Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_81057f9c.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_21912758
kind: update
occurred_at: 2026-12-09T16:55:21.621Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_24cab2ab.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_49328353
kind: update
occurred_at: 2026-12-09T16:55:21.653Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d1c6eb1a.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_ebf04ac2
kind: update
occurred_at: 2026-12-09T16:55:21.684Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d813e007.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_eee65ff9
kind: comment
occurred_at: 2026-12-09T16:55:21.715Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

The publisher checked desktop at 1280px, the phone reader, and the extension popup, and all look good. 1440 and 1920px were not tested, for lack of a device. The overall check item is ticked from these three. Every checklist item is now done.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_6c74b42e
kind: update
occurred_at: 2026-12-09T16:55:34.525Z
actor:
  type: human
  id: local
changes:
  - field: status
    from: in_progress
    to: done
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_9ba41b2d
kind: comment
occurred_at: 2026-12-09T16:55:57.978Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Done. The gist-first home is shipped on aibytes.io (desktop and phone) and in the extension popup.
- Merged PRs: #90 specs and plan, #91 read history, #92 brand icon, #93 Ledger components, #94 favicon versioning, #95 extension popup, #97 desktop home, #96 phone reader (Approve on its third review). Main's tests and Pages passed after each merge.
- Publisher checks: desktop at 1280px, phone on iOS Safari and Android Chrome, and the popup in Chrome all look good. 1440 and 1920px were not tested.
- Optional follow-ups:
  - The desktop-leave test in dwell.test.js can't tell close from pause.
  - reader.js duplicates the release decision.
  - The brand-icons test flakes when headless Chrome starts slowly.
  - Compute the favicon ?v= in the build.
  - Before the store submission, confirm the 'User activity' row of the Chrome Web Store data-usage form.
<!-- /longclaw:event -->
