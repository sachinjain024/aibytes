---
format: longclaw.ticket/v1
id: b82d21d9-04ce-400f-9569-b55a276b0a8a
key: AIB-174d
title: Primary link button text is invisible on hover
status: done
priority: p1
created_at: 2026-12-11T05:42:50.284Z
updated_at: 2026-12-11T05:44:50.096Z
---

On a gist page, hovering the primary Source button (e.g. "Product Hunt") turns its label link-blue and underlined on the blue accent background, so the text disappears.

Cause: the Ledger base rule `a:hover { color: var(--link); text-decoration: underline }` (specificity 0,1,1) outranks `.ldg-btn--primary` (0,1,0) for any button rendered as an <a>. `.ldg-prose a` does the same at rest wherever a button sits in prose (the extension's gist panel).

Fix: keep the base link rules in packages/design-system/styles.css off `.ldg-btn` with `:where(:not(.ldg-btn))`, which leaves their specificity unchanged.

## Checklist

- [x] Exclude .ldg-btn from base link rules <!-- longclaw:item=ck_9ad1e3bf -->
- [x] Tests pass <!-- longclaw:item=ck_246d79be -->

## Activity

<!-- longclaw:event
id: evt_e28da625
kind: create
occurred_at: 2026-12-11T05:42:50.284Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_63ade4c1
kind: update
occurred_at: 2026-12-11T05:44:50.096Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: in_progress
    to: done
  - field: checklist.ck_9ad1e3bf.checked
    from: "false"
    to: "true"
  - field: checklist.ck_246d79be.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Fixed in packages/design-system/styles.css: the base a:hover, .app-main p a and .ldg-prose a rules now skip .ldg-btn via :where(:not(.ldg-btn)). Design-system, web and extension tests pass; the web build keeps the selector.
<!-- /longclaw:event -->
