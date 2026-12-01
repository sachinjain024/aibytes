# Gists: an opt-in figure, references, and large share cards

- **Status:** final, built
- **Decided:** 1 Dec 2026, by the publisher, while hand-writing the
  "Cursor becomes Grok Build" gist
- **Ticket:** AIB-167e
- **Extends:** `docs/decisions/product/AIB-145y-gists-design.md`

## Decision

| | Choice | Picked | Not picked |
|---|---|---|---|
| A | Showing a picture on a gist | **A1 · an opt-in `figure`** | A2 · every thumbnail drawn large · A3 · keep images small |
| B | Where the figure sits | **B1 · under the lede, above Stats** | |
| C | Links with role `source` | **C1 · a References list** | C2 · more buttons · C3 · the X post only |
| D | The share preview | **D1 · figure first, else the image; a figure or thumbnail is a large card** | D2 · always the small card |

## Why

**A1.** Ledger's rule is that text is the interface and images are small
accents (40px). Some stories are carried by a picture: the Grok Build gist is
an announcement whose screenshot says it in one line. A2 would have drawn a
hero on all 122 gists with a thumbnail, which is a redesign. A3 would have
left the screenshot as a 32px mark, too small to read. A1 is the narrowest
exception: only a gist that sets `figure` shows one.

The `figure` is `{url, alt}` and is additive to the gist contract
(`gist_contract.py`, `gist.schema.json`, `feed.d.ts`). The run never writes
one. A person sets it by hand, and a repeat run keeps it, because `refresh`
copies the whole gist. An `x_post` gist never has one, since the post is
already its body. The figure is drawn full width with a 1px border and the
card radius, and nothing else about the page changes.

**C1.** The closing buttons are the destination and the discussion. Further
reading, such as the X post, a second thread or press coverage, was in
`links` but never shown. Listing those links by their own titles names each
one without crowding the buttons.

**D1.** A share preview should show the picture the page leads with. A figure
or a news thumbnail is a picture, so it gets `summary_large_image`. A logo or
an avatar is a mark, so it keeps the small `summary` card. A figure also
writes `og:image:alt`.

## Hosting a figure

`content/` is copied to the site as JSON only. A figure's image goes in
`apps/web/public/gist-images/<slug>.<ext>`, which is served at
`https://aibytes.io/gist-images/<slug>.<ext>`. Keep each one small: the Grok
Build screenshot is a 64KB JPEG.
