---
format: longclaw.ticket/v1
id: 72f21df3-5b53-498b-a74a-d6e6d75ae7cc
key: AIB-168j
title: "Incremental gists: add one gist to an edition, and item-scoped runner re-runs"
status: done
priority: p2
created_at: 2026-12-01T10:08:54.436Z
updated_at: 2026-12-31T13:10:18.174Z
---

Add a single gist to a published edition as an incremental change, and make the daily runner incremental too, so a run only overrides the item it is changing and never the rest of the batch.

## Why

AIB-167e added the "Cursor becomes Grok Build" gist by hand. It took scratchpad scripts, a manual edition run, a wait for the edition to land, and a rebase. The one real gap: `run.py` rebuilds a date's edition from scratch every time. A re-run or a late scheduled run would drop a hand-added item (or fail `validate.py` on its gist) and rewrite every item's summary, rank and gist. Adding one gist must touch only that item, its gist file and its index entry.

## Principle: incremental, item-scoped writes

- The unit of change is one item: its edition entry, its gist file, its `gists/index.json` entry, and the edition's counts and index total.
- A run never rewrites an item it did not change. Summaries, gists and ranks already published for a date stay unless that item is the one being redone.
- Every write is checked on a copy first and lands all at once, or not at all, the way `hide.py` and `gists build` work.
- Additive to `content/` only: no renamed or removed fields (a shipped extension reads it).
- A run never drops a published item or deletes a gist, however often it runs.

## Plan

- Spec: `docs/specs/AIB-168j-incremental-gists.md`
- Plan: `docs/plans/AIB-168j-plan.md`
- Tasks: `docs/plans/AIB-168j-todo.md`, numbered as in the checklist below

## Checklist

- [x] 1. Ticket and topic branch <!-- longclaw:item=ck_9f4ac05c -->
- [x] 2. Spec (docs/specs) and plan + todo (docs/plans); publisher approves <!-- longclaw:item=ck_abcbbd6d -->
- [x] 3. gists.py add: item-scoped command <!-- longclaw:item=ck_276a6b41 -->
- [x] 3.1 content/manual.json: schema, validate.py check, Grok Build item back-filled <!-- longclaw:item=ck_7fabf889 -->
- [x] 3.2 gists.py add: one item and its gist into the latest edition; checked on a copy; --dry-run <!-- longclaw:item=ck_e9423381 -->
- [x] 3.3 --figure: copy and size-check the image, set figure.url <!-- longclaw:item=ck_ea080980 -->
- [x] 4. Runs merge into a published edition <!-- longclaw:item=ck_24f393ba -->
- [x] 4.1 Curate merge: published items kept as they are, new ones at the end of their category <!-- longclaw:item=ck_f9d3e34c -->
- [x] 4.2 Gists step leaves existing gists alone and retries missing ones <!-- longclaw:item=ck_f1dcb5ac -->
- [x] 4.3 Runner: nothing-new path, Slack wording <!-- longclaw:item=ck_fc3a415a -->
- [x] 4.4 run.py --item ID: redo one item <!-- longclaw:item=ck_45ba92db -->
- [x] 4.5 Push safety: clean start, failed runs stash their own files, a colliding push fails cleanly and a re-run merges <!-- longclaw:item=ck_050dc889 -->
- [x] 5. /proj-add-gist skill <!-- longclaw:item=ck_69be2248 -->
- [x] 5.1 SKILL.md: ticket, research, draft, preview, approval, add, PR, live check <!-- longclaw:item=ck_6fe763d1 -->
- [x] 5.2 scripts/ plus tests/test_proj_add_gist.py <!-- longclaw:item=ck_05605401 -->
- [x] 6. Rules: feed-schema.md + gists.md name the sanctioned path and the incremental rule <!-- longclaw:item=ck_25343cd7 -->
- [x] 7. Full test suite + validate.py pass; PR opened and merged <!-- longclaw:item=ck_66fee0e9 -->

## Activity

<!-- longclaw:event
id: evt_8d3765b7
kind: create
occurred_at: 2026-12-01T10:08:54.436Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_cac271fd
kind: update
occurred_at: 2026-12-01T10:09:01.170Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_9f4ac05c.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Branch AIB-168j-incremental-gists from main (ed7773a). Follows AIB-167e.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_123d7a07
kind: comment
occurred_at: 2026-12-02T05:09:25.766Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Spec drafted: docs/specs/AIB-168j-incremental-gists.md (awaiting publisher review; Q1-Q4 open)
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_119fd722
kind: comment
occurred_at: 2026-12-13T18:14:41.440Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Spec committed on AIB-168j-incremental-gists (9d8aee5): docs/specs/AIB-168j-incremental-gists.md. Parked until these are answered; item 2 stays open.

Open questions for the publisher:

Q1. Scheduled run on an already-published date: skip (proposed: safest; later stories only via a manual --refresh) or refresh (picks them up automatically, but appends items after readers have seen the edition)?

Q2. Should gists.py add work before the date's edition exists? Proposed: refuse in v1. Alternative: queue the item in manual.json and let the run's merge insert it and build its gist (the gist would land later than the item).

Q3. Where do new items go in a --refresh? Proposed: after the current last rank, so nothing a reader has seen moves. Alternative: merge into the full ranking, which renumbers existing items.

Q4. Record hand-added items in a separate content/manual.json (proposed: the item schema the extension reads stays untouched) or as a "manual": true field on the item (simpler, but widens the item schema)?
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_ad9b525c
kind: comment
occurred_at: 2026-12-26T12:29:14.021Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Moved to a dedicated worktree on 2026-12-26: aibytes-agents-AIB-168j, beside the main checkout, branch AIB-168j-incremental-gists (local only, not pushed). The main checkout is back on main. This ticket file moved with the branch and is not committed yet.

State: the spec commit is 048c18d, rebased on 2026-12-22 (it was 9d8aee5). Still parked on Q1-Q4 below item 2; no code written.

Before building: rebase onto main, which is 5 commits ahead. That brings in PR #108, without which four ProseLinkTests fail on this branch. The worktree has no .env or node_modules yet.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2e548435
kind: update
occurred_at: 2026-12-31T10:46:30.310Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_7fabf889.text
    from: 4.1 Manual-items carry-forward file, written by gists.py add
    to: "3.1 content/manual.json: schema, validate.py check, Grok Build item back-filled"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_facbf555
kind: update
occurred_at: 2026-12-31T10:46:30.330Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_7fabf889.moved
    from: "10"
    to: "4"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_71cd68ca
kind: update
occurred_at: 2026-12-31T10:46:30.349Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_e9423381.text
    from: 3.1 Insert or replace one item by id, top of its category, rank shift, counts and totals
    to: "3.2 gists.py add: one item and its gist into the latest edition; checked on a copy; --dry-run"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_8fe2eb65
kind: update
occurred_at: 2026-12-31T10:46:30.366Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_ea080980.text
    from: "3.3 --figure: copy and size the image, set figure.url"
    to: "3.3 --figure: copy and size-check the image, set figure.url"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3cc44bbb
kind: update
occurred_at: 2026-12-31T10:46:30.382Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_1465d5bb.removed
    from: 3.2 Gist file + index entry; a re-add of the same source updates in place
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_220d8f0e
kind: update
occurred_at: 2026-12-31T10:46:30.399Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_c0a456ad.removed
    from: 3.4 Validate on a copy, all or nothing; --dry-run
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_8a165822
kind: update
occurred_at: 2026-12-31T10:46:30.416Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_b7140e99.removed
    from: 3.5 Tests in tests/test_gists.py
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_8ce0d00c
kind: update
occurred_at: 2026-12-31T10:46:30.432Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_24f393ba.text
    from: 4. Incremental runner
    to: 4. Runs merge into a published edition
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_909c49a8
kind: update
occurred_at: 2026-12-31T10:46:30.447Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_f9d3e34c.text
    from: "4.2 Curate rebuild merges: existing items keep summary, rank and gist"
    to: "4.1 Curate merge: published items kept as they are, new ones at the end of their category"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_93bfddcc
kind: update
occurred_at: 2026-12-31T10:46:30.466Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_f1dcb5ac.text
    from: 4.3 run.py skips a published date unless --force or --item ID
    to: 4.2 Gists step leaves existing gists alone and retries missing ones
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_a055f106
kind: update
occurred_at: 2026-12-31T10:46:30.482Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_fc3a415a.text
    from: "4.4 Tests: manual items survive, --item touches one item, a duplicate run is a no-op"
    to: "4.3 Runner: nothing-new path, Slack wording"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_6a8103c4
kind: update
occurred_at: 2026-12-31T10:46:30.500Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_45ba92db.added
    to: "4.4 run.py --item ID: redo one item"
  - field: checklist.ck_050dc889.added
    to: 4.5 A push that collides with a hand-added gist fails cleanly; a re-run merges
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_c4ff28c4
kind: update
occurred_at: 2026-12-31T10:46:30.540Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_45ba92db.moved
    from: "16"
    to: "11"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_e20e76d4
kind: update
occurred_at: 2026-12-31T10:46:30.558Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_050dc889.moved
    from: "17"
    to: "12"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_0cb0b77e
kind: comment
occurred_at: 2026-12-31T10:46:30.578Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Publisher's decisions, 2026-12-31. Q1: a run on a published date refreshes it by merging; nothing is lost on repeat runs and gists stay reachable by URL (replaces the proposed skip; --refresh and --force are gone). Q2: an ad hoc link goes into the latest existing edition. Q3: items a refresh finds go at the end of their category. Q4: a separate content/manual.json, which the merge also reads.

Spec updated; plan and task list written, awaiting the publisher's review. Checklist rewritten to match the plan's numbers.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_85362c8e
kind: update
occurred_at: 2026-12-31T10:46:39.516Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: description
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_39370531
kind: update
occurred_at: 2026-12-31T12:06:29.457Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_050dc889.text
    from: 4.5 A push that collides with a hand-added gist fails cleanly; a re-run merges
    to: "4.5 Push safety: clean start, failed runs stash their own files, a colliding push fails cleanly and a re-run merges"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_4f0f6d03
kind: update
occurred_at: 2026-12-31T12:06:29.478Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_abcbbd6d.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Publisher approved the plan on 2026-12-31 after two review rounds on PR #117. Building starts at 3.1.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_c313f281
kind: update
occurred_at: 2026-12-31T12:09:29.636Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_7fabf889.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_57ddc1bf
kind: update
occurred_at: 2026-12-31T12:11:31.408Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_e9423381.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3a59a43e
kind: update
occurred_at: 2026-12-31T12:11:56.503Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_ea080980.checked
    from: "false"
    to: "true"
  - field: checklist.ck_276a6b41.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_e984521d
kind: update
occurred_at: 2026-12-31T12:15:29.479Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_f9d3e34c.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3b0e91c4
kind: update
occurred_at: 2026-12-31T12:18:44.252Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_f1dcb5ac.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_4752d4db
kind: update
occurred_at: 2026-12-31T12:20:01.095Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_fc3a415a.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_f79bbfc3
kind: update
occurred_at: 2026-12-31T12:22:49.850Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_45ba92db.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_d7004cfb
kind: update
occurred_at: 2026-12-31T12:23:38.291Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_050dc889.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_37aa5d82
kind: update
occurred_at: 2026-12-31T12:23:38.312Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_24f393ba.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_fb623623
kind: update
occurred_at: 2026-12-31T12:28:08.622Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_6fe763d1.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_f2d90569
kind: update
occurred_at: 2026-12-31T12:28:08.644Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_05605401.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_a3b22132
kind: update
occurred_at: 2026-12-31T12:28:08.664Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_69be2248.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_d894c43c
kind: update
occurred_at: 2026-12-31T12:28:50.471Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_25343cd7.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2fc751b6
kind: update
occurred_at: 2026-12-31T13:10:18.174Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: in_progress
    to: done
  - field: checklist.ck_66fee0e9.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Merged in PR #117 (9a18f3b). Repeat run on Actions for 2026-12-30 (run 52970163924): all 30 published items unchanged, 5 new items added at the end with their gists, content valid. PR #116 still has to teach gists.py add to match a Product Hunt launch by its id.
<!-- /longclaw:event -->
