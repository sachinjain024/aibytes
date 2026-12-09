---
format: longclaw.ticket/v1
id: 6f111860-e510-4651-8048-e007c7d053ea
key: AIB-165y
title: "Reading mode on mobile and in the extension: one gist at a time, daily counter, hide read for 30 days"
status: canceled
priority: p2
labels:
  - app
type: feature
created_at: 2026-12-01T00:21:21.198Z
updated_at: 2026-12-09T12:32:09.301Z
---

Turn the mobile view and the extension popup into a **reading mode**: one gist at a time, a counter of what's left today, a simple way to move to the next one, and nothing shown again once read. The full list stays one tap away. Logged 2026-12-01.

## Behaviour

- **One gist at a time** in reading mode, in the mobile web view (below the 760px breakpoint, `App.jsx:463`) and in the extension popup.
- **Move on simply**: a Next button, and a swipe left on touch. Previous should be available too.
- **Daily counter**: "N left today" (or "3 of 12"), counting today's unread gists. When it hits zero, show a done state ("You're all caught up") with links to the list and yesterday's edition.
- **Read means gone**: once a gist is read, it isn't shown in reading mode again for **at least 30 days**, including when the same item appears in a later edition or weekly issue (match by gist slug and item id).
- **The list view is untouched**: it still shows every item, read or not, perhaps with a quiet "read" mark.
- Desktop web keeps today's layout.

## What counts as "read"

Decide one rule and test it: e.g. the gist was on screen for a few seconds, or the reader pressed Next or reached its end. Opening a gist and backing out at once shouldn't count.

## Where it's stored (checked 2026-12-01)

Nothing tracks read state today. `packages/app-core` has saves (`saves.js`), browser storage (`storage.js`), and the account store and merge (`accountData.js`, `merge.js`), but no read history.

- Add a pure `readHistory` module to `packages/app-core`: `{ slug → read_at }`, pruned after 30 days, shared by the site and the extension, with `node --test` coverage.
- Store it locally first (browser storage; `extensionStorage.js` in the extension). Sync it for signed-in readers through the account store like saves, if the Firestore rules allow; decide whether that's v1.
- The extension's permissions are frozen (`.claude/rules/extension.md`), and this needs no new ones.

## Design

Propose variations first as an artifact (taste decision): the card layout, counter placement, Next and swipe affordance, and the done state. Use Ledger components. Coordinate with AIB-159n (seamless mobile navigation) and AIB-78z (phone-width navigation): reading mode may be the answer to both.

## Done when

- On a phone and in the popup, reading mode shows one gist, the counter, and Next, and works by tap, swipe and keyboard.
- A gist read today is not shown in reading mode for 30 days, including in other editions and weekly issues; the list view still shows it.
- The read history is in `app-core` with tests, and is used by both the site and the extension.
- Checked on a real phone and in the extension popup, light and dark.

## Checklist

- [ ] 1. Define what counts as read <!-- longclaw:item=ck_328ca3c1 -->
- [ ] 2. Propose reading-mode variations as an artifact (card, counter, next/swipe, done state) <!-- longclaw:item=ck_913a4d2f -->
- [ ] 3. Add a readHistory module to app-core with tests (30-day window) <!-- longclaw:item=ck_03f3402f -->
- [ ] 4. Build reading mode in the mobile web view <!-- longclaw:item=ck_8ded9967 -->
- [ ] 5. Build reading mode in the extension popup <!-- longclaw:item=ck_78543e36 -->
- [ ] 6. Decide and, if v1, sync read history for signed-in readers <!-- longclaw:item=ck_69a23107 -->
- [ ] 7. Check on a real phone and the popup, light and dark <!-- longclaw:item=ck_0613ec40 -->

## Activity

<!-- longclaw:event
id: evt_62e86d82
kind: create
occurred_at: 2026-12-01T00:21:21.198Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b199a3c4
kind: update
occurred_at: 2026-12-09T12:32:09.301Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: todo
    to: canceled
-->
### Claude Code updated this ticket

Superseded by AIB-173i (decided 9 Dec 2026): its readHistory (30-day prune, id-or-slug match) is AIB-173i module 1 read-history, and its reading mode is the phone reader and popup there. Read items stay in the sequence, faded, rather than hidden. See docs/specs/AIB-173i-capability-map.md.
<!-- /longclaw:event -->
