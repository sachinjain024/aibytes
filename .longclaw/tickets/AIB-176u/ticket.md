---
format: longclaw.ticket/v1
id: 0100b674-ef51-4101-8f94-3cc14f828ece
key: AIB-176u
title: "Newsletter link-list design: template, Substack export and skill"
status: in_progress
priority: p1
type: feature
created_at: 2026-12-21T12:00:49.153Z
updated_at: 2026-12-21T14:47:39.459Z
---

A second newsletter design for Substack, built beside the v3 ranked-lists layout (which stays as the fallback). Started on Issue #23 (AIB-175g), branch `issue-23`, PR #104.

- Template: `.claude/skills/generate-newsletter-content/assets/link-list-template.html` (logos in `assets/logos/`)
- Rules: `.claude/skills/generate-newsletter-content/references/substack-link-list-layout.md`
- Options page: https://claude.ai/artifact/69Aze1MDAzgMkogYVbdFPk
- Preview: `newsletter/issues/2026/week-52-Issue-23/aiBytes-issue-23-link-list-preview.html`

## Checklist

- [x] 1. No stats in the email (stars, votes, points, likes); keep them for ranking only <!-- longclaw:item=ck_12096d71 -->
- [x] 2. Design options page; publisher picked option 2 (One-liners) with ink headers <!-- longclaw:item=ck_d4aa29c2 -->
- [x] 3. Background matches the publication theme (#fff7ed) <!-- longclaw:item=ck_0ccaa6c5 -->
- [x] 4. Section headers with source logos and a rule under each <!-- longclaw:item=ck_2639b655 -->
- [x] 5. Frontier Labs header takes the logo of the lab with the week's biggest announcement <!-- longclaw:item=ck_2336c6b0 -->
- [x] 6. Every row is a bullet <!-- longclaw:item=ck_62ad5e8f -->
- [x] 7. Links orange with no underline (underline on hover only) <!-- longclaw:item=ck_63d16bb8 -->
- [x] 8. Every shortlisted X post carries a 1-2 line newsletter_title (skills, contract, render warning, test) <!-- longclaw:item=ck_f170f397 -->
- [x] 9. monid's YouTube Short: (YouTube Short) link on the row and a source link on its gist (video_url, test) <!-- longclaw:item=ck_e3ce4bfb -->
- [x] 10. Template HTML, logos and the layout reference in the skill <!-- longclaw:item=ck_afb95225 -->
- [x] 11. My picks this week: a section highlighting the publisher's best 3 items <!-- longclaw:item=ck_6db41424 -->
- [x] 12. Row links as Summary · Source (e.g. Summary · TechCrunch) wherever applicable; titles plain <!-- longclaw:item=ck_dee2975b -->
- [x] 13. Muted or smaller links on Substack: check what's possible <!-- longclaw:item=ck_7d450ba8 -->
- [x] 14. Drop the greeting and welcome line; open straight on the hook <!-- longclaw:item=ck_7cbbd9da -->
- [x] 15. Frontier Labs rows: company emoji instead of the handle, no handle link, the post's summary first, Summary · X Post at the end <!-- longclaw:item=ck_abc5ee84 -->
- [x] 16. Worth Reading on X rows: summary, then the author as (@handle), then Summary · X Post <!-- longclaw:item=ck_d4dc79a6 -->
- [x] 17. AI News header uses a news emoji instead of the TechCrunch logo <!-- longclaw:item=ck_901b6f72 -->
- [x] 18. Headings: AI News, Frontier Labs, Worth Reading on X, GitHub Projects, New AI Products, Hacker News <!-- longclaw:item=ck_633ed2b3 -->
- [x] 19. Hacker News rows: a short reason to care, then Summary · HN Thread <!-- longclaw:item=ck_39ebdf93 -->
- [x] 20. Update the skill everywhere relevant (SKILL.md, layout reference) and the design template + preview <!-- longclaw:item=ck_1cae4c71 -->
- [x] 21. Substack export for the link-list layout (paste test for logos in headings first) <!-- longclaw:item=ck_d1f78acb -->
- [x] 22. Tests for the link-list export <!-- longclaw:item=ck_cd2dbab7 -->
- [ ] 23. Decision record in newsletter/artifacts/ <!-- longclaw:item=ck_33cbb281 -->

## Activity

<!-- longclaw:event
id: evt_83377438
kind: create
occurred_at: 2026-12-21T12:00:49.153Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_ac597c1f
kind: update
occurred_at: 2026-12-21T12:00:53.753Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_12096d71.checked
    from: "false"
    to: "true"
  - field: checklist.ck_d4aa29c2.checked
    from: "false"
    to: "true"
  - field: checklist.ck_0ccaa6c5.checked
    from: "false"
    to: "true"
  - field: checklist.ck_2639b655.checked
    from: "false"
    to: "true"
  - field: checklist.ck_2336c6b0.checked
    from: "false"
    to: "true"
  - field: checklist.ck_62ad5e8f.checked
    from: "false"
    to: "true"
  - field: checklist.ck_63d16bb8.checked
    from: "false"
    to: "true"
  - field: checklist.ck_f170f397.checked
    from: "false"
    to: "true"
  - field: checklist.ck_e3ce4bfb.checked
    from: "false"
    to: "true"
  - field: checklist.ck_afb95225.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Items 1-10 were done on AIB-175g before this ticket existed (commits d1de7e9, 11e63f1, ec89dfd on issue-23). Items 11-20 are the publisher's second round of design feedback.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_e0e0fdc8
kind: update
occurred_at: 2026-12-21T13:17:00.430Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_6db41424.checked
    from: "false"
    to: "true"
  - field: checklist.ck_dee2975b.checked
    from: "false"
    to: "true"
  - field: checklist.ck_7d450ba8.checked
    from: "false"
    to: "true"
  - field: checklist.ck_7cbbd9da.checked
    from: "false"
    to: "true"
  - field: checklist.ck_abc5ee84.checked
    from: "false"
    to: "true"
  - field: checklist.ck_d4dc79a6.checked
    from: "false"
    to: "true"
  - field: checklist.ck_901b6f72.checked
    from: "false"
    to: "true"
  - field: checklist.ck_633ed2b3.checked
    from: "false"
    to: "true"
  - field: checklist.ck_39ebdf93.checked
    from: "false"
    to: "true"
  - field: checklist.ck_1cae4c71.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Second round applied to the template, the preview and the skill (SKILL.md + references/substack-link-list-layout.md). 13: Substack can't mute, lighten or shrink links (no style, class or <small> survives a paste); the layout keeps the orange small instead, with two short link words per row and bold, unlinked titles. Summary · Source pairs use non-breaking spaces so they don't split across lines. The 3 picks in the preview are Claude's suggestions, for the publisher to replace. Company emoji table for Frontier Labs is in the layout reference.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_3c92227f
kind: update
occurred_at: 2026-12-21T14:34:05.296Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_cd2dbab7.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_2823f93c
kind: update
occurred_at: 2026-12-21T14:47:39.459Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: checklist.ck_d1f78acb.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket
<!-- /longclaw:event -->
