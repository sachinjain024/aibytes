# Substack layout: link lists (Issue 23 on)

A second Substack layout, built beside the ranked-lists layout in
`substack-layout.md`, which stays as the fallback. Started on Issue 23
(AIB-175g) after a link-digest newsletter the publisher liked; the design work
is ticket AIB-176u. The publisher picked **option 2, "One-liners", with ink
headers** on the options page (`https://claude.ai/artifact/69Aze1MDAzgMkogYVbdFPk`),
then reshaped it in a second round (21 Dec 2026).

- Template: `assets/link-list-template.html`, logos in `assets/logos/`.
- Export: `scripts/link_list_export.py --issue <issue.html>` writes
  `aiBytes-substack-export-issue-{num}.html` beside the issue, in the same
  shell as the ranked-lists export. It drops the h1, subtitle, meta lines and
  comments, swaps each header logo for its emoji (`HEADER_EMOJI`: 🏛️ Frontier
  Labs, 𝕏 Worth Reading on X, 🐙 GitHub Projects, 🚀 New AI Products, 🧵 Hacker
  News), and points every `Summary` link at the row's gist with the three UTM
  tags, found in `content/gists/index.json` by the row's source link. A row
  with no gist keeps its link and the script exits 1 with a warning. Publish
  the gists first.
- Background: the publication theme's cream, `#fff7ed`.
- The content rules in `SKILL.md` still apply (voice, hook and storyline,
  clean source URLs, gist UTM tags, single hyphens: the publisher's example
  rows used an en dash, and the template uses ` - `).

## Body, in order

1. **Intro, no greeting.** No `Hello, AI enthusiasts 👋` and no `Welcome back
   to your weekly dose of aiBytes_.` The body opens straight on the hook
   ("This week's biggest and scariest story is about config files."), then
   the storyline: a bold lead and the other stories the publisher liked
   (Issue 23: "Two other stories I liked this week." then Skydive and the
   builder pushback on Anthropic). No counts of stars, votes or comments
   anywhere in the intro.
1a. **My picks this week.** The picks follow the intro: the hook's story and
   the storyline's stories. No "In this issue" list. The publisher cut it
   on Issue 23.
2. **Sections**, each an `<h2>` with an emoji or a logo, a rule under it, then
   one `<ul>` with a bullet per row. Leave out a section with no rows.

   | Header | Icon | Was (ranked lists) |
   |---|---|---|
   | My picks this week | ⭐ | (new; the retired Favourite Picks card comes back in this shape) |
   | AI News | 📰 (news comes from any publication) | 🌍 AI News |
   | Frontier Labs | logo of the lab with the week's biggest announcement | 📣 Official announcements |
   | Worth Reading on X | X (the Twitter bird) | 🔥 Viral on X |
   | GitHub Projects | Octocat | ⭐ Trending GitHub projects |
   | New AI Products | Product Hunt | 🚀 New AI products |
   | Hacker News | HN (Y Combinator) | 🧵 HN deep stories |

   Frontier Labs: Claude picks the lab and says which in the issue ticket;
   the publisher can swap it (Issue 23: OpenAI, for GPT-Live-1.2). The paste
   test on Issue 23 showed Substack splits an image out of a heading into its
   own large centred block under it; see "What Substack can't do".
3. `<hr>` and the sign-off, as before.

## Rows

Every row ends in its links: `<a href="{gist}">Summary</a> · <a href="{source}">{Source}</a>`,
joined with non-breaking spaces (`&nbsp;·&nbsp;`, and inside a two-word
source such as `Product&nbsp;Hunt`) so the pair never splits across lines.
"Summary" is the gist, with the three UTM tags; the source link is clean.
Titles are **bold and not linked**. A row whose gist failed drops `Summary`
and keeps only the source.

| Section | Row |
|---|---|
| My picks this week | `<b>{title}</b> - {why it's a pick} Summary · {Source}` |
| AI News | `<b>{title}</b> - {context} Summary · {Publication}` (`TechCrunch`, `The Verge`) |
| Frontier Labs | `<b>{Company}</b> - {newsletter_title} Summary · X Post` |
| Worth Reading on X | `<b>@{handle}</b> - {newsletter_title} Summary · X Post` |
| GitHub Projects | `<b>{owner/repo}</b> - {description} Summary · GitHub`, plus ` · Video` when the repo has a `video_url` |
| New AI Products | `<b>{name}</b> - {tagline} Summary · Product Hunt` |
| Hacker News | `<b>{title}</b> - {a short reason to care} Summary · HN Thread` |

- **My picks this week**: the publisher's best 3 items from anywhere in the
  issue, each with one line on why. Ask the publisher for the three; Claude
  may suggest, never choose. A pick from AI News doesn't get
  a second row in AI News (Issue 24); it stays in the `content/weekly/` data,
  since the site's weekly page has no picks section.
- **Frontier Labs**: no handle and no handle link. The row opens with the
  company's name in bold, then ` - ` and the post's 1-2 line
  `newsletter_title`, written so it doesn't repeat the company's name
  (`<b>OpenAI</b> - Skydive comes to the ChatGPT app on Windows.`). All of a
  company's accounts share its name: OpenAI for @OpenAI, @ChatGPT and
  @OpenAIDevs; Anthropic for @AnthropicAI, @claudeai, @ClaudeDevs and staff
  such as @Sam_McCandlish; Meta for @AIatMeta; Google for @GoogleDeepMind and
  @GeminiApp; xAI, Mistral, DeepSeek, Qwen, NVIDIA likewise.
- **Worth Reading on X**: the author's handle in bold, not linked, then
  ` - `, the summary and the links (`<b>@addyosmani</b> - Build a code-review
  eval from real bugs.`). Don't repeat the author's name in the summary. The row emoji from `x_items.py
  emoji` is not printed in this layout.
- **GitHub Projects**: a repo with a `video_url` (a YouTube Short we made,
  monid on Issue 23) adds ` · Video`; the gist lists the short under
  its links too. The publisher may move such a repo to the top.
- **Hacker News**: the title, then one short line on why a builder should
  care ("An open-source licensing experiment that grants MIT rights to
  everyone except Anthropic."), written from the article and the thread,
  never from the comment count.
- Every shortlisted X post carries a 1-2 line `newsletter_title` (see
  `proj-generate-prompt-x-items/references/x-data.md`); the full post stays on
  the gist.

## What Substack can't do

Links are always the accent orange at the body's size and weight, underlined
only on hover. Substack keeps no `style`, `class`, `<small>` or colour on a
paste, so links can't be muted, lighter or smaller. The layout keeps the
orange small instead: two short link words per row, and bold ink titles that
aren't links.

No inline images. Pasted into the editor (Issue 23 test), a logo inside an
`<h2>` and a logo at the start of a list row each became a separate, large,
centred image block, and the row lost its bullet. Emoji survive in headings
and rows, so icons are emoji and company names are bold text. No stats anywhere in the email: no stars, votes, points, likes
or comment counts. They stay in the snapshots for ranking and picking.

## Tried and replaced (Issue 23)

- Hashtag headers, then logo headers for every section (AI News's TechCrunch
  logo became 📰).
- Frontier Labs rows opening with a company emoji (🟠 Anthropic, ⚫ OpenAI),
  then with the company logo inline: the logo pasted as a large separate
  block, so the row opens with the company name in bold.
- Titles linked to the gist with a bracketed source, `(TechCrunch)`.
- X rows: a linked summary, then `(Gist) (X Post)`, then `(Gist, Post)`, then
  the @handle linked to the gist with `(X Post)`.
- X rows ending in the author, `{summary} (@{handle})` (Issue 23). Issue 24
  moved the handle to the front, in bold.
- HN rows: a plain title with `(Gist, HN Thread)`.
- Headings: Latest from Frontier Labs, Viral on X, Cool Github Projects, AI
  Product Launches, HackerNews Front Page Stories.
- The greeting and welcome line, kept in the first round.
- The "In this issue" list under My picks. The publisher cut it on Issue 23.
