# Substack layout: link lists (Issue 23 on)

A second Substack layout, built beside the ranked-lists layout in
`substack-layout.md`, which stays as the fallback. It was started on Issue 23
(AIB-175g) after a link-digest newsletter the publisher liked: a section
header with a rule under it, then plain link rows. The options page is
`https://claude.ai/artifact/69Aze1MDAzgMkogYVbdFPk`. The publisher picked
**option 2, "One-liners", with ink headers** (21 Dec 2026). The template is
`assets/link-list-template.html`, with the section logos in `assets/logos/`.

The content rules in `SKILL.md` still apply (voice, intro beats, F2 links,
clean source URLs, gist UTM tags, single hyphens). What this layout changes:

## Decided so far

- **No stats in the email.** No stars, votes, points, likes or comment
  counts on any row. They stay in the snapshots for ranking and picking only.
- **Intro and In this issue stay as they are**: greeting, welcome and hook,
  storyline, then `<p><b>In this issue</b></p>` and the bulleted contents
  with counts (`AI News - 6 stories`), using the section names below.
- **Background** matches the publication theme, `#fff7ed` (the web post's
  cream), so the design is drawn on that colour.
- **Section headers**, in this order, each with its source's logo instead of
  an emoji, and a rule under the header:

  | Header | Logo | Was |
  |---|---|---|
  | AI News | TechCrunch | 🌍 AI News |
  | Latest from Frontier Labs | the lab with the week's biggest announcement | 📣 Official announcements |
  | Viral on X | X (the Twitter bird) | 🔥 Viral on X |
  | Cool Github Projects | Octocat | ⭐ Trending GitHub projects |
  | AI Product Launches | Product Hunt | 🚀 New AI products |
  | HackerNews Front Page Stories | HN (Y Combinator) | 🧵 HN deep stories |

  **Latest from Frontier Labs takes one lab's logo**, not the X bird: the
  lab behind the week's biggest announcement on the shortlist. Claude picks
  it and says which in the issue ticket; the publisher can swap it. Issue 23:
  OpenAI, for GPT-Live-1.2. Substack's editor may not keep an image inside a
  heading; test a paste before building, and if it drops it, put the logo as
  a small image on its own line above the header.
- **Rows end in the source's name in brackets.** In AI News, Cool Github
  Projects and AI Product Launches the title links to the gist, so the
  bracket holds only the source, never a second (Gist) link (publisher's
  call, Issue 23). The title links to the
  gist; the bracketed name links to the source: `(TechCrunch)`, `(GitHub)`,
  `(Product Hunt)`, `(HN)`, `(X Post)`. For news the name is the publication
  (`(TechCrunch)`, `(The Verge)`). A row can carry one extra bracketed link
  when we have one, such as `(YouTube Short)` for a short we made about the
  item (monid on Issue 23, stored as `video_url` on the repo).
- **X rows print `newsletter_title`**, the 1-2 line summary every shortlisted
  post now carries, in both X sections:
  `<b><a href="{gist}">@handle</a></b> {summary} (<a href="{post}">X Post</a>)`.
  The @handle links to the gist, as in the ranked-lists layout; the summary
  is plain text; the bracket links to the post. (Tried on Issue 23 and
  replaced: a linked summary, then `(Gist) (X Post)`, then `(Gist, Post)`.)
  Latest from Frontier Labs no longer prints the whole post; the full text
  stays on the gist.
- **Every row is a bullet**, in every section: each section's rows are one
  `<ul>`, one `<li>` per row (publisher's call on Issue 23).
- **HackerNews rows are plain titles too**, like the X rows:
  `{title} (Gist, HN Thread)`, both words linked in one bracket (publisher's
  call on Issue 23).
