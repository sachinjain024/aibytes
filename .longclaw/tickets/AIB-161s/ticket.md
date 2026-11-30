---
format: longclaw.ticket/v1
id: 10364f99-415e-4866-afd4-d50479bcdaa0
key: AIB-161s
title: Decide the right order of categories
status: todo
priority: p3
labels:
  - app
type: feature
created_at: 2026-11-30T12:01:32.068Z
updated_at: 2026-11-30T12:01:32.068Z
---

Work out the right order for the four categories and apply it everywhere they're listed. Logged 2026-11-30.

## Today's order (checked 2026-11-30)

1. New Products (`launches`)
2. Trending Dev Projects (`repos`)
3. AI News (`news`)
4. HN Threads (`hn`)

It's set in two places that have to agree:

- `apps/web/src/filters.js:9`: `CATEGORIES`, the order of the sidebar, mobile menu and category filter on aibytes.io.
- `packages/curate/aibytes_curate/relevance.py:47`: `CATEGORY_ORDER`. Curate sorts each edition's items by category, then source, then fetch rank, so this is the order items appear in `content/editions/*.json`. Its comment says it matches "the app's section order".

The same order is copied into Ledger's samples: `packages/design-system/components/navigation/Sidebar.default.json`, `sidebar.card.html`, `Sidebar.prompt.md` and `content/feed.card.html`.

## Questions to answer

- What should a reader see first: news (what happened), or products and repos (what to try)? Which matches why people come to aiBytes_?
- Use what we have: category filter clicks and gist opens per category (`track` events) to see what readers actually pick.
- Should the order follow the weekly newsletter's section order, so the email and the app read the same way? Or does each surface have a reason to differ?
- Should "All" stay first?

## Constraints

- `content/` is a published contract read by the shipped extension. Changing `CATEGORY_ORDER` only reorders items inside new edition files. No field changes, and the feed sorts by `rank`, so the extension and older editions are unaffected. Run `validate.py` anyway.
- This is a taste decision: propose numbered order variations as an artifact first, then record the choice in `docs/decisions/product/`.

## Done when

- The order is chosen and recorded in a decision record.
- `filters.js`, `CATEGORY_ORDER` and Ledger's samples all carry it, with tests updated.
- Checked on aibytes.io at desktop and phone widths, and the next curated edition validates.

## Checklist

- [ ] Look at category usage (filter clicks, gist opens) and the newsletter's section order <!-- longclaw:item=ck_d919f0fd -->
- [ ] Propose order variations as an artifact <!-- longclaw:item=ck_3f2230eb -->
- [ ] Record the decision in docs/decisions/product/ <!-- longclaw:item=ck_9a027e47 -->
- [ ] Apply it to filters.js, CATEGORY_ORDER and Ledger samples, with tests <!-- longclaw:item=ck_9b4a7bfd -->
- [ ] Check on aibytes.io and validate the next edition <!-- longclaw:item=ck_6590d801 -->

## Activity

<!-- longclaw:event
id: evt_f28b9530
kind: create
occurred_at: 2026-11-30T12:01:32.068Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->
