# Spec: incremental gists and item-scoped edition runs

- **Ticket:** AIB-168j
- **Status:** draft, for the publisher's review
- **Follows:** AIB-167e (the hand-written "Cursor becomes Grok Build" gist),
  `docs/decisions/product/AIB-167e-gist-figure.md`
- **Touches:** `packages/gists`, `packages/curate`, `packages/runner`,
  `packages/feed-schema`, `.github/workflows/edition.yml`,
  `.claude/skills/proj-add-gist/`, `.claude/rules/`

## Objective

Adding one gist to an edition should change that item and nothing else. A
later run of the daily pipeline should not undo the change or rewrite the rest
of the edition.

**Who it is for:** the publisher, who sometimes wants a story in today's
edition that the snapshots missed. Also the daily runner, which today has no
idea a person touched the edition.

**What goes wrong today (AIB-167e):**

1. There is no command for "add this one item and its gist". It took scratchpad
   scripts (`add_item.py`), a hand-edited `gists/index.json`, and a rebase onto
   the runner's commit.
2. `run.py` rebuilds a date from scratch every time. `curate build` writes the
   edition from the snapshots and Claude's summaries alone, so a re-run or a
   late scheduled run on a date that has already been published:
   - drops a hand-added item. Its gist then has an appearance that no edition
     carries, `validate.py` fails, and the run pushes nothing, with a Slack
     failure;
   - rewrites every item's summary and rank, because Claude writes them again.
3. The edition cron runs 8 to 13 hours late in practice. A hand edit made in
   the morning therefore races the scheduled run for the same date.

**The rule this spec sets:** *the unit of change is one item.* That means its
edition entry, its gist file, its `gists/index.json` entry, the edition's
`counts`, and the `index.json` total. A run never rewrites an item it did not
change. Every write is checked on a copy first and lands entirely or not at
all.

### User stories and acceptance

**S1. Add one gist to a published edition.**
As the publisher, I run
`gists.py add --date D --item item.json --gist gist.json [--figure img.jpg]`
and the item and its gist appear in edition D.
- The item goes at the top of its category. Every published item ranked at or
  below that position moves down by one, and no other field of any other item
  changes (byte-for-byte, apart from `rank`).
- `counts[category]` goes up by one, and the edition's `total` in `index.json`
  goes up by one.
- The gist file is written, and its `gists/index.json` entry is added and kept
  sorted by slug.
- The command prints the planned diff and writes nothing when given
  `--dry-run`.

**S2. Re-add or correct the same item.**
Running `add` again with the same item id replaces that item in place. Its rank
is kept unless `--rank` is given. Running it with the same source key updates
the existing gist, and the slug never changes. Running the same command twice
gives an identical tree apart from `updated_at`.

**S3. Nothing half-written.**
If the resulting tree fails `validate.py`, or any input is invalid, the command
exits non-zero and the content tree is byte-identical to before.

**S4. A figure in one flag.**
`--figure path --alt TEXT` copies the image to
`apps/web/public/gist-images/<slug>.<ext>` and sets
`figure = {url: https://aibytes.io/gist-images/<slug>.<ext>, alt}`. If the item
has no image, it also sets the item's and the gist's `image` to that URL as a
`thumbnail`, which feeds the large share card (AIB-167e D1).

**S5. The runner leaves a published date alone.**
`run.py --date D` for a date that already has a published edition exits 0
without changing anything. The Slack message reads "already published, skipped"
and no failure is reported. This means a late scheduled run after a manual
change, or a duplicate dispatch, does nothing.

**S6. Re-runs are explicit and narrow.**
- `run.py --date D --refresh` fetches again and adds only items that are not
  yet in the edition: Claude summarises those and gists those, and every
  published item is kept exactly as it is.
- `run.py --date D --item ID` redoes one item's summary and gist and nothing
  else.
- `run.py --date D --force` is the old full rebuild. Hand-added items still
  survive it (S7).

**S7. Hand-added items survive every rebuild.**
`gists.py add` records the item in `content/manual.json`. `curate build`
carries every manual item for D into any rebuild, with its rank position and
`gist`, the same way `hidden.json` carries hides forward today.

**S8. A repeatable skill.**
`/proj-add-gist <url> [image] [--date D]` runs the AIB-167e flow end to end. It
stops for the publisher's approval before anything is written to `content/`.

## Design

### `gists.py add` (packages/gists, new `aibytes_gists/add.py`)

```
gists.py add --date D --item item.json --gist gist.json
             [--figure IMG --alt TEXT] [--rank top|N] [--dry-run]
             [--content-root content] [--public-root apps/web/public]
```

- **Inputs.**
  - `item.json` is one edition item. Its id is derived with
    `feed-schema/item_id.py` when left out.
  - `gist.json` is a whole gist. `add` sets these fields itself and ignores
    what the file says: `slug` (taken from the index when the source key is
    already there), `appearances` (appended), `created_at` (kept when present),
    `updated_at`, and `figure.url`.
- **Refuses** when edition D is not published yet. This is the v1 behaviour;
  see open question Q2.
- **Checks on a copy.** It writes the whole changed tree to a temporary copy
  of `content/`, runs `validate_content_root` on it, and copies the changed
  files back only after it passes. This is the same pattern as `hide.py` and
  `gists build`.
- **Figure.** Accepts `.jpg`, `.png` and `.webp` up to 200 KB. A larger file is
  refused with the `sips` command that would shrink it. The command does no
  re-encoding of its own, so it needs no new Python dependency and its output
  is deterministic.
- **Writes** these files:
  - `editions/D.json`
  - `index.json`, changing that date's `total` only (`generated_at` is left
    alone, as `hide.py` does)
  - `gists/<slug>.json`
  - `gists/index.json`
  - `manual.json`
  - the figure

### `content/manual.json` (packages/feed-schema)

```json
{
  "schema_version": 1,
  "manual": [
    {"id": "hn-cursor-becomes-grok-build-2026-12-01",
     "edition_date": "2026-12-01",
     "added_at": "2026-12-01T08:45:00Z",
     "item": { "...the item as published, minus rank..." }}
  ]
}
```

- Adding this file is additive: it is a new file at the root of `content/`,
  and no existing field changes. The extension never reads it, just as it
  never reads `hidden.json`.
- It needs a new `manual.schema.json`, and `validate.py` checks it. Every
  logged id must be present in its edition, and an item marked `manual` in the
  log must exist there.
- The AIB-167e Grok Build item is back-filled into it.

### Curate: build merges (packages/curate)

`curate build --date D` now reads the published `editions/D.json` when it
exists:

| Mode | Existing items | New snapshot items | Manual items |
|---|---|---|---|
| default (`--merge`, new default) | kept verbatim, including summary, tags, rank and `gist` | summarised and appended; ranked among themselves after the current last rank | kept |
| `--item ID` | only ID is replaced (new summary, same rank) | ignored | kept |
| `--fresh` (what `--force` uses) | rebuilt as today | rebuilt as today | carried in at the top of their category |

- `curate draft` gets the same switch, so Claude is asked only about new items,
  or about the single item.
- `hidden.json` keeps working as it does now.
- `rank` stays 1..N in every mode.

### Runner (packages/runner, edition.yml)

- **Before fetching**, the runner checks for a published edition. If
  `content/editions/D.json` is on `origin/main` after the sync step and none of
  `--refresh`, `--item` or `--force` is given, the run exits 0 with a skipped
  Slack line.
- **New flags:** `--refresh`, `--item ID` and `--force`, passed through to
  curate and gists. The gists step only drafts items without a `gist`, and
  `--item` limits the draft to that one id.
- **`edition.yml` `workflow_dispatch`** gains a `mode` choice input (`skip`, the
  default, plus `refresh` and `force`) and an `item` string input. The
  scheduled cron run always uses `skip`.

### Skill `/proj-add-gist` (.claude/skills/proj-add-gist/)

The steps in `SKILL.md`:

1. Create the LongClaw ticket with a numbered checklist, then the topic branch.
2. Research the source, its HN threads, TechCrunch coverage, the official
   announcement and the community reaction, using `packages/fetchers` where a
   fetcher exists.
3. Draft `item.json` and `gist.json` in the write-gists voice and caps.
4. Run `gists.py add --dry-run`.
5. Preview the gist on the dev server, then stop for the publisher's approval.
6. Run `gists.py add`.
7. Commit, open the PR and squash-merge it.
8. Check the live URL and its `og:image`.

`scripts/` holds the mechanical parts: `make_item.py` builds `item.json` from a
URL and HN id, and `check_live.py` checks the live page's status code and meta
tags. Both take `--content-root`.

## Tech stack

- Python 3.8 with the standard library only, matching the iMac and
  `tests.yml`.
- The JSON Schema files in `packages/feed-schema`.
- GitHub Actions YAML.
- No new dependencies.

## Commands

```bash
# The new command
python3 packages/gists/gists.py add --date 2026-12-01 \
  --item .cache/gists/add/item.json --gist .cache/gists/add/gist.json \
  --figure ~/Downloads/shot.jpg --alt "..." --dry-run

# Runner modes
python3 packages/runner/run.py --date 2026-12-01                       # skips if published
python3 packages/runner/run.py --date 2026-12-01 --refresh --no-push   # new items only
python3 packages/runner/run.py --date 2026-12-01 --item ID --no-push   # one item
python3 packages/runner/run.py --date 2026-12-01 --force --no-push     # full rebuild

# Gates
python3 packages/feed-schema/validate.py
AIBYTES_SKIP_LIVE=1 python3 -m unittest discover -s tests -v
npm test -w @aibytes/web
```

## Project structure

```
packages/gists/aibytes_gists/add.py          the add command (new)
packages/gists/aibytes_gists/cli.py          `add` subcommand
packages/curate/aibytes_curate/merge.py      merge/item/fresh over a published edition (new)
packages/curate/aibytes_curate/cli.py        --merge (default), --item, --fresh
packages/runner/aibytes_runner/cli.py        skip-if-published, --refresh/--item/--force
packages/feed-schema/manual.schema.json      new; validate.py checks it
content/manual.json                          new; Grok Build item back-filled
.github/workflows/edition.yml                mode + item inputs
.claude/skills/proj-add-gist/                SKILL.md + scripts/
tests/test_gists_add.py, test_curate_merge.py, test_runner.py (extended),
tests/test_proj_add_gist.py, tests/test_feed_schema.py (manual.json)
```

## Code style

Follow the existing packages. That means pure functions over documents, one
`write` at the end, errors that say what was left unchanged, and contract
constants imported from `feed-schema`, never restated.

```python
def add(content_root, date, item, gist, figure=None, rank="top", dry_run=False):
    """Insert or replace one item and its gist in a published edition.

    Everything is applied to a copy of the tree and validated there; the real
    tree is written only when the copy passes, so a refusal changes nothing.
    """
    plan = _plan(content_root, date, item, gist, figure, rank)
    with tempfile.TemporaryDirectory() as tmp:
        staged = _stage(content_root, plan, pathlib.Path(tmp))
        contract.validate_content_root(staged)  # raises: nothing written
        if dry_run:
            return plan.diff()
        _commit(content_root, staged, plan.paths)
    return plan.summary()
```

## Testing strategy

- **Framework:** stdlib `unittest`, with every test running on a temporary
  copy of a fixture content tree (`--content-root`). No live calls.
- **`gists add`:**
  - insert at the top of its category, with ranks shifted and every other byte
    unchanged;
  - replace by id;
  - re-add by source key, keeping the slug;
  - counts and total;
  - `manual.json` written;
  - a figure that is copied and sized, and one that is too big and refused;
  - an invalid gist leaves the tree byte-identical;
  - `--dry-run` writes nothing;
  - running twice is a no-op apart from timestamps;
  - an edition that is not published yet is refused.
- **Curate merge:**
  - existing summaries and ranks are kept;
  - new items are appended after the last rank;
  - `--item` changes one item;
  - `--fresh` keeps manual and hidden items;
  - ranks stay 1..N.
- **Runner:** a published date is skipped and nothing runs after sync; each
  flag is passed through to curate and gists; a duplicate run is a no-op. These
  use the existing fake `claude` and fake git.
- **Contract:** a valid `manual.json` passes; an orphan entry fails; the schema
  and `validate.py` agree.
- **Skill:** the scripts are covered offline in `tests/test_proj_add_gist.py`.
- **Gate:** the full suite and `validate.py` pass on every commit.

## Boundaries

- **Always:**
  - validate on a copy before writing;
  - keep `content/` changes additive;
  - keep a slug once it is published;
  - stage only `content/` and `newsletter/data/` in the runner;
  - make one commit per task on this branch, and one squash-merged PR.
- **Ask first:**
  - any change to an existing field in `content/`;
  - changing the cron schedule;
  - any new Python dependency (for example Pillow for re-encoding);
  - letting `add` create an edition that does not exist.
- **Never:**
  - make a gist failure fatal to `run.py`;
  - let the runner push from a branch other than `main`;
  - put fetched third-party text under `content/`;
  - reference aiBytes-hub.

## Success criteria

1. With the Grok Build item in `manual.json`:
   - `run.py --date 2026-12-01 --skip-fetch --no-push` is a no-op;
   - `--force --no-push` rebuilds and keeps that item and its gist;
   - `validate.py` passes after both.
2. Re-creating AIB-167e with `gists.py add` reproduces today's
   `editions/2026-12-01.json` and the gist files byte-for-byte, apart from
   `updated_at`.
3. A failing `add` leaves `git status` clean.
4. A dispatched or scheduled run on an already-published date shows
   "skipped" in Slack and pushes nothing.
5. `/proj-add-gist` takes a URL to a merged PR and a live, checked gist, with
   exactly one approval stop.
6. All tests pass, and `.claude/rules/gists.md` and `feed-schema.md` describe
   `gists.py add` and the one-item rule.

## Open questions

- **Q1. Should a scheduled run on a published date skip, or refresh?**
  - *Skip* (proposed) is the safest, but stories posted later in the day only
    get in through a manual `--refresh`.
  - *Refresh* picks them up automatically, at the cost of appending items
    after people have already seen the edition.
- **Q2. Should `add` work before the date's edition exists?**
  - Proposed: refuse in v1.
  - The alternative is to queue the item in `manual.json` alone and let the
    run's merge insert it and build its gist. That is nicer, but the gist
    would publish later than the item.
- **Q3. Where should new items go in a `--refresh`?**
  - Proposed: after the current last rank, so nothing the reader has seen
    moves.
  - The alternative is to merge them into the full ranking, which renumbers
    existing items.
- **Q4. `manual.json` or a field on each item?**
  - A `"manual": true` field on the item is simpler to read, but it widens the
    item schema that the shipped extension reads.
  - A separate file keeps the item schema untouched. It is proposed.
