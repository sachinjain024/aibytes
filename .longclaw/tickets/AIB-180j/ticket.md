---
format: longclaw.ticket/v1
id: b7062afe-0f76-47ee-91b7-d931800a7c35
key: AIB-180j
title: "Gists: separate Product Hunt launches of one product share a gist (Claude Opus 5.6 opens Claude Meetings)"
status: done
priority: p1
labels:
  - app
type: bug
created_at: 2026-12-28T11:26:24.137Z
updated_at: 2026-12-31T13:26:03.891Z
---

Every Claude launch on Product Hunt lands on the same gist, "Claude Meetings", so readers who open the gist for Claude Opus 5.6 get a page about a different product.

## What happens

- A gist is keyed by the normalised source URL (`source_key(source_url)` in `packages/feed-schema/gist_contract.py`, used by `packages/gists/aibytes_gists/draft.py` and `build.py`).
- The Product Hunt API returns the product page as a launch's `url`. A company that launches again under the same product gets the same URL each time: every Claude launch is `https://www.producthunt.com/products/claude`.
- The second launch is therefore treated as a repeat of the first. No new gist is written, and the new item is added to the old gist's `appearances`.

## Evidence

`content/gists/ph-claude-meetings.json` lists all of these as appearances:

- `ph-claude-meetings-2026-11-14` (correct)
- `ph-claude-duet-3-2026-12-12`
- `ph-claude-opus-5-6-2026-12-22` and `ph-claude-opus-5-6-2026-12-23`
- `ph-claude-3d-builds-2026-12-24`

Found while building the Issue #24 gists (AIB-177p). The Claude Opus 5.6 row was dropped from that issue because of it. Any product that launches more than once on Product Hunt can hit this.

## Expected

Each launch gets its own gist. The same launch seen again on another day is still a repeat.

## Things to settle in the fix

- What identifies a launch: the snapshot already stores the launch's own `id` and `slug` next to `url`.
- Published contract: `content/gists/index.json` has one entry per `source_key`, and existing slugs must not change. Add fields, never rename or remove them (`.claude/rules/feed-schema.md`).
- The three wrong launches already published need their own gists, and their appearances moved off `ph-claude-meetings`.
- Whether other Product Hunt gists have collected unrelated launches the same way.

## Checklist

- [x] 1. Identify a Product Hunt launch by its own id or slug, not the shared product URL <!-- longclaw:item=ck_d2056cbf -->
- [x] 2. Test: two launches of one product get two gists; the same launch on two days stays one <!-- longclaw:item=ck_fb624640 -->
- [x] 3. Audit existing Product Hunt gists for appearances that belong to other launches <!-- longclaw:item=ck_9efae735 -->
- [x] 4. Write gists for Claude Duet 3, Claude Opus 5.6 and Claude 3D Builds, and move their appearances <!-- longclaw:item=ck_b06320f9 -->
- [x] 5. Run validate.py and confirm the live pages <!-- longclaw:item=ck_1aaf5ef6 -->

## Activity

<!-- longclaw:event
id: evt_c127a5e4
kind: create
occurred_at: 2026-12-28T11:26:24.137Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_e3c8b569
kind: update
occurred_at: 2026-12-28T13:39:49.625Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: todo
    to: in_progress
  - field: checklist.ck_d2056cbf.checked
    from: "false"
    to: "true"
  - field: checklist.ck_fb624640.checked
    from: "false"
    to: "true"
  - field: checklist.ck_9efae735.checked
    from: "false"
    to: "true"
  - field: checklist.ck_b06320f9.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_dd0efdde
kind: update
occurred_at: 2026-12-30T09:58:47.428Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: in_progress
    to: in_review
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_614f30f0
kind: update
occurred_at: 2026-12-31T13:26:03.871Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_1aaf5ef6.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_9fd32afd
kind: update
occurred_at: 2026-12-31T13:26:03.891Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: in_review
    to: done
-->
### Claude Code updated this ticket

Merged as #116 (5738917). validate.py passes, and all nine new launch gists are live and match the repo: Claude Duet, Claude Opus 5.6, Claude 3D Builds, Claude Cross-Project Messaging, Claude Saved Logins, GPT-6.3 Astra, GPT-6.2 Cyber, Mistral 5 and Loglane. Claude Meetings is back to its own launch only.
<!-- /longclaw:event -->
