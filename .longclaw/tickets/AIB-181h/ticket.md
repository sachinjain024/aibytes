---
format: longclaw.ticket/v1
id: 58d61551-94d2-4039-9bd6-7043db0f7288
key: AIB-181h
title: Cut Chrome extension release 26.12.29 (AIB-173i)
status: done
priority: p2
labels:
  - app
type: chore
created_at: 2026-12-29T07:37:43.807Z
updated_at: 2026-12-29T08:14:46.866Z
---

Cut and submit the next Chrome Web Store release of @aibytes/extension, replacing 26.11.27 with the AIB-173i changes already on main: raised brand icons (T3.3) and the gist-first popup (module 6). No new permissions or host permissions are added; CHROMEWEBSTORE.md already documents local-only read history (30 days) and the popup cursor under the existing storage permission.

## Checklist

- [x] Confirm Chrome Web Store listing status of 26.11.27 and sign off on privacy copy in apps/extension/CHROMEWEBSTORE.md and /privacy <!-- longclaw:item=ck_bb1ad0d9 -->
- [x] Bump version in apps/extension/package.json from 26.11.27 to submission date (YY.M.D, e.g. 26.12.29) <!-- longclaw:item=ck_d0289561 -->
- [x] Run extension tests and build the store package (npm run package:extension) and verify zip contents with unzip -l <!-- longclaw:item=ck_c21df417 -->
- [x] Update the version history table in apps/extension/CHROMEWEBSTORE.md with release date and status <!-- longclaw:item=ck_f3a6d4b4 -->
- [x] Upload zip and updated description/privacy justification to Chrome Web Store developer dashboard (listing faamldnehjdjdobapchedpmldfjjfife) <!-- longclaw:item=ck_19cb85b9 -->

## Activity

<!-- longclaw:event
id: evt_e0e38385
kind: create
occurred_at: 2026-12-29T07:37:43.807Z
actor:
  type: agent
  id: antigravity
  name: Antigravity
-->
### Antigravity created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_d8d7fc2b
kind: update
occurred_at: 2026-12-29T07:54:50.540Z
actor:
  type: agent
  id: antigravity
  name: Antigravity
changes:
  - field: status
    from: todo
    to: in_review
  - field: checklist.ck_bb1ad0d9.checked
    from: "false"
    to: "true"
  - field: checklist.ck_d0289561.checked
    from: "false"
    to: "true"
  - field: checklist.ck_c21df417.checked
    from: "false"
    to: "true"
  - field: checklist.ck_f3a6d4b4.checked
    from: "false"
    to: "true"
-->
### Antigravity updated this ticket

Publisher confirmed 26.11.27 is live on Chrome Web Store and signed off on the privacy wording. Bumped version to 26.12.29, updated CHROMEWEBSTORE.md, all extension tests passed, and packaged apps/extension/builds/aibytes-extension-26.12.29.zip (verified with unzip -l). Ready for dashboard upload.
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_12509d92
kind: update
occurred_at: 2026-12-29T08:14:46.866Z
actor:
  type: agent
  id: antigravity
  name: Antigravity
changes:
  - field: status
    from: in_review
    to: done
  - field: checklist.ck_19cb85b9.checked
    from: "false"
    to: "true"
-->
### Antigravity updated this ticket

Submitted aibytes-extension-26.12.29.zip to Chrome Web Store listing faamldnehjdjdobapchedpmldfjjfife for review on 29 Dec 2026.
<!-- /longclaw:event -->
