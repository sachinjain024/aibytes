---
format: longclaw.ticket/v1
id: ef03c2dd-8e9e-416f-ae70-3eb66e6cfe13
key: AIB-159n
title: "Seamless mobile navigation: gists pile up as new browser tabs"
status: todo
priority: p2
labels:
  - app
type: feature
created_at: 2026-11-30T12:00:37.548Z
updated_at: 2026-11-30T12:00:37.548Z
---

On a phone, reading aiBytes_ piles up browser tabs. Every gist opens in a new tab, so a reader who goes through an issue ends up with a tab per item and no easy way back. Reading on mobile should feel like moving through one site, not a stack of tabs. Reported 2026-11-30.

## Where the tabs come from (checked 2026-11-30)

- **Newsletter links.** Each item in the weekly email and Substack post links to `https://aibytes.io/gists/<slug>?utm_…`. On a phone, every tap from Gmail, the Substack app or another in-app browser opens a new tab or browser sheet. The reader goes back to the email for the next item, and the tabs add up.
- **"More from" on a gist page.** These rows open the item's source in a new tab, not its gist. Logged separately as AIB-158v.
- **Cards without a gist.** On the feed, a card title with no gist opens the source in a new tab (`target="_blank"`, by design in Ledger's `Card`).
- On the feed, a card **with** a gist does not open a tab: a plain tap opens the gist panel in place (`gistLink.js`, `App.jsx:631`).

## What would make it seamless

- **Keep the reader moving inside aibytes.io once they land.** A gist page links to the next and previous item of the same issue or edition, so they don't need to return to the email. A "← Back to Issue N" link is already there; "More from" should lead to gists (AIB-158v).
- **One landing link per email**, if that suits the newsletter better: e.g. "Read this issue on aibytes.io" opening `/weekly/issue-N`, then reading in-app from there. This is a newsletter taste decision; propose variations first.
- **Decide what a source link does on phones**: a new tab, or the same tab with Back to return.
- Check what the gist panel and gist page do below the 760px mobile breakpoint (`App.jsx:463`), alongside AIB-78z (phone-width navigation).

## Done when

- A reader can open the weekly issue from the email on a phone and read every item's gist with at most one new tab.
- Previous and next between gists of the same edition or issue work by tap and keyboard.
- Checked on a real phone from the email (Gmail app and the Substack app) and in mobile Chrome/Safari at 375px.

## Checklist

- [ ] Map every link that opens a new tab on phones (email, Substack, feed, gist page) <!-- longclaw:item=ck_aeb40ff1 -->
- [ ] Propose navigation variations as an artifact (next/prev between gists, email landing link) <!-- longclaw:item=ck_1b5defb4 -->
- [ ] Build the chosen pattern <!-- longclaw:item=ck_31a5f494 -->
- [ ] Verify on a real phone from Gmail and the Substack app, and at 375px <!-- longclaw:item=ck_1b18a80d -->

## Activity

<!-- longclaw:event
id: evt_be77d8cc
kind: create
occurred_at: 2026-11-30T12:00:37.548Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->
