---
format: longclaw.ticket/v1
id: 5d650303-821f-4db3-afdc-e738aa5a9892
key: AIB-157n
title: Google search shows an edition card's summary as aibytes.io's description
status: canceled
priority: p2
labels:
  - app
type: bug
created_at: 2026-11-30T11:58:29.257Z
updated_at: 2026-12-09T17:04:58.314Z
---

Google's result for aibytes.io shows a snippet taken from one day's edition card, not the site's description. Reported 2026-11-30.

## What Google shows

- Title: **aiBytes**
- Snippet: "In-house video model that combines up to nine reference images and videos into 5-15 second clips with native audio, tuned for animation, 3D and product shots."

That is the summary of a single item from a past daily edition. Anyone searching for the site gets a description of some unrelated video model, not of aiBytes_. 

![Google result for aibytes.io](attachments/att_61719019-google-search-snippet.png)


## Expected

The snippet describes the site, e.g. the homepage meta description: "The latest in AI for developers: launches, repos, threads, and news in one daily edition."

## What's there today (checked 2026-11-30)

- `https://aibytes.io/` serves `<title>aiBytes_</title>` and the correct `<meta name="description">` from `apps/web/index.html:6`.
- The homepage has **no** canonical link, `og:*` tags or JSON-LD. Edition, issue and gist pages get these from `withHead` in `apps/web/src/pageMeta.js`; the root page does not.
- The snippet text is not in the served HTML. The client renders it as the top card, so Google indexed the rendered page and chose that card's summary over the meta description.

## Likely causes to check

- Google rewrites snippets when the meta description looks generic or doesn't match the query. The rendered body (today's cards) wins.
- The root page lacks the head treatment other built pages get (canonical, OG, `WebSite`/`Organization` JSON-LD with the site name).
- Google's title shows "aiBytes", not "aiBytes_". A `WebSite` structured-data `name` would pin the site name.

## Done when

- The root page carries a canonical URL, OG tags and `WebSite` JSON-LD, built the same way as the other pages, with a test.
- Optionally, the edition text on `/` is marked `data-nosnippet` so Google can't quote a single card as the site's description.
- Re-indexing is requested in Search Console, and the Google result for `aibytes.io` shows the site description.

## Checklist

- [x] Add canonical, OG tags and WebSite JSON-LD to the root page, with a build test <!-- longclaw:item=ck_a628e136 -->
- [ ] Decide on data-nosnippet for the edition cards on / <!-- longclaw:item=ck_4c0f21ac -->
- [ ] Request re-indexing in Search Console and confirm the Google snippet <!-- longclaw:item=ck_60c4d3b4 -->

## Attachments

<!-- longclaw:attachment
id: att_61719019
file: attachments/att_61719019-google-search-snippet.png
name: google-search-snippet.png
media_type: image/png
size: 19800
added_at: 2026-11-30T11:58:50.000Z
added_by:
  type: agent
  id: claude-code
  name: Claude Code
-->
<!-- /longclaw:attachment -->

## Activity

<!-- longclaw:event
id: evt_1b1aae08
kind: create
occurred_at: 2026-11-30T11:58:29.257Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_47a4c39e
kind: update
occurred_at: 2026-12-09T17:04:58.314Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: todo
    to: canceled
  - field: checklist.ck_a628e136.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Closed as superseded by AIB-171i. PR #88 (c179643) added a canonical, OG tags and WebSite JSON-LD to / (apps/web/src/pageMeta.js) and requested indexing. What remains, confirming Google's snippet for / and the data-nosnippet decision, belongs with the AIB-172r two-week check.
<!-- /longclaw:event -->
