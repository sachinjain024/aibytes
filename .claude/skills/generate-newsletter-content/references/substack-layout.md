# Substack layout: ranked lists

From Issue 17 the issue is published on Substack (AIB-134j). Substack takes no
custom HTML or CSS, so the issue is rebuilt from the editor's own blocks. This
is the layout we picked: option 4, "Ranked lists", on the publication's
current theme. Decision record:
`newsletter/artifacts/2026-Nov-03-Substack-design-taste.html`.

The content rules in `SKILL.md` still apply: the voice, the intro beats, the
verbatim X text, where each link points (F2: title → gist, trailing source),
clean source URLs, gist UTM tags, and single hyphens. This file only replaces
how the issue is laid out. The one-colour mapping for gist links is recorded
in `newsletter/artifacts/2026-Nov-16-newsletter-gist-links.html`.

## What the editor keeps

These were tested on 3 Nov 2026 by pasting HTML into the editor and checking
the email preview.

| Survives a paste | Lost on paste |
|---|---|
| `h2`, `h3`, `p`, `b`, `i`, `a`, `ul`, `ol`, `blockquote`, `hr` | `table` (flattened to one line) |
| `<div class="callout-block" data-callout="true"><p>…</p></div>` | coloured text (`span` with `color`) |
| `<div class="pullquote"><p>…</p></div>` | any `style` or `class` that isn't one of these |
| `<mark style="background-color:#hex">` in any colour, plus `code` | |

Every link renders in the accent colour, and there is no second link colour,
so the Beehiiv "grey attribution link" can't exist here. Stats stay plain
body text. `(Source)` is a link to the article (F2); on Issues 1–18 it is
still a label.

## Theme

Leave the publication theme as it is: background `#FFF7ED`, accent `#FF6719`,
body Spectral. The web post is cream. The email is a white sheet with a serif
body, sans headings, and orange links, blockquote bar and buttons.

## Fields outside the body

- **Title** is the email subject (step 4's title).
- **Subtitle** is the preview text (step 4's description).
- The byline and date come from Substack. There's no masthead, issue tag,
  `0x..` number or read time in the body.
- The thumbnail goes in post settings as the social image, not in the body.

## Body, in order

1. `Hello, and welcome back to your weekly dose of aiBytes_.`, then the hook paragraph, then the `<b>`-led
   storyline, as in step 3.
2. `<p><b>In this issue</b></p>` and a `<ul>` with one item per section
   present: `{Section name} - {count}` (`AI News - 5 stories`). No emoji and no
   `0x..` markers.
3. One `<h2>` per section, in the order from step 3, written `{emoji} {Name}`
   in sentence case: `🌍 AI News`, `📣 Official announcements`,
   `🔥 Viral on X`, `⭐ Trending GitHub projects`, `🚀 New AI products`,
   `🧵 HN deep stories`. Sections aren't numbered. Where a section has a fixed
   subtitle, put it in a `<p>` right after the `<h2>`.

### AI News

- The **story of the week** comes first, in the same one-paragraph shape as
  every other story below. There's no "Story of the week" label, no heading and
  no divider: first place marks it out. Until Issue 19 it led as an `<h3>`
  headline with its context in a paragraph under it; the publisher asked on
  Issue 20 (29 Nov 2026) for it to look like the other stories.
  The only `<hr>` in the body is the one before the sign-off.
- Every story is one paragraph:
  `<p>{emoji} <a href="{gist}"><b>{headline}</b></a> {context} (<a href="{article}">{Source}</a>)</p>`.
  Issues 1–18 have no gist href, so `{url}` is still the article and `(Source)` is still a label.
- The quote block becomes a pull quote at the end of the section:
  `<div class="pullquote"><p>{quote}</p></div>`. There's no attribution line.

### Official announcements

Per post: `<h3>{@handle} · {Day DD}</h3>` (the handle alone, no company name; publisher call on Issue 17), then the whole post in a
`<blockquote>`, with one `<p>` per paragraph, then
`<p><a href="{gist}">Gist ↗</a> · <a href="{post}">Post on X ↗</a> · <a href="{link_url}">{domain} ↗</a></p>`
when a gist was written. Leave out `Gist ↗` when it wasn't (Issues 1–18).
Leave out the domain link when there's no `link_url`.

### Ranked sections

Viral on X, Trending GitHub projects, New AI products and HN deep stories are
each an `<ol>`, so the list number shows the rank. The stat goes **last** on
the row, as plain text:

- Viral on X: `{emoji} <a href="{gist}"><b>@{handle}</b></a> {opening words} <a href="{post}">Post on X</a> ♥ {likes}`.
  The handle points at the **gist**. The opening words stay plain text, so they
  read in body ink rather than a run of orange (picked 3 Nov 2026 on the
  Issue 16 backfill). Issues 1–18 have no gist: the handle still points at
  the post, and there is no trailing Post on X.
- Trending GitHub projects: `{emoji} <a href="{gist}"><b>{owner/repo}</b></a> - {description} (<a href="{repo}">GitHub</a>) +{stars} ★`
- New AI products: `{emoji} <a href="{gist}"><b>{name}</b></a> - {description} (<a href="{launch}">Product Hunt</a>) ▲ {votes}`
- HN deep stories: `{emoji} <a href="{gist}">{title}</a> (<a href="{thread}">HN thread</a>) {points} pts`.
  The title is **linked to the gist and not bold** (unbolded on the publisher's
  call, Issue 17; the "not linked" rule does not apply once a gist exists).
  Issues 1–18 keep the title plain and the thread as the only orange.

The X words still come from the `x_items.py` render (`newsletter_title` for a long Viral on X post, otherwise the opening words of `text`).
`scripts/substack_export.py` builds this whole layout from the issue HTML, and
its X rows match `x_items.py render --format substack` exactly, so
`x_items.py verify --substack <export page>` checks them.

### Close

`<hr>`, then the sign-off paragraph (`Made for builders who ship with AI. See
you next week. ✌️`). Add the Subscribe button by hand in the editor
(Button → Subscribe w/ caption), since buttons aren't pasted.

## Not used in this layout

No callout block, no highlight and no inline-code chips. They all work, but
this layout leaves them out so the issue reads like an article. The other
four options are in the decision record if this changes.
