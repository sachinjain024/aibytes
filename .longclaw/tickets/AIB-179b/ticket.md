---
format: longclaw.ticket/v1
id: 4ed8b8bb-571d-448e-9553-b981ec1d3c4f
key: AIB-179b
title: Install box shows with the extension installed, and can be dismissed
status: done
priority: p2
labels:
  - app
type: bug
created_at: 2026-12-28T10:48:38.355Z
updated_at: 2026-12-28T10:48:52.095Z
---

The Chrome extension's install box in the rail of aibytes.io was reported showing to a reader who has the extension installed. Reported 2026-12-28. It should show only when the extension is not installed, and it should not be dismissable.

## Cause

Likely, not reproduced: `useExtensionPromo` in `apps/web/src/App.jsx` asked the extension for its status and read no reply within 1.5 seconds as "not installed". The extension's worker waits for Firebase Auth to restore before it answers, so a slow wake from idle could show the box. Measured on aibytes.io with 26.11.27 installed: 1-6 ms warm, about 450-475 ms after the worker went idle.

A second cause the site cannot fix: an install older than the build that added `externally_connectable` gives the page nothing to message, so Chrome reports it exactly like "not installed".

## Done when

- The box shows only when Chrome says the extension is absent (no `chrome.runtime.sendMessage`, or an immediate error). A slow or missing reply keeps it hidden.
- "Not now", its 30-day `localStorage` rule, the `site.notnow` copy and the `extension-promo-dismiss` event are gone from the site and from Ledger's `ExtensionPromo`.
- The AIB-76n specs say so.

PR: https://github.com/sachinjain024/aibytes/pull/111. No extension release is needed; the change is to the site only.

## Checklist

- [x] Show the box only when Chrome says the extension is absent <!-- longclaw:item=ck_76f0f2fa -->
- [x] Remove Not now from the site and from Ledger's ExtensionPromo <!-- longclaw:item=ck_ef6e4c14 -->
- [x] Update the AIB-76n specs <!-- longclaw:item=ck_5ceaea1c -->

## Activity

<!-- longclaw:event
id: evt_991f1b31
kind: create
occurred_at: 2026-12-28T10:48:38.355Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_148dac64
kind: update
occurred_at: 2026-12-28T10:48:52.095Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: in_progress
    to: done
  - field: checklist.ck_76f0f2fa.checked
    from: "false"
    to: "true"
  - field: checklist.ck_ef6e4c14.checked
    from: "false"
    to: "true"
  - field: checklist.ck_5ceaea1c.checked
    from: "false"
    to: "true"
-->
### Claude Code updated this ticket

Fixed in PR #111 (https://github.com/sachinjain024/aibytes/pull/111), squash-merged to main. The cause was not reproduced; if the box still shows, check the extension version in that browser profile.
<!-- /longclaw:event -->
