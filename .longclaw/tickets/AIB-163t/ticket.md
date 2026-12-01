---
format: longclaw.ticket/v1
id: 65915874-676c-4362-9f55-9a447ab208cd
key: AIB-163t
title: Kick off a LinkedIn newsletter and automate its weekly draft
status: todo
priority: p2
labels:
  - marketing
type: feature
created_at: 2026-12-01T00:15:24.660Z
updated_at: 2026-12-01T00:15:24.660Z
---

Start an aiBytes_ newsletter on LinkedIn, and automate putting each Monday issue on it as an unpublished draft, the way `create-substack-draft` does for Substack. Logged 2026-12-01.

## Why

When a LinkedIn newsletter publishes its first edition, LinkedIn invites every connection and follower to subscribe, once. Later editions reach subscribers by notification and email. That's a large, one-time push for the weekly issue, at no cost beyond posting each week.

## Part 1: kick off the newsletter (publisher, once)

- **Where it lives**: the publisher's personal profile, or an aiBytes_ Company Page. A profile gets the bigger invite (all connections and followers); a Page keeps the brand separate. Decide first.
- **Eligibility**: "Write article → Manage → Create a newsletter" must be offered (profile shared publicly, some following and recent posts). Check before building anything.
- **Setup**: name "aiBytes_", cadence Weekly, a description consistent with Substack's, and the standard raised icon as the logo (AIB-162b).
- **The first edition matters most**, because it's the one that triggers the invite. Launch with a strong issue, not a test post.

## Part 2: what each edition carries (taste decision)

Propose variations as an artifact first, then record the choice in `docs/decisions/product/`:

1. The full issue, mirrored from Substack.
2. A short digest (intro plus the week's top picks) linking to the full issue on Substack and to gists on aibytes.io.
3. One deep-dive item plus links to the rest.

Things to weigh: duplicate content on two platforms, where subscribers end up (Substack's list is the one we own), UTM tags (`utm_source=linkedin`) on every link, and what LinkedIn's article editor keeps of the formatting (headings, links, images, no custom HTML).

## Part 3: automate the draft

There is no public LinkedIn API for writing newsletter articles. The Posts/Community Management API covers posts, not newsletter editions, and needs partner approval. So follow the `create-substack-draft` pattern:

- A new skill, `.claude/skills/create-linkedin-draft/`, that drives the publisher's own Chrome (Claude in Chrome) with their LinkedIn sign-in. It opens the newsletter's editor, sets the title, cover image (the issue's chosen thumbnail) and body, and checks the section counts against the issue.
- **It never publishes**: it stops at the draft and the publisher presses Publish. LinkedIn may restrict accounts that run third-party automation, so the skill only does what the publisher would do by hand, at human pace, in their own session. No bots or scheduling services.
- A script (like `stage_draft.py`) builds the LinkedIn-ready body from `aiBytes-issue-N.html` in the chosen format, covered by `tests/test_create_linkedin_draft.py` per the repo's skill rules.
- Add the step to the weekly issue flow after the Substack draft, and to the weekly issue ticket template.

## Done when

- The LinkedIn newsletter exists, and its first edition is published (by the publisher) with an agreed issue.
- The edition format is decided and recorded.
- `/create-linkedin-draft` produces a correct unpublished draft for an issue, verified on one real issue, with its tests passing.

## Checklist

- [ ] 1. Decide profile vs Company Page, and check newsletter eligibility <!-- longclaw:item=ck_95ab34be -->
- [ ] 2. Propose edition-format variations as an artifact; record the decision <!-- longclaw:item=ck_5847364c -->
- [ ] 3. Publisher: create the newsletter (name, weekly, description, logo) <!-- longclaw:item=ck_89dd0ffd -->
- [ ] 4. Build the create-linkedin-draft skill and staging script, with tests <!-- longclaw:item=ck_11d306b1 -->
- [ ] 5. Verify on a real issue: draft complete, nothing published <!-- longclaw:item=ck_d32c0812 -->
- [ ] 6. Publisher: publish the first edition (triggers the subscribe invites) <!-- longclaw:item=ck_91097fab -->
- [ ] 7. Add the step to the weekly issue flow and ticket template <!-- longclaw:item=ck_71fc1625 -->

## Activity

<!-- longclaw:event
id: evt_7d0b1bec
kind: create
occurred_at: 2026-12-01T00:15:24.660Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->
