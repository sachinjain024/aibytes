---
format: longclaw.ticket/v1
id: 9be10225-3643-4270-b316-3728e0a32f81
key: AIB-160x
title: Mobile app for aiBytes_
status: backlog
priority: p3
labels:
  - app
type: feature
created_at: 2026-11-30T12:00:55.574Z
updated_at: 2026-11-30T12:00:55.574Z
---

Build an aiBytes_ mobile app: the daily edition, weekly issues and gists on a phone, as an app rather than a browser tab. Logged 2026-11-30; scope and platform not decided yet.

## Why

Readers on phones reach aiBytes_ from the email and the web app, and the Chrome extension covers desktop only. AIB-76n rules out Safari, Firefox, Android and iOS for it. An app gives phone readers a home-screen entry point and reading that stays in one place (see AIB-159n on the tab pile-up). It could later add a daily push notification when the 13:30 IST edition lands.

## What it would reuse

- The published JSON contract in `content/` (`editions/`, `index.json`, `gists/`), served from aibytes.io. An app is another read-only consumer, so the add-only rules in `.claude/rules/feed-schema.md` apply.
- `packages/app-core`: ranking, feed visibility, dates, saves, the Saved list, the account store and merge. These are pure modules, no React.
- Ledger (`packages/design-system`) tokens, and the components wherever the platform allows.
- Accounts and saves in the `aibytes` Firestore database, same as the site and extension.

## Decisions to make first (product decision record)

1. **Platform approach**: an installable PWA (manifest, service worker, offline last edition), a wrapped web app (Capacitor or similar), or React Native/Expo sharing `app-core`.
2. **iOS, Android, or both** for v1, and whether to publish to the App Store and Play Store (developer accounts, review, privacy labels).
3. **v1 scope**: today's edition, archive, weekly issues, gists, saves and sign-in. Push notifications in v1 or later?
4. How it relates to the mobile-web work in AIB-159n and AIB-78z: does a PWA make those the same project?

## Done when

- The decision record is written (`docs/decisions/product/<KEY>-…md`), with a spec and plan approved.
- v1 is installed on a real iOS and/or Android phone, reading the live `content/` feed, with saves syncing with the site.

## Checklist

- [ ] Decide platform, stores and v1 scope (product decision record) <!-- longclaw:item=ck_a790e345 -->
- [ ] Write the spec <!-- longclaw:item=ck_2a4c62ef -->
- [ ] Write the plan and task list <!-- longclaw:item=ck_6b8609d2 -->
- [ ] Build v1 <!-- longclaw:item=ck_5f344d37 -->
- [ ] Test on real phones and ship <!-- longclaw:item=ck_bbb09f82 -->

## Activity

<!-- longclaw:event
id: evt_be445fc4
kind: create
occurred_at: 2026-11-30T12:00:55.574Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->
