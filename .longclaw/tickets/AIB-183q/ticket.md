---
format: longclaw.ticket/v1
id: f1e0e223-d93b-4a42-93b5-626b10e4eef8
key: AIB-183q
title: "Gists: show stats in one row and remove Appeared in"
status: in_review
priority: p2
labels:
  - app
type: feature
created_at: 2026-12-31T14:14:44.335Z
updated_at: 2026-12-31T14:19:58.765Z
---

Two trims to the gist view, on desktop and mobile.

## What changes

- **Stats show in one row only.** The grid wraps today: a GitHub repo's seventh stat (Licence) drops to a second row on desktop, and a phone shows three rows. Show as many cells as fit in one row and hide the rest, at every width.
- **Remove "Appeared in"** from the end of the gist. "First covered" at the top still says where the item first ran.

## Scope

- Both live in Ledger's `GistView`, so the gist page, the side panel, the phone reader and the extension popup all change together. The extension gets it with its next release.
- Display only. The gist files keep every stat and their `appearances`: `content/` is a published contract, and hiding, the back link and breadcrumbs read `appearances`.


## Checklist

- [x] 1. Stats grid shows one row at every width and hides the rest (Ledger CSS + test) <!-- longclaw:item=ck_3b4de272 -->
- [x] 2. Remove Appeared in from GistView, with its appearanceHref prop and the extension's link helper <!-- longclaw:item=ck_39dc81a7 -->
- [x] 3. Update the component docs, specs and tests to match <!-- longclaw:item=ck_971c3fa7 -->
- [x] 4. Check in the browser: gist page and panel, desktop and mobile <!-- longclaw:item=ck_72991d27 -->
- [x] 5. Run the test suites and open the PR <!-- longclaw:item=ck_7ede0488 -->
## Attachments

<!-- longclaw:attachment
id: att_0b292d1b
file: attachments/att_0b292d1b-stats-before.png
name: stats-before.png
media_type: image/png
size: 63003
added_at: 2026-12-31T14:14:44.419Z
added_by:
  type: human
  id: local
-->
[stats-before.png](./attachments/att_0b292d1b-stats-before.png)
<!-- /longclaw:attachment -->

<!-- longclaw:attachment
id: att_a692f88d
file: attachments/att_a692f88d-appeared-in-before.png
name: appeared-in-before.png
media_type: image/png
size: 13207
added_at: 2026-12-31T14:14:44.446Z
added_by:
  type: human
  id: local
-->
[appeared-in-before.png](./attachments/att_a692f88d-appeared-in-before.png)
<!-- /longclaw:attachment -->

## Activity

<!-- longclaw:event
id: evt_add8a1a2
kind: create
occurred_at: 2026-12-31T14:14:44.335Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b4015b52
kind: update
occurred_at: 2026-12-31T14:14:44.419Z
actor:
  type: human
  id: local
changes:
  - field: attachments.att_0b292d1b.added
    to: stats-before.png
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_8d940bd0
kind: update
occurred_at: 2026-12-31T14:14:44.446Z
actor:
  type: human
  id: local
changes:
  - field: attachments.att_a692f88d.added
    to: appeared-in-before.png
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_affc9e08
kind: update
occurred_at: 2026-12-31T14:14:44.503Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: todo
    to: in_progress
  - field: checklist.ck_3b4de272.added
    to: 1. Stats grid shows one row at every width and hides the rest (Ledger CSS + test)
  - field: checklist.ck_39dc81a7.added
    to: 2. Remove Appeared in from GistView, with its appearanceHref prop and the extension's link helper
  - field: checklist.ck_971c3fa7.added
    to: 3. Update the component docs, specs and tests to match
  - field: checklist.ck_72991d27.added
    to: "4. Check in the browser: gist page and panel, desktop and mobile"
  - field: checklist.ck_7ede0488.added
    to: 5. Run the test suites and open the PR
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b64e60b8
kind: update
occurred_at: 2026-12-31T14:19:58.765Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: in_progress
    to: in_review
  - field: checklist.ck_3b4de272.checked
    from: "false"
    to: "true"
  - field: checklist.ck_39dc81a7.checked
    from: "false"
    to: "true"
  - field: checklist.ck_971c3fa7.checked
    from: "false"
    to: "true"
  - field: checklist.ck_72991d27.checked
    from: "false"
    to: "true"
  - field: checklist.ck_7ede0488.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->
