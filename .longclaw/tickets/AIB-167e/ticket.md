---
format: longclaw.ticket/v1
id: dd08a72a-0547-4c85-b9bf-02f52f9e6bd5
key: AIB-167e
title: "Gist: Cursor becomes Grok Build"
status: done
priority: urgent
created_at: 2026-12-01T08:25:15.250Z
updated_at: 2026-12-01T09:34:44.161Z
---

Hand-written news gist for the Cursor -> Grok Build rebrand (announced 2026-12-01 by @build on X: https://x.com/build/status/2127470300136964424). Add it as a News item in the 2026-12-01 edition, with the announcement screenshot as the gist image if gists support images. Sources: the X post, HN thread, TechCrunch, the official Cursor / xAI announcement, plus community reaction. The publisher reviews the gist text before it goes live.

## Checklist

- [x] 1. Create this ticket and the topic branch <!-- longclaw:item=ck_1cef682e -->
- [x] 2. Fetch sources: X post, HN, TechCrunch, official Cursor / Grok announcement <!-- longclaw:item=ck_9f363909 -->
- [x] 3. Gather community reaction (HN thread, X replies/quotes) <!-- longclaw:item=ck_458f1c5e -->
- [x] 4. Check whether gists support an image; prepare the screenshot <!-- longclaw:item=ck_6e0af69f -->
- [x] 5. Draft the gist (lede, key points, why it matters, community reaction) <!-- longclaw:item=ck_afe50423 -->
- [x] 6. Publisher reviews the gist content <!-- longclaw:item=ck_54354683 -->
- [x] 7. Add the item to the 2026-12-01 edition under News, build the gist, run validate.py <!-- longclaw:item=ck_d7bd6b6d -->
- [x] 8. Commit, push, open the PR and merge <!-- longclaw:item=ck_951f3440 -->

## Activity

<!-- longclaw:event
id: evt_9ea3e2e0
kind: create
occurred_at: 2026-12-01T08:25:15.250Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_e9455f3a
kind: update
occurred_at: 2026-12-01T08:25:18.003Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_1cef682e.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Branch AIB-167e-grok-build-gist from main.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_4ff1b8fe
kind: update
occurred_at: 2026-12-01T08:26:29.270Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_9f363909.checked
    from: "false"
    to: "true"
  - field: checklist.ck_458f1c5e.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Sources: grok.com/news/cursor-is-now-grok-build, HN 50703885 + 50703930, Engadget (Bonifacic, Nov 30), daily.dev thread. No TechCrunch article on the rebrand.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2eefe15d
kind: update
occurred_at: 2026-12-01T08:27:22.690Z
actor:
  type: human
  id: local
changes:
  - field: priority
    from: p2
    to: urgent
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_1a3a3822
kind: update
occurred_at: 2026-12-01T08:27:36.588Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_6e0af69f.checked
    from: "false"
    to: "true"
  - field: checklist.ck_afe50423.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Gists take image {type: thumbnail, url}. content/ copies JSON only, so the screenshot (JPEG, 64KB) goes in apps/web/public/gist-images/. The gist is drafted as kind hn under category news, with HN discussion links. Waiting for the publisher's review.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_a43c05c6
kind: comment
occurred_at: 2026-12-01T08:31:08.978Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Local preview on the dev server (npm run dev:web). I had to change the draft after validate.py ran: hn gists don't allow why_it_matters, so its point became key point 4/5, and the second HN thread is now a source link. content/editions/2026-12-01.json and its content/index.json entry are a LOCAL PREVIEW ONLY; don't commit them.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_dd57b96a
kind: comment
occurred_at: 2026-12-01T08:40:43.250Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Publisher asked for the image on the gist and the X post as a reference. Chose: an opt-in gist 'figure' (url, alt) added to the contract (gist_contract.py, gist.schema.json, feed.d.ts, tests), drawn full width under the lede and above Stats. Source-role links now show as a References list. GistView + css + d.ts + prompt.md + tests are updated. Before committing: switch the figure URL from localhost to aibytes.io, and write the decision record for the 40px-image exception.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_1d01c003
kind: comment
occurred_at: 2026-12-01T08:42:27.149Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Share preview: gistHead now prefers figure (with og:image:alt), else image.url. A figure or a thumbnail gets twitter:card summary_large_image; a logo or avatar keeps summary. Tests: pageMeta +2, web 228 pass.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_e29fe717
kind: comment
occurred_at: 2026-12-01T08:47:59.749Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Code committed separately (figure, References, share cards, decision record). Content waits for the runner's 2026-12-01 edition.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_cb23aeb5
kind: update
occurred_at: 2026-12-01T09:34:44.161Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: in_progress
    to: done
  - field: checklist.ck_54354683.checked
    from: "false"
    to: "true"
  - field: checklist.ck_d7bd6b6d.checked
    from: "false"
    to: "true"
  - field: checklist.ck_951f3440.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Edition 2026-12-01 was published by a manual edition run (46616819151). Item added at rank 3, top of AI News; validate.py and the full suites pass. PR #83 merged. Live at https://aibytes.io/gists/hn-cursor-becomes-grok-build
<!-- /longclaw:event -->
