---
paths:
  - "packages/gists/**"
  - ".claude/skills/write-gists/**"
  - "tests/test_gists.py"
  - "tests/test_gists_add.py"
  - ".claude/skills/proj-add-gist/**"
---

# The gists step

`packages/gists` turns a built edition (or a weekly `items.json`) into gist
files under `content/gists/`. It is the only writer of that tree, through
`build` and, for one story at a time, `add`. Specs:
`docs/specs/AIB-145y-gist-generate.md` and
`docs/specs/AIB-145y-newsletter-gist-links.md`. Caps and keys live in
`packages/feed-schema/gist_contract.py`; import them, do not restate them.

## The split with Claude

The script owns every fact: slug, title, URLs, tags, image, stats, links,
appearances, timestamps, and whether the gist is `full`, `brief` or `preview`.
**Claude writes only `lede` and `sections`.** Voice and structure live in
`.claude/skills/write-gists/SKILL.md`, not in a string literal. Claude may
lower `depth` from `full` to `brief`; never raise it.

Weekly X posts and Official Announcements are `preview` gists copied from the
snapshot. They have no Claude step.

## Cache stays off the published tree

Fetched article text, READMEs and comments are other people's writing. They
go to `.cache/gists/<date-or-issue>/`, which is git-ignored. The runner stages
only `content/` and `newsletter/data/`, so this folder cannot be swept up.
Skill scripts and tests must accept `--cache-root` (and `--content-root`)
rather than assuming a path inside the repo.

## Failure never costs an edition

One bad gist is dropped and its item ships without `gist`; the rest are
written. If the step fails as a whole, nothing under `content/gists/` changes
and the edition still publishes. Slack carries a warning. The runner's tests
cover this; do not make a gist error fatal to `run.py`.

Nothing is written until the whole tree, with every change applied, passes
`validate.py` — checked on a copy first, the way `hide.py` and curate check
before they write.

## Repeats are not rewritten

The source page's normalised URL is the key in `content/gists/index.json`. A
Product Hunt launch is the exception: every launch of a product shares one
page, so its key is the page plus `#` and Product Hunt's launch id, which the
gist also stores as `launch_id` (AIB-180j). Don't key on the slug: Product
Hunt renames it. Launch gists from before that keep their plain key and are
matched by `launch_id`. An item gets a snapshot post's id only when the post's
name or slug matches it, even if it is the only post on the page. A
repeat is never fetched and never shown to Claude. `build` appends the
appearance, refreshes stats, may set `front_page`, and bumps `updated_at`.
A slug never changes once it is in the index.

In a daily edition, an item that already names its gist is not a repeat: `draft`
leaves it out, so running a date again only does what is missing, and a gist
that failed is tried again (AIB-168j). `draft --item ID` writes one item's gist
again: new prose, tags and `updated_at`, everything else kept. A full gist is
never replaced by a brief one because its source could not be read that day.

## One story by hand: `gists.py add`

The unit of change is one item (AIB-168j). `add` puts an item and its gist into
the latest published edition, or `--date`, and moves everything that must agree
with them: counts, the index total, the gist index, `manual.json` and the
figure. No other item changes, except the ranks below it. Never hand-edit those
files; to correct an item, run `add` again with the same id. It checks a copy
first and puts both `content/` and `apps/web/public/gist-images/` back if a
write fails. The routine around it is `/proj-add-gist`.

A weekly X post whose URL another gist lists as a `source` link reuses that
gist instead of getting a preview of its own (`gist_contract.linked_sources`,
Issue 21: @build's Cursor post and `hn-cursor-becomes-grok-build`). The X
renderer resolves the post's Gist link the same way.

Weekly appearances use `issue_slug` and may land before the issue JSON
exists; `_items_agree` allows that gap for that issue only.

## Fetch logic stays in fetchers

Article text, HN threads, GitHub repos and Product Hunt launch comments are
functions in `packages/fetchers`. The gists package arranges them. Do not
reimplement a fetch inside `aibytes_gists` or the skill.

## Weekly `--issue`

`gists draft|build --issue issue-N` reads `.cache/gists/issue-N/items.json`.
Missing `items.json` is fatal. A failed gist drops that row only. Item ids
come from `packages/feed-schema/item_id.py` so the weekly builder cannot
drift.

Weekly gists are published before the issue: the newsletter skill runs
`publish_gists.py`, which calls `draft` and `build` on a fresh `origin/main`
in a temporary worktree and merges a `content/gists/`-only PR. Keep `build`
deterministic apart from its timestamps (`updated_at`, `stats_as_of`,
`generated_at`): the script treats a timestamp-only diff as "already
published", so a rerun opens no PR.
