---
format: longclaw.ticket/v1
id: 49c52a25-c687-4ac2-858d-a6ab0c26e2c2
key: AIB-173i
title: "Gist-first home screen: desktop split view, mobile swipe reader, extension popup"
status: in_progress
priority: p2
labels:
  - app
type: feature
created_at: 2026-12-09T10:49:05.331Z
updated_at: 2026-12-09T10:50:55.422Z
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

- [ ] Designs: desktop split view (single-column cards, selected-card marker, right-hand gist panel with close, read cards faded) <!-- longclaw:item=ck_636f536a -->
- [ ] Designs: sidebar visually separated from the feed background; review with the impeccable design skill <!-- longclaw:item=ck_3249516a -->
- [ ] Designs: mobile gist-first swipe-up reader, with a way back to the list <!-- longclaw:item=ck_059f8c93 -->
- [ ] Designs: extension popup opens on a gist, a different item on each open, close to see all items <!-- longclaw:item=ck_20dfff5b -->
- [ ] Designs approved by the publisher <!-- longclaw:item=ck_ce3ae4d9 -->
- [ ] Decide the relationship with AIB-165y (absorb or build on it) <!-- longclaw:item=ck_a6f915f7 -->
- [ ] Spec in docs/specs/, recorded on the ticket <!-- longclaw:item=ck_17f6688d -->
- [ ] Implementation plan and build <!-- longclaw:item=ck_a272a488 -->
- [ ] Checked at 1280px and 390px, in the extension popup, light and dark <!-- longclaw:item=ck_d813e007 -->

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
