---
format: longclaw.ticket/v1
id: e9d3a417-1af4-48c1-8b8c-bb28d619e7ac
key: AIB-162b
title: Use the Chrome store icon everywhere
status: canceled
priority: p3
labels:
  - app
type: chore
created_at: 2026-11-30T12:03:51.484Z
updated_at: 2026-12-09T12:32:09.341Z
---

Use the Chrome Web Store icon as the aiBytes_ icon everywhere. Logged 2026-11-30.

## The icon

`apps/extension/store/assets/store-icon/v1/store-icon.png`, drawn by `store-icon.html` next to it and rendered by `promo.mjs icon`: the **raised** icon. A blue `#285ed1` bolt tile with a white outline and an orange `#ff7a00` offset shadow down-right. Its bolt is the path from `apps/web/public/favicon.svg`. The publisher called it "our standard icon" on 2026-11-27.

## Where the old, flat icon still is (checked 2026-11-30)

- **Site favicons**: `apps/web/public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png` (white bolt on a flat cobalt tile, from AIB-145y 14.1). This is also the icon Google shows next to aibytes.io in search results (see AIB-157n).
- **Extension toolbar and chrome://extensions icons**: `packages/design-system/assets/extension/icon-16/32/48/128.png`, emitted to `icons/` by the build (`apps/extension/manifest.config.js:17`).
- **Ledger components** that draw the bolt inline: `components/extension/ExtensionIcon.jsx` (the popup) and `components/navigation/AppHeader.jsx` (`.logo-mark` in the site header), plus `AppHeader.default.json`.
- **Outside the repo, by hand**: the Substack publication icon, and any social profile images (X, LinkedIn).

## Things to decide

- **Small sizes**: at 16 and 32px, the white outline and orange shadow may turn to mush. Decide whether favicon-16/32 and the toolbar icon keep a simplified version (e.g. tile + shadow, no outline). Propose variations as an artifact first.
- **The header logo**: does the inline `.logo-mark` next to the "aiBytes_" wordmark become the raised tile, or stay a bare bolt?
- **Extension release**: new toolbar icons ship only in a new extension version through store review. Don't change the extension's frozen permissions (`.claude/rules/extension.md`).

## Done when

- Favicons, apple-touch icon, extension icons and Ledger's icon components all use the raised icon (or its agreed small-size version), with build tests updated.
- Checked in a browser tab, on a phone home screen, and in the Chrome toolbar in light and dark.
- Substack's publication icon is updated by the publisher.

## Checklist

- [ ] Propose small-size (16/32px) and header-logo variations as an artifact <!-- longclaw:item=ck_42bf6c07 -->
- [ ] Replace the site favicons and apple-touch icon <!-- longclaw:item=ck_08dda39a -->
- [ ] Replace the extension icons in Ledger and ship in the next extension version <!-- longclaw:item=ck_4f1f4c34 -->
- [ ] Update ExtensionIcon and AppHeader's logo mark in Ledger, with tests <!-- longclaw:item=ck_0c38498f -->
- [ ] Publisher: update the Substack publication icon <!-- longclaw:item=ck_e3f5941c -->
- [ ] Check in browser tab, phone home screen and Chrome toolbar, light and dark <!-- longclaw:item=ck_ed4dc5e3 -->

## Activity

<!-- longclaw:event
id: evt_b7c831af
kind: create
occurred_at: 2026-11-30T12:03:51.484Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->

<!-- longclaw:event
id: evt_4d736590
kind: update
occurred_at: 2026-12-09T12:32:09.341Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
changes:
  - field: status
    from: todo
    to: canceled
-->
### Claude Code updated this ticket

Superseded by AIB-173i module 3 brand-icon (decided 9 Dec 2026); this ticket's findings and checklist are carried in docs/specs/AIB-173i-brand-icon.md and AIB-173i's 3.x checklist items.
<!-- /longclaw:event -->
