---
format: longclaw.ticket/v1
id: 21545e4c-608c-48e4-862d-f57a74dbbf96
key: AIB-166x
title: "Make GitHub discoverable: free and open-source branding everywhere"
status: todo
priority: p3
labels:
  - marketing
type: feature
created_at: 2026-12-01T00:21:21.283Z
updated_at: 2026-12-01T00:21:21.283Z
---

Make it obvious that the aiBytes_ platform is **free and open source**, with a visible GitHub link, on every surface: the Chrome extension and its store screenshots, the mobile app's screenshots, the newsletter, and the web app. Logged 2026-12-01.

## Today (checked 2026-12-01)

- **Web**: a GitHub icon in the site header (`AppHeader`, `githubUrl={GITHUB_URL}`) and a "GitHub" footer link (`apps/web/src/footer.js:18`). There's no "free and open source" wording anywhere.
- **Extension**: no GitHub link or open-source mention in the popup.
- **Chrome store screenshots and listing** (`apps/extension/store/`, `/proj-generate-chrome-store-screenshots`): no open-source message.
- **Newsletter**: no mention in the issue template or footer.
- **Mobile app**: doesn't exist yet (AIB-160x); its store screenshots should carry the message from day one.

## What to add

- **One message, written once**: e.g. "Free and open source · github.com/sachinjain024/aibytes", with a short variant for tight spots ("Open source on GitHub"). Agree the wording first.
- **Web**: a visible badge or line in the sidebar or footer and on the landing page (AIB-164r), not only the bare icon.
- **Extension popup**: a small footer link to GitHub. It opens a tab, so no new permissions (`.claude/rules/extension.md`).
- **Store screenshots and listing**: add the line to the frame or one screenshot, and to the store description. A new screenshot version only (never overwrite earlier `vN`).
- **Newsletter**: a footer line in the issue template (generate-newsletter-content), carried into the Substack export. Follow Substack's link-colour rules.
- **Mobile app screenshots**: include it when they're made (note on AIB-160x).
- Optional: a "Star on GitHub" call to action, and a README badge back to aibytes.io.

Propose placement and wording variations as an artifact first (taste decision).

## Done when

- The open-source line with a GitHub link appears on the web app, the extension popup, the store listing and screenshots, and the newsletter template.
- The next weekly issue and the next store screenshot version carry it.
- AIB-160x notes it for the mobile app's screenshots.

## Checklist

- [ ] 1. Agree the wording and placement (variations artifact) <!-- longclaw:item=ck_07f42507 -->
- [ ] 2. Web: sidebar/footer line and landing page <!-- longclaw:item=ck_ca2ec799 -->
- [ ] 3. Extension popup: GitHub footer link <!-- longclaw:item=ck_52bce6cd -->
- [ ] 4. Chrome store: new screenshot version and listing text <!-- longclaw:item=ck_2b2b71e0 -->
- [ ] 5. Newsletter: footer line in the issue template and Substack export <!-- longclaw:item=ck_705c520d -->
- [ ] 6. Note it on AIB-160x for the mobile app screenshots <!-- longclaw:item=ck_e6e3a604 -->

## Activity

<!-- longclaw:event
id: evt_485f7ab4
kind: create
occurred_at: 2026-12-01T00:21:21.283Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->
