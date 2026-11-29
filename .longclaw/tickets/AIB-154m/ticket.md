---
format: longclaw.ticket/v1
id: 46d3ddbb-7ad8-4e2b-944d-44f9b042ea76
key: AIB-154m
title: "Issue #20: 29 Nov 2026"
status: done
priority: urgent
type: newsletter
due: 2026-11-29
created_at: 2026-11-27T11:17:21.774Z
updated_at: 2026-11-29T03:34:42.867Z
---

Weekly aiBytes_ Issue #20.

- Send date: Monday 30 Nov 2026 (ISO week 49)
- Branch named for this ticket → PR against `main`
- Source data: `newsletter/data/2026/11/weeks/week-48/` (ProductHunt, HackerNews, TechCrunch, GitHub, X)
- Output: `newsletter/issues/2026/week-49-Issue-20/` (issue HTML, Substack export, thumbnails)
- This issue introduces the aiBytes_ Chrome extension (AIB-76n) to readers.
- First step: import last week's web-signup subscribers into the Substack list (`packages/subscribers/subscribers.py export` → Substack import → `mark-imported`).

Checklist copied from Issue #19 (AIB-150f), plus the extension intro and the subscriber import.

## Checklist

- [x] Import last week's web-signup subscribers to the newsletter <!-- longclaw:item=ck_dd16d3d1 -->
- [x] Fetch weekly sources (ProductHunt, HackerNews, TechCrunch, GitHub) <!-- longclaw:item=ck_a011f2c1 -->
- [x] Shortlist X posts for Viral on X <!-- longclaw:item=ck_7562b0c5 -->
- [x] Decide whether to include the Official Announcements section from X <!-- longclaw:item=ck_c60caae6 -->
- [x] Publish the weekly gists to main <!-- longclaw:item=ck_c75a9303 -->
- [x] Generate Weekly Content <!-- longclaw:item=ck_ca22a30e -->
- [x] Introduce the aiBytes_ Chrome extension to readers <!-- longclaw:item=ck_c713b7b3 -->
- [x] Update the Content <!-- longclaw:item=ck_2e7b3558 -->
- [x] Finalize Title & Description <!-- longclaw:item=ck_8849da2e -->
- [x] Update Intro Content <!-- longclaw:item=ck_7bcaa60d -->
- [x] Generate Thumbnail <!-- longclaw:item=ck_e6101235 -->
- [x] Create the Substack draft <!-- longclaw:item=ck_cde571f8 -->
- [x] Send the newsletter <!-- longclaw:item=ck_f2e095f3 -->
- [x] Create the LC Tickets for AI Learning Backlog <!-- longclaw:item=ck_b86c3dc2 -->
- [x] Commit the issue output and open a PR against main <!-- longclaw:item=ck_eee8103b -->

## Activity

<!-- longclaw:event
id: evt_d50dbf66
kind: create
occurred_at: 2026-11-27T11:17:21.774Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_235484ef
kind: update
occurred_at: 2026-11-27T11:21:58.058Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_dd16d3d1.moved
    from: "12"
    to: "1"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_a367dea0
kind: update
occurred_at: 2026-11-27T11:22:04.934Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_dd16d3d1.checked
    from: "false"
    to: "true"
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_231ef65b
kind: comment
occurred_at: 2026-11-27T11:22:50.322Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Web-signup subscribers imported manually by the publisher (manual export + Substack import for now).
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_a6c91945
kind: update
occurred_at: 2026-11-27T11:23:38.022Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_a011f2c1.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_fde77bc0
kind: update
occurred_at: 2026-11-27T13:45:38.469Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_7562b0c5.checked
    from: "false"
    to: "true"
  - field: checklist.ck_c60caae6.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

X picks from x_review.md (fetched with Grok CLI /proj-fetch-from-x). Viral on X: @shneural, @superalesha, @hwchase17, @antoniosarosi, @Google. Official Announcements: in, 4 posts (@ClaudeDevs ×2, @_mohansolo, @finkd).
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_aaa28206
kind: update
occurred_at: 2026-11-28T02:17:29.758Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_c75a9303.checked
    from: "false"
    to: "true"
  - field: checklist.ck_ca22a30e.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Gists published to main: PR #78 (11 new, 22 updated), #79 (Frostbite swapped for the subagent game; it ran in #19), #80 (Signal title). Review artifact: https://claude.ai/artifact/BeJWVHXAhdGiuVaCw4DCGz. Extension intro options: https://claude.ai/artifact/QTMp8secRgUPNozFxxfU9A. gh-obsidianmd-obsidian-skills and ph-saparo appear only in this issue, so their pages go live when content/weekly/issue-20 merges.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2785e56c
kind: update
occurred_at: 2026-11-28T11:54:22.834Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_c713b7b3.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Extension intro: option 2, the launch paragraph before the hook (decision record newsletter/artifacts/2026-Nov-28-Extension-launch-intro-taste.html). New extension version is live on the Chrome Web Store.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2959da8b
kind: update
occurred_at: 2026-11-28T12:07:36.901Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_8849da2e.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Title: 🕵️ Agents work for their makers not you and Character.ai sells your chats. Description: Plus Claude artifacts as desktop apps, the Claude Ship launch and Obsidian's official agent skills. Issue committed to PR #77.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_b7f723fc
kind: update
occurred_at: 2026-11-29T03:06:36.212Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_7bcaa60d.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Intro: option A, Claude apps (off the rack vs. tailor), publisher's edit. Focus price corrected to $6.99/month (App Store), video length to 6 minutes. Decision record newsletter/artifacts/2026-Nov-29-Intro-Claude-apps-taste.html.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_abaa634a
kind: update
occurred_at: 2026-11-29T03:28:27.619Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_2e7b3558.checked
    from: "false"
    to: "true"
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_efe64738
kind: update
occurred_at: 2026-11-29T03:28:29.085Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_e6101235.checked
    from: "false"
    to: "true"
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_d215c544
kind: update
occurred_at: 2026-11-29T03:28:31.143Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_cde571f8.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Substack draft: https://newsletter.aibytes.io/publish/post/226986375 (saved, not published, no email). Hero: thumbnails/issue-20-hero-agy.jpg (Antigravity), copied to ~/Downloads.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_7538445a
kind: update
occurred_at: 2026-11-29T03:28:39.620Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_b86c3dc2.checked
    from: "false"
    to: "true"
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_a8fcdea6
kind: update
occurred_at: 2026-11-29T03:34:32.883Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_f2e095f3.checked
    from: "false"
    to: "true"
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2598dcfb
kind: update
occurred_at: 2026-11-29T03:34:34.840Z
actor:
  type: human
  id: local
changes:
  - field: checklist.ck_eee8103b.checked
    from: "false"
    to: "true"
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_4aff8296
kind: comment
occurred_at: 2026-11-29T03:34:38.206Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Sent: https://newsletter.aibytes.io/p/claude-artifacts-as-desktop-apps
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_c67f4b82
kind: update
occurred_at: 2026-11-29T03:34:42.867Z
actor:
  type: human
  id: local
changes:
  - field: status
    from: in_progress
    to: done
-->
### You updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_002f07b8
kind: comment
occurred_at: 2026-11-29T03:37:23.826Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

PR #77 squash-merged (16776c3); weekly page and gists live.
<!-- /longclaw:event -->
