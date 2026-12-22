---
format: longclaw.ticket/v1
id: 900b6b0c-f7c8-44bf-8ac9-621abefdb7c9
key: AIB-158v
title: "Gist page: \"More from\" items open the source in a new tab instead of their gist"
status: done
priority: p2
labels:
  - app
type: bug
created_at: 2026-11-30T12:00:23.681Z
updated_at: 2026-12-22T13:38:22.701Z
---

On a gist page (`/gists/<slug>`), tapping an item in the **More from …** list below the gist opens that item's source (the product, repo, article or thread) in a new tab, not the item's gist. Reported 2026-11-30.

## Expected

An item that has a gist opens its gist page **in the same tab**, the same as a card title on the feed. An item with no gist keeps today's behaviour and opens the source.

## Cause

`apps/web/src/GistPage.jsx:48` renders each "More from" row as
`<ListRow item={item} front=… saved=… onToggleSave=… starPos="visual" />` without a `gistHref`.
Ledger's card (`packages/design-system/components/content/Card.jsx`) links the title to the gist only when `gistHref` is passed. Otherwise it links to `item.url` with `target="_blank"`; `Card.test.js` covers both cases. The feed passes `gistHref: gistPath(item.gist)` (`apps/web/src/App.jsx:631`), but the gist page doesn't.

The rows come from `moreFrom()` in `apps/web/src/gistSite.js:20`, which keeps all of an edition's or issue's in-feed items, with or without a gist.

## Done when

- A "More from" row whose item has a gist links its title to `/gists/<slug>` in the same tab: no `target`, no `rel`.
- A row whose item has no gist still opens the source in a new tab.
- The built gist page has a test for both kinds of row.
- Checked in a browser on a built gist page at desktop and phone widths.

Related: AIB-159n (seamless mobile navigation). Every source link opened from "More from" adds another tab.

## Checklist

- [x] Pass gistHref to the More-from rows on the gist page <!-- longclaw:item=ck_0d4eb653 -->
- [x] Test the built gist page: gist rows link in the same tab, rows without a gist open the source <!-- longclaw:item=ck_2a2e3701 -->
- [x] Check in a browser at desktop and phone widths <!-- longclaw:item=ck_c0638cca -->

## Activity

<!-- longclaw:event
id: evt_ca1bb245
kind: create
occurred_at: 2026-11-30T12:00:23.681Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_5823a6fc
kind: update
occurred_at: 2026-12-22T13:38:22.701Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: todo
    to: done
  - field: checklist.ck_0d4eb653.checked
    from: "false"
    to: "true"
  - field: checklist.ck_2a2e3701.checked
    from: "false"
    to: "true"
  - field: checklist.ck_c0638cca.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

More-from rows pass gistHref when the item has a gist. Built-page test covers both kinds of row; checked by clicking through a built gist page at 390px and 1280px.
<!-- /longclaw:event -->
