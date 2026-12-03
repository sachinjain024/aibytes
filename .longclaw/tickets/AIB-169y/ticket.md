---
format: longclaw.ticket/v1
id: 1dd7cc03-57cf-4ee8-984f-b4f77653c66c
key: AIB-169y
title: "Issue #21: 06 Dec 2026"
status: done
priority: urgent
type: newsletter
due: 2026-12-06
created_at: 2026-12-03T06:16:06.884Z
updated_at: 2026-12-03T13:54:03.933Z
---

Weekly aiBytes_ Issue #21.

- Send date: Monday 7 Dec 2026 (ISO week 50)
- Branch named for this ticket → PR against `main`
- Source data: `newsletter/data/2026/…/weeks/week-49/` (ProductHunt, HackerNews, TechCrunch, GitHub, X)
- Output: `newsletter/issues/2026/week-50-Issue-21/` (issue HTML, Substack export, thumbnails)
- First step: import last week's web-signup subscribers into the Substack list (`packages/subscribers/subscribers.py export` → Substack import → `mark-imported`).

Checklist copied from Issue #20 (AIB-154m), without the one-off Chrome extension intro.

## Checklist

- [x] Import last week's web-signup subscribers to the newsletter <!-- longclaw:item=ck_6964d95f -->
- [x] Fetch weekly sources (ProductHunt, HackerNews, TechCrunch, GitHub) <!-- longclaw:item=ck_8ae104c6 -->
- [x] Shortlist X posts for Viral on X <!-- longclaw:item=ck_cf4481bc -->
- [x] Decide whether to include the Official Announcements section from X <!-- longclaw:item=ck_3630233b -->
- [x] Publish the weekly gists to main <!-- longclaw:item=ck_b9b2ae5f -->
- [x] Generate Weekly Content <!-- longclaw:item=ck_8f4ccaf9 -->
- [x] Update the Content <!-- longclaw:item=ck_de908b42 -->
- [x] Finalize Title & Description <!-- longclaw:item=ck_ce850641 -->
- [x] Update Intro Content <!-- longclaw:item=ck_73344f93 -->
- [x] Generate Thumbnail <!-- longclaw:item=ck_5a54ca14 -->
- [x] Create the Substack draft <!-- longclaw:item=ck_1ced1411 -->
- [x] Send the newsletter <!-- longclaw:item=ck_457fa189 -->
- [x] Create the LC Tickets for AI Learning Backlog <!-- longclaw:item=ck_c2664151 -->
- [x] Commit the issue output and open a PR against main <!-- longclaw:item=ck_36035e69 -->

## Activity

<!-- longclaw:event
id: evt_7188472b
kind: create
occurred_at: 2026-12-03T06:16:06.884Z
actor:
  type: human
  id: local
-->
### You created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_6713c198
kind: update
occurred_at: 2026-12-03T06:28:51.468Z
actor:
  type: human
  id: local
changes:
  - field: status
    from: todo
    to: in_progress
  - field: checklist.ck_6964d95f.checked
    from: "false"
    to: "true"
-->
### You updated this ticket

Subscriber import skipped this week at the publisher's call.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_33d04207
kind: update
occurred_at: 2026-12-03T06:29:44.187Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_8ae104c6.checked
    from: "false"
    to: "true"
-->
### You updated this ticket

Fetched into newsletter/data/2026/12/weeks/week-49/ (PH, HN, TC, GitHub). GitHub top 9 had only 3 repos outside Issues #16-#20; a deeper 40-repo pool is in the session scratchpad.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_f3c2d6d0
kind: comment
occurred_at: 2026-12-03T06:48:22.525Z
actor:
  type: human
  id: local
-->
### You commented

GitHub picks (publisher): coreyhaines31/marketingskills, CopilotKit/OpenBot, vercel-labs/agent-skills, runkids/skillshare, google-labs-code/design.md, QwenLM/qwen-code, microsoft/PyRIT. Written to week-49/github/gh_data.json from the 40-repo pool.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3573659f
kind: update
occurred_at: 2026-12-03T10:23:54.205Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_cf4481bc.checked
    from: "false"
    to: "true"
  - field: checklist.ck_3630233b.checked
    from: "false"
    to: "true"
-->
### You updated this ticket

X shortlist recorded from x_review.md: 7 Viral on X insights (@poteto, @NateSilver538, @ClassicGamerTWR, @_jensec, @PatrickToulme, @mardehaym, @lyraxana) and 3 Official Announcements (@build, @OpenAI, @claudeai). Emojis set.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b394754f
kind: update
occurred_at: 2026-12-03T10:46:05.326Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_b9b2ae5f.checked
    from: "false"
    to: "true"
  - field: checklist.ck_8f4ccaf9.checked
    from: "false"
    to: "true"
-->
### You updated this ticket

Gists published in PR #84 (16 new, 20 updated). The 6 new repo gists go live when the issue PR adds content/weekly/issues/issue-21.json. Review artifact: https://claude.ai/artifact/SUhCdxMsvpSFmmCNDMPTqd
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_0b005fcb
kind: update
occurred_at: 2026-12-03T11:32:30.900Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_ce850641.checked
    from: "false"
    to: "true"
-->
### You updated this ticket

Title: 🧱 Amazon goes open-weight and Claude finds a dwarf planet. Description: Plus Cursor becoming Grok Build, Google's DESIGN.md for coding agents, and $409k in bug bounties won with AI agents.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_77681ecb
kind: update
occurred_at: 2026-12-03T12:42:29.482Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_73344f93.checked
    from: "false"
    to: "true"
-->
### You updated this ticket

Intro: option 4c from https://claude.ai/artifact/UtfAJw9dNqfEU7bK1iyTNb, opening straight on Amazon's Ergo with more detail. Decision record: newsletter/artifacts/2026-Dec-03-Intro-who-keeps-your-words-taste.html
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_358a9b75
kind: update
occurred_at: 2026-12-03T13:42:41.698Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_5a54ca14.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Thumbnail: Grok's variant picked (newsletter/issues/2026/week-50-Issue-21/thumbnails/issue-21-hero-grok.jpg, 143KB), copied to ~/Downloads for the Substack upload. Antigravity's variant (issue-21-hero-agy.jpg) kept in the repo as the alternative. Skill fixed so an image-capable agent generates the image itself and saves it into .cache/thumbnails/.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_0c3b6292
kind: update
occurred_at: 2026-12-03T13:50:28.830Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_1ced1411.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Substack draft created (unpublished, no email): https://newsletter.aibytes.io/publish/post/227674678. Title and subtitle set; body pasted from the staged export. Sections in order (GitHub now above Products), ranked lists 7/7/5/5, pull quote and 3 announcement blockquotes in place, status Saved. Left for the publisher: hero (issue-21-hero-grok.jpg in ~/Downloads), subscribe button, and the send once aibytes.io/weekly/issue-21 is live.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3f4f23d4
kind: update
occurred_at: 2026-12-03T13:53:11.718Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_457fa189.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Sent: https://newsletter.aibytes.io/p/amazon-goes-open-weight-and-claude. At send time aibytes.io/weekly/issue-21 and 6 of 7 repo gists were still 404; the issue PR takes them live.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_7fa4f46b
kind: update
occurred_at: 2026-12-03T13:54:03.933Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: in_progress
    to: done
  - field: checklist.ck_de908b42.checked
    from: "false"
    to: "true"
  - field: checklist.ck_c2664151.checked
    from: "false"
    to: "true"
  - field: checklist.ck_36035e69.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Content updates landed (intro trimmed, GitHub moved above Products). Learning backlog: AIB-170f, empty since no rows were tagged L/E. PR #87 (https://github.com/sachinjain024/aibytes/pull/87) squash-merged to main; Pages deploys the issue page and the repo gists.
<!-- /longclaw:event -->
