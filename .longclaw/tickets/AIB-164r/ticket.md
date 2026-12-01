---
format: longclaw.ticket/v1
id: 781067e2-eea1-4b94-ab74-35344be63f54
key: AIB-164r
title: "Landing page for aibytes.io: newsletter, extension, mobile app and Read Now"
status: todo
priority: p2
labels:
  - app
  - marketing
type: feature
created_at: 2026-12-01T00:21:20.807Z
updated_at: 2026-12-01T00:21:20.807Z
---

Give aibytes.io a simple landing page that shows a first-time visitor every way to read aiBytes_: the weekly newsletter, the Chrome extension, the mobile app (coming soon), and a **Read Now** link into the web app. Inspiration: the inshorts.com landing page. Logged 2026-12-01.

## Today (checked 2026-12-01)

`/` opens straight into the latest daily edition (`apps/web/src/route.js:30`, `kind: "latest"`). A first-time visitor sees a feed of cards with no explanation of what aiBytes_ is, and the newsletter and extension are found only in the sidebar and footer.

## The page

Inspired by inshorts.com, which has a short promise, one primary action, and app store badges with a phone mockup:

- **Hero**: the brand (raised icon, AIB-162b) and a one-line promise, e.g. "The latest in AI for developers, in one daily edition", plus a **Read Now** button into today's edition.
- **Three ways to get it**, as cards or badges:
  - **Newsletter**: every Monday, Subscribe (Substack).
  - **Chrome extension**: Add to Chrome (store link), with a popup screenshot.
  - **Mobile app**: "Coming soon" (AIB-160x). Optionally "Notify me" via the existing app subscriber flow.
- A strip of what's inside: products, trending dev projects, AI news, HN threads.
- Free and open source, with a GitHub link (AIB-166x).
- Built with Ledger, light and dark, phone-first.

## Decisions to make

- **Route**: does `/` become the landing page, with reading moving to `/today` (or the latest `/<date>`)? Or does only a first visit see the landing page, with returning readers going straight to the feed? Old `/` links and the extension's "open site" links must still reach the feed.
- **Read Now** goes to today's edition, or the reading mode on mobile (AIB-165y).
- Propose layout variations as an artifact before building (taste decision), and record the choice in `docs/decisions/product/`.

## Related

- AIB-157n: a real landing page with its own description, canonical and JSON-LD also fixes the Google snippet.
- AIB-160x (mobile app), AIB-162b (icon), AIB-163t (LinkedIn newsletter, could be a fourth "way to read").

## Done when

- A first-time visitor to aibytes.io sees the landing page, and Read Now reaches today's edition in one tap.
- Newsletter, extension and mobile ("coming soon") are each one tap from the page.
- Existing links to `/`, editions, gists and weekly issues keep working, and the build tests cover the routes.
- Checked at 375px and desktop, light and dark, plus Lighthouse SEO and accessibility.

## Checklist

- [ ] 1. Decide the route: / as landing vs first-visit only, and where reading moves <!-- longclaw:item=ck_4cbc307b -->
- [ ] 2. Propose landing page variations as an artifact (inshorts.com as reference) <!-- longclaw:item=ck_f9fd21d8 -->
- [ ] 3. Record the decision in docs/decisions/product/ <!-- longclaw:item=ck_439cfc8e -->
- [ ] 4. Build the page with Ledger: hero, Read Now, newsletter, extension, mobile coming soon <!-- longclaw:item=ck_afdd8d1b -->
- [ ] 5. Keep existing links working, with route and build tests <!-- longclaw:item=ck_44241c84 -->
- [ ] 6. Check at 375px and desktop, light and dark, Lighthouse SEO and a11y <!-- longclaw:item=ck_b09ed5ea -->

## Activity

<!-- longclaw:event
id: evt_27046076
kind: create
occurred_at: 2026-12-01T00:21:20.807Z
actor:
  type: agent
  id: claude-code
  name: Claude Code
-->
### Claude Code created this ticket
<!-- /longclaw:event -->
