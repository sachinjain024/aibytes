---
format: longclaw.ticket/v1
id: 8014d76c-ffae-4c16-bdb0-38529504fef4
key: AIB-175g
title: "Issue #23: 20 Dec 2026"
status: in_progress
priority: urgent
type: newsletter
due: 2026-12-21
created_at: 2026-12-21T07:08:14.878Z
updated_at: 2026-12-21T14:52:15.744Z
---

Weekly aiBytes_ Issue #23.

- Send date: Monday 21 Dec 2026 (ISO week 52)
- Branch: `issue-23` (worktree `../aibytes-agents-issue-23`) → PR against `main`
- Source data: `newsletter/data/2026/12/weeks/week-51/` (ProductHunt, HackerNews, TechCrunch, GitHub, X)
- Output: `newsletter/issues/2026/week-52-Issue-23/` (issue HTML, Substack export, thumbnails)

Checklist copied from Issue #22 (AIB-175n), numbered.

## Checklist

- [x] 1. Import last week's web-signup subscribers to the newsletter <!-- longclaw:item=ck_22d3bf66 -->
- [x] 2. Fetch weekly sources (ProductHunt, HackerNews, TechCrunch, GitHub) <!-- longclaw:item=ck_267e7fee -->
- [x] 3. Shortlist X posts for Viral on X <!-- longclaw:item=ck_0709c9a7 -->
- [x] 4. Decide whether to include the Official Announcements section from X <!-- longclaw:item=ck_0188c66c -->
- [x] 5. Publish the weekly gists to main <!-- longclaw:item=ck_fb19d81e -->
- [ ] 6. Newsletter design iteration: a new Substack-friendly template (hashtag section headers, clean link lists), kept beside the current one so we can switch back <!-- longclaw:item=ck_e8c72efd -->
- [x] 6.1 Drop counts/stars/likes/points from the published issue; keep them only for internal ranking and picking <!-- longclaw:item=ck_c0f867b0 -->
- [x] 6.2 Numbered design variations in an artifact, rendered as Substack will show them; publisher picks <!-- longclaw:item=ck_d4fdba61 -->
- [ ] 6.3 Build the picked design as a second template + Substack export, selectable per issue (current v3 stays as the fallback) <!-- longclaw:item=ck_414e62f9 -->
- [ ] 6.4 Update the generate-newsletter-content skill, tests and the decision record <!-- longclaw:item=ck_bdf5fa8b -->
- [ ] 7. Generate Weekly Content (in the new design) <!-- longclaw:item=ck_d5ba2ccb -->
- [ ] 8. Update the Content <!-- longclaw:item=ck_497b51a1 -->
- [x] 9. Finalize Title & Description <!-- longclaw:item=ck_e009c04d -->
- [x] 10. Update Intro Content <!-- longclaw:item=ck_3ce1d6d8 -->
- [x] 11. Generate Thumbnail <!-- longclaw:item=ck_3644cd3a -->
- [x] 12. Create the Substack draft <!-- longclaw:item=ck_ecbc610a -->
- [x] 13. Send the newsletter <!-- longclaw:item=ck_4dc5a9a7 -->
- [x] 14. Create the LC Tickets for AI Learning Backlog <!-- longclaw:item=ck_3ca958f6 -->
- [x] 15. Commit the issue output and open a PR against main <!-- longclaw:item=ck_faf3221c -->

## Attachments

<!-- longclaw:attachment
id: att_cc9bf67d
file: attachments/att_cc9bf67d-issue-23-cover
name: Issue 23 cover
media_type: image/png
size: 69871
added_at: 2026-12-21T14:18:42.816Z
added_by:
  type: agent
  id: grok
  name: grok
-->
[Issue 23 cover](./attachments/att_cc9bf67d-issue-23-cover)
<!-- /longclaw:attachment -->

## Activity

<!-- longclaw:event
id: evt_aa192b71
kind: create
occurred_at: 2026-12-21T07:08:14.878Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_d7db0f35
kind: update
occurred_at: 2026-12-21T07:08:17.807Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_22d3bf66.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Subscribers imported manually into Substack by the publisher.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_bb421f29
kind: update
occurred_at: 2026-12-21T07:08:49.829Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_267e7fee.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Fetched into newsletter/data/2026/12/weeks/week-51/ (--date 2026-12-20): PH 5, HN 10, TC 10, GitHub 10. magnitudedev/magnitude and langbot-app/LangBot ran in Issue #22 (inside the five-issue window); the other 8 are allowed (4 brand new).
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_472a2678
kind: comment
occurred_at: 2026-12-21T07:22:15.921Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

GitHub shortlist so far (publisher): mksglu/context-mode, shanraisshan/claude-code-best-practice, Leonxlnx/cinetic. Deeper 40-repo pool fetched to the scratchpad to choose 2-3 more.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_8bb0ab86
kind: update
occurred_at: 2026-12-21T07:32:12.935Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d5ba2ccb.text
    from: 6. Generate Weekly Content
    to: 7. Generate Weekly Content (in the new design)
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_fc85610f
kind: update
occurred_at: 2026-12-21T07:32:12.961Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_497b51a1.text
    from: 7. Update the Content
    to: 8. Update the Content
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2c94d18b
kind: update
occurred_at: 2026-12-21T07:32:12.986Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_e009c04d.text
    from: 8. Finalize Title & Description
    to: 9. Finalize Title & Description
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_777222f2
kind: update
occurred_at: 2026-12-21T07:32:13.006Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_3ce1d6d8.text
    from: 9. Update Intro Content
    to: 10. Update Intro Content
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_a2751404
kind: update
occurred_at: 2026-12-21T07:32:13.027Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_3644cd3a.text
    from: 10. Generate Thumbnail
    to: 11. Generate Thumbnail
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_68875983
kind: update
occurred_at: 2026-12-21T07:32:13.044Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_ecbc610a.text
    from: 11. Create the Substack draft
    to: 12. Create the Substack draft
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2cf9181d
kind: update
occurred_at: 2026-12-21T07:32:13.065Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_4dc5a9a7.text
    from: 12. Send the newsletter
    to: 13. Send the newsletter
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_78060cc0
kind: update
occurred_at: 2026-12-21T07:32:13.083Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_3ca958f6.text
    from: 13. Create the LC Tickets for AI Learning Backlog
    to: 14. Create the LC Tickets for AI Learning Backlog
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_ba1395d5
kind: update
occurred_at: 2026-12-21T07:32:13.100Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_faf3221c.text
    from: 14. Commit the issue output and open a PR against main
    to: 15. Commit the issue output and open a PR against main
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_29b9718c
kind: update
occurred_at: 2026-12-21T07:32:13.120Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_e8c72efd.added
    to: "6. Newsletter design iteration: a new Substack-friendly template (hashtag section headers, clean link lists), kept beside the current one so we can switch back"
  - field: checklist.ck_c0f867b0.added
    to: 6.1 Drop counts/stars/likes/points from the published issue; keep them only for internal ranking and picking
  - field: checklist.ck_d4fdba61.added
    to: 6.2 Numbered design variations in an artifact, rendered as Substack will show them; publisher picks
  - field: checklist.ck_414e62f9.added
    to: 6.3 Build the picked design as a second template + Substack export, selectable per issue (current v3 stays as the fallback)
  - field: checklist.ck_bdf5fa8b.added
    to: 6.4 Update the generate-newsletter-content skill, tests and the decision record
-->
### Claude Code updated this ticket

GitHub picks (publisher), written to week-51/github/gh_data.json in stars-gained order: mksglu/context-mode, shanraisshan/claude-code-best-practice, Leonxlnx/cinetic, KeygraphHQ/shannon, jamwithai/production-agentic-rag-course, monid-ai/monid (with our YouTube short https://www.youtube.com/shorts/46ZxGtDc4Rk as video_url). Added item 6: design iteration toward a cleaner, stats-free Substack layout, built on this branch as a second template.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2e54d308
kind: update
occurred_at: 2026-12-21T07:32:16.719Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_e8c72efd.moved
    from: "15"
    to: "6"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_889fa94a
kind: update
occurred_at: 2026-12-21T07:32:16.748Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_c0f867b0.moved
    from: "16"
    to: "7"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_0c5c7e08
kind: update
occurred_at: 2026-12-21T07:32:16.775Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d4fdba61.moved
    from: "17"
    to: "8"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_4046e9d4
kind: update
occurred_at: 2026-12-21T07:32:16.795Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_414e62f9.moved
    from: "18"
    to: "9"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_e63a0fc7
kind: update
occurred_at: 2026-12-21T07:32:16.818Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_bdf5fa8b.moved
    from: "19"
    to: "10"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_dc52450f
kind: comment
occurred_at: 2026-12-21T07:34:16.546Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Design options artifact (6.2): https://claude.ai/artifact/MUKxTKGQpnFCGTuP1hXh6f (slug a5c7897f-6aad-41ec-af05-f82d45d18198). Five layouts: 1 hashtag link list, 2 hashtag + one-liners, 3 topic hashtags, 4 lead story + lists, 5 compact bullets; ink or orange (linked) headers.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_a06b3cae
kind: comment
occurred_at: 2026-12-21T08:39:06.751Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Design options artifact recreated on the publisher's current Claude account: https://claude.ai/artifact/69Aze1MDAzgMkogYVbdFPk (slug 29a1cd65-b038-486f-922b-2d04ca12e39f). This replaces the earlier link.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_4e247f9a
kind: update
occurred_at: 2026-12-21T09:54:28.058Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_0709c9a7.checked
    from: "false"
    to: "true"
  - field: checklist.ck_0188c66c.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

X shortlist (publisher, from Grok's x_review.md): Viral on X 1, 3, 4, 6, 8, 11, 13, 16 (8 posts; over the usual 5 / one-per-account / two-company limits by the publisher's choice). Latest from Frontier Labs (Official Announcements): 1 OpenAI GPT-Live-1.2, 5 Sam McCandlish (Anthropic pretraining safeguards), 7 Meta Muse Glimmer 1.5, 8 ChatGPT Skydive on Windows, 9 ClaudeDevs /eval-builder. Every shortlisted post now carries a 1-2 line newsletter_title; 8 written this session, 5 already had one. Header logo for Frontier Labs this week: OpenAI (GPT-Live-1.2, the week's biggest announcement).
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_498e86d0
kind: update
occurred_at: 2026-12-21T10:07:15.569Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d4fdba61.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Design picked: option 2 (One-liners), ink headers. Template: .claude/skills/generate-newsletter-content/assets/link-list-template.html (logos in assets/logos/). Filled preview with this week's rows: newsletter/issues/2026/week-52-Issue-23/aiBytes-issue-23-link-list-preview.html (gist links are placeholders; title, description and intro are draft copy). Rules in references/substack-link-list-layout.md.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_f9685c4a
kind: comment
occurred_at: 2026-12-21T11:09:31.287Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Draft PR opened: https://github.com/sachinjain024/aibytes/pull/104 (3 tooling commits, week-51 data + design preview, ticket). Full suite: 4 failures in test_design_system.ProseLinkTests, also failing on origin/main.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_1e85ad31
kind: comment
occurred_at: 2026-12-21T12:00:53.775Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code commented

Design work moved to its own ticket, AIB-176u (template, Substack export, skill), on this branch. Item 6.x here tracks it.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_4b4ffb49
kind: update
occurred_at: 2026-12-21T13:53:30.249Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_c0f867b0.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_910a4b43
kind: update
occurred_at: 2026-12-21T14:07:56.819Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_fb19d81e.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Gists published: PR #105 (16 new, 20 updated), all live on aibytes.io/gists. monid's gist lacks the video link until the links_for change reaches main; rerun publish_gists.py then.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_9c6fd8a9
kind: update
occurred_at: 2026-12-21T14:18:42.816Z
actor:
  type: agent
  id: grok
  name: grok
changes:
  - field: attachments.att_cc9bf67d.added
    to: Issue 23 cover
-->
### grok updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_53db6a83
kind: update
occurred_at: 2026-12-21T14:18:46.197Z
actor:
  type: agent
  id: grok
  name: grok
changes:
  - field: checklist.ck_e009c04d.checked
    from: "false"
    to: "true"
  - field: checklist.ck_3644cd3a.checked
    from: "false"
    to: "true"
-->
### grok updated this ticket

Title, description and cover image are fixed.

Title: 🔓 Cyberattack on coding agents
Description: Plus Mira Murati's real-time model, Meta's local 30B, and Lovable for native apps.
Cover: [Issue 23 cover](./attachments/att_cc9bf67d-issue-23-cover) — the aiBytes_ icon, "aiBytes_ | Weekly Issue #23", and "Cyberattack on Coding agents" on one line, on the cream background with a few coloured dots. File: newsletter/issues/2026/week-52-Issue-23/thumbnails/issue-23-cover.png
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_62166cad
kind: update
occurred_at: 2026-12-21T14:30:19.739Z
actor:
  type: agent
  id: grok
  name: grok
changes:
  - field: checklist.ck_3ce1d6d8.checked
    from: "false"
    to: "true"
-->
### grok updated this ticket

Intro is fixed. The hook is the publisher's copy: a new type of cyberattack that targets coding agents, the config-file malware, and the close about needing better tools for the agentic internet. The storyline still covers Skydive and the MITNC license.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_38cd66e6
kind: update
occurred_at: 2026-12-21T14:47:39.437Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_ecbc610a.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Substack draft created (unpublished, no email): https://newsletter.aibytes.io/publish/post/230306463. Body from link_list_export.py: 7 sections, 38 rows, 38 Summary links to live gists with UTM tags, no images.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_a606cc16
kind: update
occurred_at: 2026-12-21T14:49:15.104Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_4dc5a9a7.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Sent: https://aibytesnewsletter.substack.com/p/cyberattack-on-coding-agents
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_56e7b7f0
kind: update
occurred_at: 2026-12-21T14:51:04.813Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_3ca958f6.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Skipped this week, per the publisher.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_712994ab
kind: update
occurred_at: 2026-12-21T14:52:15.744Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_faf3221c.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Issue output committed to PR #104 and squash-merged.
<!-- /longclaw:event -->
