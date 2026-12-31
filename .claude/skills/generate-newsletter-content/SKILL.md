---
name: generate-newsletter-content
description: Generate the weekly "aiBytes_" (AI Bytes) newsletter as a styled HTML file from raw content in the data/ directory. Use this skill whenever the user wants to create, build, or generate a newsletter issue - triggers include "generate the newsletter", "create this week's issue", "build aiBytes", "make the newsletter html", or any mention of turning collected news/launches/repos/HN links into the newsletter. Also use when the user drops files into data/ and asks to "process" or "publish" them, or wants the Substack-ready export or copy-paste blocks for pasting the issue into the Substack editor.
---

# Generate Newsletter Content (aiBytes_)

Turn raw weekly material in `newsletter/data/` into a finished aiBytes_ issue - a single self-contained HTML file in the v3 "TL;DR" design - saved under `newsletter/issues/{yyyy}/week-{week_num}-Issue-{num}/`.

## Workflow

### 1. Read the raw data

Read every JSON file in the `newsletter/data/` directory of the working folder (ask the user to connect a folder if none is). Each file holds content fetched from one source - Product Hunt, TechCrunch, HackerNews, GitHub Trending, etc. - usually identifiable from the filename (e.g. `producthunt.json`, `hackernews.json`). Field names vary by source and fetcher, so inspect each file's shape rather than assuming a schema; pull out title, URL, description, and the source's popularity metric (upvotes, points, stars). Then curate - don't dump everything. Rank by the popularity metric and relevance to AI builders, and map sources to the newsletter's buckets:

- **AI News** (5-9 items) - TechCrunch stories plus major HackerNews news items, **minus any story that Official Announcements carries** (see below). Seven is the usual size; go up to nine when the extra stories earn it rather than cutting one that does (issue #11 ran nine).
- **Official Announcements** (3-5 posts) and **Viral on X** (5 posts) - both from the week's `x/x_data.json`, and **opt-in**: use them only when that file exists **and has a `shortlist`**. A file without one hasn't been reviewed; run `/proj-fetch-from-x` (Grok) or `/proj-generate-prompt-x-items` first, or leave both sections out. Read only the shortlisted posts, in the shortlist's order: `shortlist.announcement` for Official Announcements, `shortlist.insight` for Viral on X, each URL looked up in `posts`.

  **Official Announcements is also a per-issue call.** Ask the publisher whether this issue carries the card; issue #11 went without it. When it is left out, the week's launches go back into AI News as ordinary news rows, linked to the company's own launch page (or the post on X), and can be the story of the week. Never pick other posts from the pool yourself. The contract is `.claude/skills/proj-generate-prompt-x-items/references/x-data.md`.
- **Trending Github Projects** (top ~7) - GitHub repositories, with star growth
- **New AI Products** (top ~5) - Product Hunt, with upvote counts
- **HN Deep Stories** (top ~5) - HackerNews posts that are interesting but aren't headline news, with points/comments
- **Quote** - a pull-quote in the news card (write it from the week's themes if the data does not include one)

**A launch lives in one place.** When a shortlisted announcement covers a story (Opus 5.5, GPT-6 Sol), AI News drops that story, even if it was the week's biggest; the story of the week then goes to the best remaining news item. The intro may still mention the launch.

The publisher can choose the other way round and make an announcement the story of the week. Then take it off the shortlist (`x_items.py shortlist` again, without it) and run it as the AI News story-of-the-week row, linked to the post on X (or to `link_url` when there is one), with the company as the source label. Issue #15 did this with OpenAI's PHP flaws, which left four Anthropic posts in the card (decision record: `newsletter/artifacts/2026-Oct-24-Intro-AI-defenders-taste.html`).

If a bucket has no data at all, omit that section from the output rather than inventing items. Never fabricate links, upvote counts, or star numbers - only use what's in the data.

### 2. Determine the send date, week number, and issue number

**aiBytes_ goes out to subscribers on Monday morning.** Everything dated flows from the send Monday, never from the day you happen to be building the issue.

- `issue_date`: the Monday it sends. Today if today is a Monday; otherwise the upcoming Monday, unless the user names a date. Fills `{{DATE_ISO}}`.
- `yyyy` and `week_num`: the year and ISO week **of `issue_date`**, not of today: `date -j -f "%Y-%m-%d" "<issue_date>" "+%G %V"`. This matters most on a Sunday, where today's week number is one behind the issue's.
- `num` (issue number): count existing folders under `newsletter/issues/` across all years and add 1. If none exist, it's issue 1. The user can override any of these.

### 3. Write the week's gists, then the HTML

**Gists first.** After the rows are chosen (step 1) and the issue number is known (step 2), and **before** filling the template, write the week's gists so every title can link to one.

1. Write `.cache/gists/issue-{num}/items.json` for the rows that will appear: news, products, GitHub, HN Deep, and (when those sections are in) Official Announcements and Viral on X. `issue_slug` is `issue-{num}`. News / launch / repo / HN rows use `{prefix}-{slugify(title)}-issue-{num}` (`packages/feed-schema/item_id.py`). X rows are `{ "kind": "x_post", "url", "source_url", "post": <snapshot object> }`; `draft` writes their ids. A repo row whose `gh_data.json` entry has a `video_url` (a YouTube Short we made about it) carries `video_url` too: the gist lists the short under its links, and the newsletter row adds `(YouTube Short)` (ranked-lists layout) or ` · Video` (link-list layout).
2. `python3 packages/gists/gists.py draft --issue issue-{num}`
3. Run `/write-gists` on the new full/brief rows only. Preview X posts are copied, not written by Claude. A week whose every news/repo/launch/HN row already has a gist writes no Claude file; still publish.
4. **Publish the gists to aibytes.io now**, before writing the issue:

   ```bash
   python3 .claude/skills/generate-newsletter-content/scripts/publish_gists.py --issue issue-{num} --wait 600
   ```

   GitHub Pages builds from `main` only, so a gist is live only once it is on `main`. Issue 19 went out on Substack with 32 gist links that 404'd until its issue PR merged. The script:
   - builds the gists on a fresh `origin/main`, in a temporary worktree outside the repo, so a daily edition that landed meanwhile cannot conflict;
   - commits only `content/gists/` on `issue-{num}-gists`, opens a PR and squash-merges it right away (the merge deploys Pages);
   - waits for the new gist pages to answer;
   - merges `origin/main` into the issue branch, so the rest of the issue is written against the published index.

   Don't run `gists build` in the issue checkout. Doing so leaves `content/gists/` changes there that block the sync, and puts gists in the issue PR again. If a row changes during review, write its gist and rerun the script; a rerun publishes only what changed (timestamp-only rebuilds are ignored) and does nothing when the gists are already live. "dropped ...: not in draft.json's new list" on a rerun is expected: that gist is already published. `--dry-run` builds and reports without pushing; `--no-merge` leaves the PR open for review.

Print the publish report (new / updated / the gists PR). Per-gist failures are warnings; the issue is still written. Look up each row's slug in `content/gists/index.json` by `source_key(source_url)`; a Product Hunt launch's key also ends in `#<launch id>`, so take the entry whose gist lists this issue in its `appearances`. A row whose gist was written gets this title href (three UTM tags, nothing else):

```
https://aibytes.io/gists/<slug>?utm_source=newsletter&utm_medium=email&utm_campaign=issue-{num}
```

`x_render.gist_newsletter_url(slug, num)` builds it. A row whose gist failed keeps **today's** source as the title href, so the email never points at a 404.

Then copy `assets/template.html` and replace every `{{TOKEN}}`. The template is the complete, styled v3 design - do not alter its CSS, fonts, or structure; only fill content. Key conventions, visible in the template's inline examples:

- **Masthead**: the logo line reads `⚡ aiBytes_ #{num}` - the masthead brand is written "aiBytes_" (lowercase a, capital B, trailing underscore), and the issue number must match the auto-incremented `num` from step 2. There is deliberately no TL;DR summary block and no separate issue-header rule; the intro block opens the issue right after the masthead.
- **Intro block**: the publisher talking to the reader - three short paragraphs, warm and first-person, closed by a table of contents. Never quote a comment, upvote, or star count anywhere in the intro: it argues, the item rows carry the receipts (write "set off the loudest argument of the week", not "drew 1,746 comments").
  1. **Greeting** - fixed copy: `Hello, AI enthusiasts 👋`, rendered in ink via `class="greet"`. "AI enthusiasts" is the standing name for the audience; never swap it issue to issue (the publisher confirmed it over "builders" on Issue #21). **The link-list layout drops this greeting and the welcome line** and opens straight on the hook (publisher's call on Issue 23, AIB-176u; see `references/substack-link-list-layout.md`).
  2. **Welcome + hook** - opens with the standing line `Welcome back to your weekly dose of aiBytes_.`, then a **first-person hook** in two beats: **the surprise stated as a reaction, then the story that caused it** - "I did not expect to spend a week in AI thinking about paper. But Amazon, the company that started out selling books, is pulping rare ones to feed its models, and Anna's Archive is racing to scan whatever survives 📚". The reaction is a feeling in past tense; the story takes whatever tense it is actually in (present if it is still unfolding). Publisher's voice, one light emoji allowed.

     The "I" is **reacting to the news, never narrating how the issue got written**. Do not open with the draft-that-changed shape - "I had this issue half-written as X / sketched as Y - then Z". It shipped in #3 and #6, and by the third use the reader hears the template instead of the news; it also spends the opening words on a week that did not happen. Vary the reaction clause every issue too ("I did not expect…" is one phrasing of the beat, not the beat itself) - what repeats is the shape, not the words. The surprise has to be genuine; if the week held none, state the week's shape plainly rather than manufacturing one.
  3. **Storyline** - a `<b>`-led sentence naming the thread that connects the week's items (one inline link allowed).

     **Name the thing, don't describe it.** Products, platforms and companies get their actual names in the intro, not generic stand-ins: "Cursor", not "the editor"; "Hugging Face", not "the hub where open weights live". Pairing the name with its category is good where the reader may not know it ("the Cursor editor", "the Hugging Face platform"), but the name always appears. A reader skimming the intro should be able to tell which products the week is about without decoding a description.
     The storyline may end on the publisher's own view of the week, one or two sentences in their voice. Issue #14 closed it on "I don't think the software business is ending, but it has a new competitor: its own customers, building instead."

  **Plain and human.** Write the intro the way the publisher talks: short sentences, everyday words, one idea each. Issue #21's pick was the plainest, most personal of the drafts (decision record: `newsletter/artifacts/2026-Dec-03-Intro-who-keeps-your-words-taste.html`), with two edits from the publisher:
  - Open on the news itself, straight after the welcome line ("Amazon put out a model you can run yourself."). No throat-clearing lead-in such as "Here's a sentence I never expected to write:".
  - Give the lead story one or two concrete lines (what it is, what it is built for, how it compares), in plain words: "a model you can run yourself" before "open-weight".
  - The storyline can open with a plain connective ("Also, Claude can now run...") instead of a bold `<b>` lead when the lead would read as a headline wedged into the paragraph; the publisher swapped "That's the real story of the week, who keeps your words:" for "Also,".
  - Let the facts sit side by side and stop. The publisher cut the bridge that told the reader what to think ("Same kind of data, very different hands. Kept safe, it does good work:" became "And") and the closing rule of thumb ("I'd pick where my AI lives as carefully as which AI I use."). No moral and no takeaway line to end the storyline.

  **Incident intro.** When the story of the week is a bug or incident in a tool builders use, the publisher wants the intro to explain it, not react to it. Issue #17 shipped this way, shaped through review comments:
  1. After the welcome line, go **straight to the facts**, with no reaction clause ("I did not expect..." was cut). Say what broke, the concrete mechanism ("put your email address in the User-Agent header of its web searches, so every site it visited could read it"), the harm reported, and the **current status** checked against the source: fixed in which version, and whether the report is still open. Link the primary source (the bug report) on the incident's name.
  2. The storyline builds on it with a `<b>` lead that turns it into a pattern ("We really need to look into our toolbox"), then names the related incidents of the week one by one.
  3. It closes on an **ask** to the reader ("check your settings again, because a default can change without asking you"), not a summary. Leave out lines that don't serve that thread, even big launches; they keep their own rows.
  The pull quote then echoes the ask ("Every default is a decision someone else made for you.").
  4. **In this issue** - a table of contents of the sections below, in reading order: `<p class="toc-label">In this issue</p>` then one `.toc` row per section the issue carries. Each row is the section's own marker (`🌍` for AI News, `📣` for Official Announcements, the section number `0x02`... for the numbered sections), its name as its header spells it, and what it holds in a few mono words: a count ("9 stories", "5 posts", "4 repos") or, for Official Announcements, the companies ("Meta · OpenAI · Google"). Rows are not links yet. The label speaks in the storyline lead's voice (body face, bold ink, sentence case); the rows are set smaller and lighter (13.5px, weight 500) so the list sits under the intro without competing with it. It replaced the `<b>This week:</b>` menu line from issue #14 (labelled "Today:" before issue #11; decision record: `newsletter/artifacts/2026-Oct-18-Intro-software-business-taste.html`). There is no "Let's dive in." sign-off.

  The hook should make skipping the issue feel expensive; the storyline should make the item list feel inevitable rather than miscellaneous; the table of contents shows the skimmer what the scroll holds.

  **Spotlight intro.** When one launch dominates the week, the intro can be about that launch instead of the hook-and-storyline shape above. Offer it when the publisher names the launch or sends their own draft, and write it from their draft in their voice. Issue #11 opened on Jev this way (decision record: `newsletter/artifacts/2026-Sep-27-Intro-Jev-hook-taste.html`). The shape, after the greeting:
  1. The standing welcome line, then a one-line claim about the week ("Last week belonged to Jev, and I'm excited about it.").
  2. What it is and who built it, named precisely. Then the one idea that separates it from what readers already use ("An LLM predicts the next word. Jev makes a decision").
  3. `<b>How it works</b>:` one concrete example, written as the real inputs and the real questions a builder would ask, not as a description of them.
  4. The one inline link, to the primary source (the founder's talk, the launch post), in a short sentence of its own.
  5. The **In this issue** table of contents, as usual.

  Check every claim in a spotlight intro against the primary source, since the publisher's draft may carry loose facts: in #11, the latency ("<200ms" in the draft, 70-500ms per TypeSafe AI) and "ten questions per call" (no number given by TypeSafe) were corrected before they shipped. The no-counts rule still holds.

  **Publisher's own intro.** When the publisher sends their own intro, show it verbatim beside three variations in an artifact and let them choose. The usual pick is "theirs, tightened": the same beats in their voice, with grammar fixed and every claim checked, including references to past issues, against `newsletter/issues/` and `newsletter/data/`. Map it onto the template's slots: the hook after the welcome line, the middle beat as the `<b>`-led storyline, and an opinion closer at the end of the storyline, before the table of contents. Issue #13 shipped this way (decision record: `newsletter/artifacts/2026-Oct-11-Intro-publisher-draft-taste.html`); its draft dated an earlier issue to 6 Sep when the archive had it in #2 and #3.

  **Explainer intro.** When the publisher wants the whole intro on one launch and points at an outside explainer (a video, a thread), write it from that source and the vendor's own page, crediting the outside framing to its author with one link. Issue #20 did this for Claude's Install as app from a YouTube breakdown, and the publisher reshaped the pick on the options page into: what launched (linked to the vendor's page), the explainer's framing in bold, one concrete product it replaces with its real price, the catches as a short bullet list (`<p><b>The catches:</b></p>` then a `<ul>`), and a one-line close (decision record: `newsletter/artifacts/2026-Nov-29-Intro-Claude-apps-taste.html`). Check every price and duration against its source; two were off in the draft. The Substack export keeps intro lists as lists. That intro also drops the **In this issue** table of contents: one topic in some depth carries the opening on its own, so leave the contents out when the intro runs this long, and mark the intro `<div class="intro" data-toc="none">` so the Substack export does not build one from the counts.

  **Our own launch.** When the issue introduces something aiBytes_ shipped (the Chrome extension in Issue #20), the welcome line becomes its own paragraph and the launch comes next, **before the hook**: one short paragraph in the publisher's voice that names the thing in bold, says in one sentence what a reader gets from it, and ends on one install link, to the store listing, clean. Issue #20 shipped "Here's a quick update: we've shipped <b>aiBytes_ as a Chrome extension</b> to help you quickly get to the daily ai_ feed. Add it to Chrome." The hook and storyline follow unchanged, and the table of contents gets no row for it. The publisher chose this over a paragraph after the storyline, a card of its own, and a PS (decision record: `newsletter/artifacts/2026-Nov-28-Extension-launch-intro-taste.html`). Check the launch is live (store approval, the aibytes.io flag) before the send.
- **No My Favourite Picks card in the ranked-lists layout.** It was retired at Issue #16. The link-list layout brings picks back as **My picks this week**: the publisher's best 3 items with one line on why each. Ask the publisher for them; Claude may suggest, never choose.
- **News items**: emoji + bold headline linked to the **gist** + one-line context + `<span class="src">(<a href="ARTICLE_URL">Source</a>)</span>`. Mark the single biggest story with `<span class="hot">Story of the week</span>`.
  When a news item's "article" is a bug report or GitHub issue that surfaced on HackerNews, the trailing source is the **HN thread**, and the intro links the bug report itself (Issue #17). If that row's gist failed, the headline stays the thread.
- **Section order and numbers**: intro, AI News card, Official Announcements card, then the numbered sections **Viral on X `0x02`**, Trending Github Projects `0x03`, New AI Products `0x04`, HN Deep Stories `0x05`. GitHub sits above Products from Issue #21 on (the publisher moved it up; Issues 1-20 had Products first). The cards are unnumbered, and any of them can be absent. Numbers run in order over the sections present: with no X shortlist, GitHub is `0x02` and the rest move up.
- **The X sections are rendered by script.** Official Announcements prints `text` (trimmed past 600 characters). Viral on X prints `newsletter_title` when the post has one — the 2-line headline for a long tweet — otherwise the opening words of `text`. Never retype, fix, or retitle a post in the issue HTML; `text` in the snapshot stays verbatim. This overrides the punctuation rule below: a post's own em dashes stay. **Don't type the posts in.** Paste the output of the X script unchanged (`S=.claude/skills/proj-generate-prompt-x-items/scripts/x_items.py`, with `--date` set to the snapshot's date):
  - `{{ANNOUNCEMENT_ITEMS}}` ← `python3 $S render --section announcements --issue-slug issue-{num}`
  - `{{X_ROWS}}` ← `python3 $S render --section viral --issue-slug issue-{num}`
  - The Substack export takes these rows from the issue itself (step 5), in the same words `render --format substack` prints, so nothing is pasted twice. Pass the same `--issue-slug` (and `--content-root` if it is not `content`) so Official Announcements and Viral on X pick up gist hrefs from `content/gists/index.json`. A post with no gist keeps today's X links.

  The rules below are what the script does; they're here so you can read the output, not so you can rewrite it. The only things we write are the byline labels, the link text, the @handle and the row emoji, and the script writes those too. If it warns that an account has no company on file, add the account to `COMPANIES` in `packages/fetchers/aibytes_fetchers/x_render.py` and render again. If it warns that a post has no emoji, pick one for each Viral on X row from what the post is about, set them with `python3 $S emoji URL EMOJI [URL EMOJI ...]`, and render again.
- **Official Announcements card**: directly after the AI News card, title `📣 OFFICIAL ANNOUNCEMENTS`, subtitle fixed copy "This week's launches, in the companies' own words." Each entry is a byline, the post in a paper inset, and a footer:
  - **Byline**: the company in bold, then the posting account and the post's weekday and day from `posted_at` (`@claudeai · TUE 22`). The company is who the account speaks for, and all of a company's accounts are one company: `@claudeai` and `@ClaudeDevs` are Anthropic, `@SpaceXAI` is xAI, `@OfficialLoganK` is Google.
  - **Post**: the **whole** post. Split `text` into `<p>`s at blank lines and turn single line breaks into `<br>`; that is the only change. Announcements are short, so they are not trimmed. Only if a post runs past 600 characters, stop at its last paragraph break before 400 and end with `<span class="cut">…</span>`.
  - **Footer**: `Gist ↗` first (cobalt, to the preview gist) when one was written, then `Post on X ↗` to the post's `url`, then, when `link_url` is set, the page's bare domain with `↗` (`anthropic.com ↗`). The post body stays verbatim and unlinked.
  - No likes and no stat: a launch matters for what it is, not its reach.
- **Viral on X rows**: under the `0x02` header and the fixed subtitle "The AI posts that drew the biggest reaction this week." Each row opens with an **emoji** in the `.ico` column, like the other ticker rows, then the author's **`@handle`** in bold cobalt linked to their profile (`https://x.com/{handle}`), then the row's **words** linked to the gist, then trailing `(X)` to the post:
  - When `newsletter_title` is set (long posts), print that 2-line title. Line breaks become `<span class="cut">/</span>`. No ellipsis.
  - Otherwise take `text` from the start and show each line break as `<span class="cut">/</span>`. Stop at **280 characters** (three to four lines, at most four; raised from 140 on Issue 17 so a row carries the post's point), at the last word break inside that, and end with `<span class="cut">…</span>`. A post that fits in 140 is shown whole, with no ellipsis.
  - The stat is likes as `♥︎` plus one decimal of thousands (`♥︎ 13.3k`). The heart is U+2665 followed by U+FE0E; without the second character iOS Mail swaps in a red emoji.
  - The emoji is ours, not the author's: it sits in its own column, stored as the post's `emoji` field, and never enters the quoted words.
- **Quote block**: the callout text only. No attribution line, no `- aiBytes_` under it. It is the issue talking to itself, so signing it reads like a stranger.
- **New AI Products / Trending Github Projects / HN rows**: emoji, bold name linked to the gist, hyphen, description, trailing source, right-aligned stat (`▲ upvotes`, `+N.Nk ★`, `N pts`). Engagement numbers belong here and in the news rows - never in the intro.
- **Issue tag**: `ISSUE 0x{num in hex, 2 digits} · TL;DR` and date + estimated read time.

**Where each row's links point.** F2: the title is the gist, a small source link stays beside it. A row whose gist failed uses the **current** title href (article, product site, repo, HN article, post) and no trailing gist.

| Section | Bold name links to | Trailing `.src` |
|---|---|---|
| AI News | the gist | `(Source)` → the article |
| New AI Products | the gist | `(ProductHunt)` → the launch page |
| Trending Github Projects | the gist | `(GitHub)` → the repo |
| HN Deep Stories | the gist | `(HackerNews)` → the thread |
| Official Announcements | `Gist ↗` first, to the preview | `Post on X ↗` and `{domain} ↗` stay |
| Viral on X | `@handle` → the profile; opening words → the gist | `(X)` → the post |

Attribution links use the same `<span class="src">` styling as the news source, with only the word inside the anchor: `<span class="src">(<a href="...">HackerNews</a>)</span>`. They render **grey with a hairline underline**, never cobalt - they are a quiet second door, and the bold name link stays the loud one. Substack has one link colour, so the export can't keep the grey: there the trailing links are plain accent links, and `references/substack-layout.md` decides which text is linked at all.

**Product Hunt websites need resolving.** The API's `website` and `productLinks` fields only ever return a `producthunt.com/r/...` redirect, never the product's real domain, and that redirect returns 403 to curl. Get the real URL by fetching the launch page (`https://www.producthunt.com/products/{slug}`) and reading the "Visit website" link out of it. Use that resolved domain for the bold name link.

**Source links stay clean; gist links carry UTM.** Source hrefs are the plain canonical URL - no `ref`, no `utm_*`. Strip any tracking params the source data carries (the Product Hunt API adds `utm_campaign`, `utm_medium` and `utm_source` to its links) before putting a URL in the issue. Gist links to `aibytes.io/gists/<slug>` are the exception: they carry exactly `utm_source=newsletter&utm_medium=email&utm_campaign=issue-{num}`. `ref=aiBytes_` is for outbound links from aibytes.io, not the email.

Match the template's tone: terse, builder-focused, no hype words. The intro is the one place the voice warms up - it greets the reader and speaks as "I"; everything below it stays clipped.

**Punctuation: single hyphens only.** Never emit an em dash (`—`) or en dash (`–`) anywhere in the output - not in prose, not between a name and its description, not in ranges. Use a spaced hyphen (` - `) where a dash is needed and a plain hyphen in ranges (`5-7 items`). This applies to the issue HTML, the Substack export, and the title/description fields.

### 4. Write the post title and description

The title becomes the email subject line; the description becomes the preview/subtitle text - together they decide whether the issue gets opened, so write them from the week's strongest hooks, not generically.

- **Title**: `{emoji} {hook one} and {hook two}` - a single leading emoji, then the hooks (e.g. "📚 Amazon pulps rare books and Cursor fights GitHub" for a week whose lead story was Amazon pulping books). The emoji is not fixed: derive it from the issue's content, usually the story of the week or the first hook - the same instinct that picks each news row's emoji picks this one, and the story-of-week row's emoji is often the right answer. A standing brand emoji that never changes carries no information, so never fall back to one. No `aiBytes_` prefix and no issue number - the masthead and issue tag inside the issue carry those. Sentence case, concrete specifics, ≤ ~62 characters.

  **Spend the opening on content, not chrome.** A mobile inbox shows roughly 35 to 40 characters of subject line, and Substack already prints "aiBytes_" in the sender field, so the subject carries no brand prefix and no issue number - the leading emoji is the only thing before the first hook, and it earns that spot by pointing at the lead story rather than repeating the brand. No `#`, no colon, no ` - ` separator, and write "and" rather than `&`. Two hooks, not three - the third never survives truncation.

  The publisher can trade the two-hook shape for one story told precisely when the story needs its mechanism spelled out. Issue #17 ran "🕵️ A Claude Code bug leaked your email address to websites in User-Agent header" (79 characters) over the two-hook draft. Offer the two-hook version first; take the long one when they choose it.

- **Description**: one sentence that **starts with "Plus"** and names 2-3 things the title does not. It extends the title, it never restates it. Never "Catch up on …", which only ever paraphrases the subject line back at the reader.

  Check it against the intro's hook and storyline too, not just the title. Pulling from the same items three times is the same repetition in a different place. Reach for what none of them mentions: a product, a repo, or an HN thread.

  The no-overlap rule is the default, not a veto: in Issue #17 the publisher put the Postman story in the description although the intro tells it too. Their wording wins.

Fill `{{EMAIL_SUBJECT}}` and `{{EMAIL_DESCRIPTION}}` in the main template (`<title>` and meta description). The export script reads them from there into Substack's title and subtitle fields.

### 5. Build the Substack export

aiBytes_ publishes on Substack from Issue 17 (AIB-134j). Substack's editor takes no custom HTML or CSS, so the issue is rebuilt from the editor's own blocks: the layout is in `references/substack-layout.md` (ranked sections as numbered lists, the publication's current theme). Don't lay it out by hand. Once the issue HTML is saved (step 6), run:

```bash
python3 .claude/skills/generate-newsletter-content/scripts/substack_export.py \
  --issue newsletter/issues/{yyyy}/week-{week_num}-Issue-{num}/aiBytes-issue-{num}.html
```

It writes `aiBytes-substack-export-issue-{num}.html` beside the issue, from `assets/substack-export-template.html`: the title and subtitle with their own copy buttons (they're typed into Substack's fields as plain text), the after-paste steps, and the body with **⧉ Copy body**, which puts rich HTML on the clipboard for a `⌘V` into the empty post body. A live preview approximates the theme. `--body-only` prints the body instead, for pasting it some other way (for example onto the macOS clipboard as HTML).

The script is the layout: it maps sections to `h2`s, the story of the week to an `h3`, the quote to a pull quote, ranked rows to `<ol>`s, and applies the link rules in `references/substack-layout.md` (F2: title → gist and trailing source; HN title linked to the gist and still not bold; Viral handle → gist, words plain, trailing Post on X). Issues 1–18 have no gist hrefs, so they still export as before. Change the layout there and in the reference together. The one-colour mapping is recorded in `newsletter/artifacts/2026-Nov-16-newsletter-gist-links.html`. It refuses an issue that still has `{{TOKENS}}`. If the issue's template markup changes, `tests/test_substack_export.py` fails until the script reads the new shape.

**The link-list layout (Issue 23 on, AIB-176u).** `assets/link-list-template.html` is the second design, and `references/substack-link-list-layout.md` is its rulebook: no stats in the email, no greeting, no "In this issue" list, My picks this week, headers with emoji or source logos (AI News 📰, Frontier Labs takes the logo of the lab with the week's biggest announcement, Worth Reading on X, GitHub Projects, New AI Products, Hacker News), bold unlinked titles, and every row ending in `Summary · {Source}`. Frontier Labs rows open with the company's emoji, X rows open with the bold `@handle`, and Hacker News rows carry a short reason to care. Until its Substack export script lands, the ranked-lists layout above is what `substack_export.py` builds.

The Beehiiv export (`assets/beehiiv-export-template.html`, `references/beehiiv-patterns.html`, `x_items.py render --format beehiiv`) is no longer built. It stays in the repo until AIB-135b removes it.

### 6. Save the output

Write the issue, then run step 5's script to write the export beside it:

```
newsletter/issues/{yyyy}/week-{week_num}-Issue-{num}/aiBytes-issue-{num}.html
newsletter/issues/{yyyy}/week-{week_num}-Issue-{num}/aiBytes-substack-export-issue-{num}.html
```

Create the directories if they don't exist.

**Review happens on a Claude artifact, not the local file.** The publisher reviews the issue as an artifact hosted on claude.ai, where they can leave comments and ask Claude for edits (decided 2026-11-07, Issue 17). The artifact is the Substack export page itself, in the same template: the title and subtitle with their copy buttons, the after-paste steps, and the body with its preview and **⧉ Copy body**. What gets reviewed is exactly what gets pasted. Build the artifact page from the issue and publish it:

```bash
python3 .claude/skills/generate-newsletter-content/scripts/issue_artifact.py \
  --issue newsletter/issues/{yyyy}/week-{week_num}-Issue-{num}/aiBytes-issue-{num}.html \
  --out {scratchpad}/aiBytes-issue-{num}-artifact.html
```

Publish that file with the Artifact tool (`icon: "newsletter"`, the subject line in `description`), and put the artifact URL in the issue's LongClaw ticket so a later session can republish to it with `url`. Hand the publisher the artifact link and the Substack export path. Don't present the local issue HTML as the thing to review; it stays in the issue folder as the source of truth, since the Substack export and the aibytes.io/weekly build read it.

**Every edit goes through the issue HTML and updates both outputs together.** When the publisher asks for a change, in a comment on the artifact or in chat, edit `aiBytes-issue-{num}.html` (never the artifact page or the export directly), then rerun `issue_artifact.py`, republish the artifact to the same URL, and rerun `substack_export.py` so the export matches. Rebuild `content/weekly/` too when the change touches the title, description or any row, and when a row is swapped, write its gist and rerun `publish_gists.py` (step 3) before republishing. Reply to the comment once the change is live.

### 7. Publish on aibytes.io/weekly (before the Substack send)

Own-site publish lands **before** the email send (AIB-105j). The issue's home on the app domain is `https://aibytes.io/weekly/issue-{num}`; that URL is `ISSUE_URL` for social posts and any "read the full issue" link. The Substack post URL is secondary once it exists.

1. Upsert `content/weekly/index.json` (create the file if missing; schema in `docs/specs/AIB-105j-weekly-publish.md`). Put this issue first in `issues[]`:

```json
{
  "number": {num},
  "slug": "issue-{num}",
  "title": "{EMAIL_SUBJECT with any aiBytes_ #N prefix already absent}",
  "description": "{EMAIL_DESCRIPTION}",
  "published_on": "{issue_date as YYYY-MM-DD}",
  "source": "newsletter/issues/{yyyy}/week-{week_num}-Issue-{num}/aiBytes-issue-{num}.html",
  "path": "weekly/issues/issue-{num}.json"
}
```

   Keep every older entry. `slug` is always `issue-{num}`. Then rebuild the Ledger issue JSON (AI News / Products / Repos / HN only; intro and X sections skipped for now):

```bash
python3 packages/feed-schema/build_weekly_issues.py
python3 packages/feed-schema/validate.py
```

2. Tell the publisher that merging the issue PR (which must include `content/weekly/index.json` and the issue HTML) deploys the page via GitHub Pages. The gists are already live from step 3, so the email's row links work whatever happens to the issue PR; this PR is for the weekly page. Do not paste into Substack until that URL is live, or until they explicitly choose to send first.

3. Hand them `ISSUE_URL=https://aibytes.io/weekly/issue-{num}` for social and for any follow-up skill run.

### 8. Verify

Open both generated files and check: no `{{` tokens remain, every link came from the data, sections with no data were removed cleanly (including their `sec-head`), the hex issue number matches the decimal one, the title/description are filled in both files, and the export's counts (printed by the script and shown in its after-paste steps) match the issue's table of contents.

Check the X sections with `python3 .claude/skills/proj-generate-prompt-x-items/scripts/x_items.py verify --date <snapshot date> --issue <issue.html> --substack <export.html> --issue-slug issue-{num}`, adding `--section viral` when the issue has no Official Announcements card. It fails if any shortlisted post is missing, retyped, or out of order in either file; fix it by pasting the render output into the issue again, never by editing the post, then rerun the export script. Never hand-edit the export page. Then check by eye that no story in Official Announcements also appears in AI News, and that the section numbers run without a gap.

Then check the links specifically: every gist title href is `aibytes.io/gists/<slug>` with the three UTM tags and nothing else; every source link (article, launch, repo, thread, post, profile) is clean - no `ref`, no `utm_*`; a row whose gist failed keeps the source as the title href; no launch name still points at a `producthunt.com/r/` redirect; and the quote block has no attribution line. Strip the template's fill-in comments from the issue before saving; the export script drops them on its own.

Check the table of contents: one row per section actually present, in the same order as the issue, each count matching the rows that section really has, and no row for a section that was left out.

Finally read the title, the description, and the intro's hook and storyline back to back. The description must share no item with either of the others; if it does, rewrite the description, since it is the one that has to earn its space. The title and the intro may overlap freely - one is deciding whether to open, the other is deciding where to start reading.
