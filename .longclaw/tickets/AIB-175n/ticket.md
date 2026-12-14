---
format: longclaw.ticket/v1
id: 0de85b64-f7e1-4d36-a0ba-ca0094cffc25
key: AIB-175n
title: "Issue #22: 13 Dec 2026"
status: done
priority: urgent
type: newsletter
due: 2026-12-14
created_at: 2026-12-13T18:30:17.436Z
updated_at: 2026-12-14T10:35:47.156Z
---

Weekly aiBytes_ Issue #22.

- Send date: Monday 14 Dec 2026 (ISO week 51)
- Branch: `issue-22` → PR against `main`
- Source data: `newsletter/data/2026/12/weeks/week-50/` (ProductHunt, HackerNews, TechCrunch, GitHub, X)
- Output: `newsletter/issues/2026/week-51-Issue-22/` (issue HTML, Substack export, thumbnails)
- First step: import last week's web-signup subscribers into the Substack list (`packages/subscribers/subscribers.py export` → Substack import → `mark-imported`).

Checklist copied from Issue #21 (AIB-169y).

## Checklist

- [x] Import last week's web-signup subscribers to the newsletter <!-- longclaw:item=ck_a117651a -->
- [x] Fetch weekly sources (ProductHunt, HackerNews, TechCrunch, GitHub) <!-- longclaw:item=ck_5de49e2f -->
- [x] Shortlist X posts for Viral on X <!-- longclaw:item=ck_8d10515b -->
- [x] Decide whether to include the Official Announcements section from X <!-- longclaw:item=ck_c2a798bc -->
- [x] Publish the weekly gists to main <!-- longclaw:item=ck_abd2fb3b -->
- [x] Generate Weekly Content <!-- longclaw:item=ck_31730230 -->
- [x] Update the Content <!-- longclaw:item=ck_fb36867e -->
- [x] Finalize Title & Description <!-- longclaw:item=ck_5b238dbe -->
- [x] Update Intro Content <!-- longclaw:item=ck_18c51ffa -->
- [x] Generate Thumbnail <!-- longclaw:item=ck_4682c6e4 -->
- [x] Create the Substack draft <!-- longclaw:item=ck_f83e93fc -->
- [x] Send the newsletter <!-- longclaw:item=ck_734ca45a -->
- [ ] Create the LC Tickets for AI Learning Backlog <!-- longclaw:item=ck_549706f1 -->
- [x] Commit the issue output and open a PR against main <!-- longclaw:item=ck_1fb8ee32 -->

## Activity

<!-- longclaw:event
id: evt_cbd30f3a
kind: create
occurred_at: 2026-12-13T18:30:17.436Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_93a52ea2
kind: update
occurred_at: 2026-12-13T18:36:24.616Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: todo
    to: in_progress
  - field: checklist.ck_a117651a.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Subscriber import deferred at the publisher's call: 5 pending through 2026-12-13 (CSV in ~/Downloads, not marked imported). The publisher imports once the pending list reaches about 100.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_29d7453e
kind: update
occurred_at: 2026-12-13T18:39:45.143Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_5de49e2f.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Fetched into newsletter/data/2026/12/weeks/week-50/ (--date 2026-12-13): PH 6, HN 8, TC 7, GitHub 10. stablyai/orca repeats from a recent issue; the other 9 repos are new.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_53eeeaa1
kind: comment
occurred_at: 2026-12-13T18:50:51.979Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

GitHub picks (publisher): Niko1221/Strata, magnitudedev/magnitude, VoltAgent/awesome-design-md, langbot-app/LangBot, PurpleDoubleD/locally-uncensored. Written to week-50/github/gh_data.json.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b2bc8f33
kind: update
occurred_at: 2026-12-14T03:10:06.283Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_8d10515b.checked
    from: "false"
    to: "true"
  - field: checklist.ck_c2a798bc.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

X shortlist recorded from x_review.md: 5 Viral on X insights (@gdb 🎨, @AndrewYNg 🧠, @genevieve__h 🍌, @akhileshutup 🧪, @muratcan 🗂️) and 5 Official Announcements (@OpenAI, @GoogleDeepMind, @claudeai, @ClaudeDevs, @Alibaba_Qwen). Warning noted: @claudeai and @ClaudeDevs are both Anthropic; kept per publisher's picks.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_dbfba22c
kind: update
occurred_at: 2026-12-14T03:27:00.803Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_abd2fb3b.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Gists published in PR #102 (https://github.com/sachinjain024/aibytes/pull/102): 12 new (Nvidia 10-Q, Kilo Desktop, 10 X previews), 20 reused from earlier gists (incl. OpenAI revenue). Nvidia and Kilo pages 404 until the issue PR adds content/weekly/issues/issue-22.json, as with Issue #21. Fixed publish_gists.py so new launches keep full gists (commit c7db6b0).
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_786444a4
kind: update
occurred_at: 2026-12-14T03:57:44.869Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_31730230.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Issue drafted: newsletter/issues/2026/week-51-Issue-22/ (issue HTML + Substack export). AI News 8 (story of the week: TRACE Act), Official Announcements 5, Viral on X 5, GitHub 5, Products 4, HN Deep 5. Draft title: ⚖️ The fight over open weights and OpenAI's revenue slowdown. Review artifact: https://claude.ai/artifact/74zRrY9gXnM8bKcet3Gmxo (slug 31257471-2fe8-4abb-9cab-7973236248ec).
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_51c47813
kind: update
occurred_at: 2026-12-14T08:25:42.789Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_fb36867e.checked
    from: "false"
    to: "true"
  - field: checklist.ck_5b238dbe.checked
    from: "false"
    to: "true"
  - field: checklist.ck_18c51ffa.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Review done on the artifact. Greeting now one line (template + skill updated). Title: '⚖️ Open-source models under pressure and OpenAI's revenue slowdown'. Description: 'Plus GitLab's hidden prompt injection, the Kilo Desktop app for parallel coding agents, and Knuth on what Claude found in his books.' Intro built on open-source models (TRACE Act essay, OpenFace, Nvidia's Hugging Face warning) and GitLab's hidden prompt injection. Pull quote: 'Every customer that can switch models eventually will.'
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_5aaede34
kind: update
occurred_at: 2026-12-14T09:06:26.169Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_4682c6e4.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Thumbnail: Antigravity (agy) variant, prepared to newsletter/issues/2026/week-51-Issue-22/thumbnails/issue-22-hero-agy.jpg (1456x819, 110KB); copied to ~/Downloads for upload. Original stays in .cache/thumbnails/issue-22/agy.png (main checkout), not committed.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_5d198a49
kind: update
occurred_at: 2026-12-14T10:28:45.267Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_f83e93fc.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Substack draft: https://newsletter.aibytes.io/publish/post/229251968 (saved, unpublished, no email sent). Title and subtitle set; body pasted from the export: AI News 8, Official announcements 5, Viral on X 5, GitHub 5, Products 4, HN deep 5; pull quote as a pullquote block. Left for the publisher: hero thumbnail upload (~/Downloads/issue-22-hero-agy.jpg), subscribe button, merge the issue PR so aibytes.io/weekly/issue-22 is live, then send.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_c39b436c
kind: update
occurred_at: 2026-12-14T10:35:11.774Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_734ca45a.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Sent by the publisher: https://newsletter.aibytes.io/publish/posts/detail/229251968
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_593b6ff9
kind: update
occurred_at: 2026-12-14T10:35:47.156Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: in_progress
    to: done
  - field: checklist.ck_1fb8ee32.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Issue PR opened: https://github.com/sachinjain024/aibytes/pull/103 (content, data, thumbnails, content/weekly; publish_gists .env fix and one-line greeting as separate tooling commits). Merge it to put aibytes.io/weekly/issue-22 and the Nvidia 10-Q / Kilo Desktop gist pages live. Ticket closed at the publisher's request; the AI Learning Backlog item was not done and stays unticked.
<!-- /longclaw:event -->
