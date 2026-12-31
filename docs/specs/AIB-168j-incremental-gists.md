# Spec: incremental gists and item-scoped edition runs

- **Ticket:** AIB-168j
- **Status:** open questions answered by the publisher on 31 Dec 2026 (see
  Decisions); plan approved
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
change, and never drops a published item. Every write is checked on a copy
first and lands entirely or not at all.

### User stories and acceptance

**S1. Add one gist to the latest edition.**
As the publisher, I run
`gists.py add --item item.json --gist gist.json [--figure img.jpg]`
and the item and its gist appear in the latest published edition: the newest
date in `index.json`. `--date D` overrides that, and is refused when D has no
edition.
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
exits non-zero. The same goes for a write that fails part-way. In each case
`content/` and the figures folder are byte-identical to before.

**S4. A figure in one flag.**
`--figure path --alt TEXT` copies the image to
`apps/web/public/gist-images/<slug>.<ext>` and sets
`figure = {url: https://aibytes.io/gist-images/<slug>.<ext>, alt}`. If the item
has no image, it also sets the item's and the gist's `image` to that URL as a
`thumbnail`, which feeds the large share card (AIB-167e D1).

**S5. Every run on a published date is a merge.**
`run.py --date D`, scheduled or by hand, on a date that already has an edition
fetches again and adds only the items that are not in it yet.
- Every published item stays exactly as it is: summary, tags, signals, rank,
  `gist` and `hidden`. This holds even when the item is no longer in the new
  snapshots.
- A new item goes at the end: it takes the next rank after the current last
  one, which also makes it the last item in its category. No existing rank
  moves.
- With nothing new, nothing to repair and every item's gist written, `content/`
  is byte-identical, Claude is not called, and Slack says "nothing new".
- Running it any number of times loses nothing and duplicates nothing.

**S6. Redo one item.**
`run.py --date D --item ID` rewrites one item's summary, tags and gist prose
from the day's saved snapshots, and touches nothing else. Its id, rank, gist
slug, appearances and `created_at` stay.
- The item is found in the snapshots by source page or link, as in the merge,
  because a retitled story gets a different id.
- A refresh replaces the snapshots, so a published story may no longer be in
  them. The run then stops before calling Claude and writes nothing. The error
  says so, and says to correct the item with `gists.py add` and the same id,
  which needs no snapshot. A hand-added item gets the same answer. The error
  adds that this records the item as hand-added, so later edits to it also use
  `gists.py add`.

**S7. Hand-added items and gists are permanent.**
- `gists.py add` records the item in `content/manual.json`. A build merges
  published items, manual items and new snapshot items, so a hand-added item
  comes back even if the edition file has to be rebuilt from nothing.
- No run deletes a gist file, changes its slug or removes an appearance, so
  its URL keeps working. Hiding (`hide.py`) stays the only way to take one
  down.

**S8. A repeatable skill.**
`/proj-add-gist <url> [image] [--date D]` runs the AIB-167e flow end to end,
into the latest edition by default. It stops for the publisher's approval before
anything is written to `content/`.

## Design

### `gists.py add` (packages/gists, new `aibytes_gists/add.py`)

```
gists.py add --item item.json --gist gist.json [--date D]
             [--figure IMG --alt TEXT] [--rank top|N] [--dry-run]
             [--content-root content] [--public-root apps/web/public]
```

- **Date.** The newest edition in `index.json`, unless `--date` is given. The
  command does not run git, so the skill updates from `origin/main` first.
- **Inputs.**
  - `item.json` is one edition item. Its id is derived with
    `feed-schema/item_id.py` when left out.
  - `gist.json` is a whole gist. `add` sets these fields itself and ignores
    what the file says: `slug` (taken from the index when the source key is
    already there), `appearances` (appended), `created_at` (kept when present),
    `updated_at`, and `figure.url`.
- **Refuses** an explicit `--date` with no published edition, and a link the
  edition already carries under another source, because the merge treats those
  as one story and could not put the second one back.
- **Checks on a copy, then writes with rollback.** It stages both roots,
  `content/` and `apps/web/public/gist-images/`, in a temporary directory, and
  runs `validate_content_root` there plus a check that the figure file exists.
  Only then does it write to the real tree:
  - it keeps the original bytes of every file it will change, and notes which
    ones are new;
  - it writes the figure first and the JSON after, so no edition ever names an
    image that is missing;
  - if any write fails, it restores the originals, deletes the files it
    created, and exits non-zero. If a restore also fails, it lists the files
    left changed.
  - A killed process cannot roll back; `git status` shows what it left.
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

When `editions/D.json` exists, `draft` and `build` work from it:

| Mode | Published items | New snapshot items | Manual items |
|---|---|---|---|
| default | kept verbatim | summarised, ranked among themselves, numbered on from the last rank | kept; put back at the top of their category if missing |
| `--item ID` | only ID gets a new summary and tags | ignored | kept |

With no published edition, a build works as it does today, plus any manual
items for D. There is no full-rebuild mode: it is the one thing that could lose
items.

- **"Already published"** means the same `source_key(source_url)`, or the same
  `dedup_key(url)`, as an item in the edition. Ids are not enough: they come
  from titles, which HN and TechCrunch edit. A genuinely new item whose id is
  taken gets the next free suffix.
- Manual items join the published ones before new items are matched, so a
  snapshot story that is also a missing manual item is put back as the manual
  item, not added as a new one.
- `curate draft` asks Claude only about the new items, or the single item.
- `hidden.json` keeps working as it does now.
- `rank` stays 1..N in every mode.

### Runner (packages/runner, edition.yml)

- **What `draft` reports:** new items, and repairs, which are manual items for D
  that the edition is missing. The runner decides from both:

  | New items | Repairs | Summaries (Claude) | Build |
  |---|---|---|---|
  | yes | any | runs | runs |
  | none | yes | skipped | runs with no summaries, and puts the items back |
  | none | none | skipped | skipped |

- The gists step runs whenever a published item has no gist, so one that failed
  earlier is retried. The refreshed snapshots may still be committed.
- **Gists step:** drafts only items with no `gist`. Today it treats every item
  whose gist exists as a repeat and rewrites that gist's stats and
  `updated_at`, so a second run would touch the whole edition.
- **`--item ID`** passes through to curate and gists, and implies
  `--skip-fetch`. `edition.yml` gains an `item` input.
- **Clean start.** The edition commit must hold only what the run wrote, because
  `git commit` takes everything already staged and undoing it would then lose
  someone's work.
  - A run that will push refuses, before sync, if anything is staged, or if
    `content/` or `newsletter/data/` has local edits or untracked files. It
    names them, changes nothing, and reports the failure. Unstaged edits
    elsewhere are fine.
  - `step_publish` checks again that nothing is staged just before its own
    `git add`, in case something was staged during the run.
  - A run that started clean and then fails stashes its own leftovers in those
    two paths (`git stash push --include-untracked -- content newsletter/data`)
    and names the stash in the log and in Slack. Otherwise every failed run
    would block the next one. If someone staged anything during the run, it
    stashes nothing: a stash by path would take their edit too. It leaves the
    index and every file as they are, and says what to clear by hand. After the
    edition commit nothing left in the checkout is the run's, so a failed push
    never stashes, and it leaves its commit in place if something is staged. A stash that fails is reported and leaves the
    files in place.
  - `--no-push` runs skip all of this, and leave git alone as they do today.
- **Push race.** A hand-added gist can merge while a run is in progress, and
  both change the same edition file.
  - `step_publish` records `HEAD` before it commits. After a successful rebase
    it runs `validate.py` again before the second push: two edits can merge
    cleanly as text and still leave wrong counts or ranks.
  - If the rebase conflicts, that check fails, or the second push is rejected,
    the run aborts any rebase, logs the edition commit's sha, and undoes only
    its own commit with `git reset --keep <recorded HEAD>`. It pushes nothing
    and reports the failure.
  - The checkout is then where it was before the commit, so the next run's
    fast-forward sync works and the run merges onto the new `main`. `--keep`
    refuses rather than overwrite someone's uncommitted edits; the failure
    message then says how to recover by hand. On Actions each run has a fresh
    checkout anyway.
- The cron is unchanged: one run a day, for that day's date. A refresh
  therefore happens on a repeat, late or manual run; this adds no extra runs.

### Skill `/proj-add-gist` (.claude/skills/proj-add-gist/)

The steps in `SKILL.md`:

1. Create the LongClaw ticket with a numbered checklist, then the topic branch.
2. Research the source, its HN threads, TechCrunch coverage, the official
   announcement and the community reaction, using `packages/fetchers` where a
   fetcher exists.
3. Draft `item.json` and `gist.json` in the write-gists voice and caps.
4. Update from `origin/main` and run `gists.py add --dry-run`.
5. Preview the gist on the dev server, from a throwaway worktree, then stop for
   the publisher's approval. A no leaves the checkout as it was.
6. Update from `origin/main` again and run `gists.py add`, so an edition
   published during the review is the one that gets the item.
7. Commit, open the PR and squash-merge it. If a newer edition or a refresh
   lands first, reset the branch to `origin/main` and repeat step 6.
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
python3 packages/gists/gists.py add \
  --item .cache/gists/add/item.json --gist .cache/gists/add/gist.json \
  --figure ~/Downloads/shot.jpg --alt "..." --dry-run

# Runner
python3 packages/runner/run.py --date 2026-12-01 --no-push             # merge in new items
python3 packages/runner/run.py --date 2026-12-01 --item ID --no-push   # redo one item

# Gates
python3 packages/feed-schema/validate.py
AIBYTES_SKIP_LIVE=1 python3 -m unittest discover -s tests -v
npm test -w @aibytes/web
```

## Project structure

```
packages/gists/aibytes_gists/add.py          the add command (new)
packages/gists/aibytes_gists/cli.py          `add` subcommand
packages/curate/aibytes_curate/merge.py      merge over a published edition (new)
packages/curate/aibytes_curate/cli.py        merge by default, --item
packages/runner/aibytes_runner/cli.py        nothing-new path, --item, push race
packages/feed-schema/manual.schema.json      new; validate.py checks it
content/manual.json                          new; Grok Build item back-filled
.github/workflows/edition.yml                item input
.claude/skills/proj-add-gist/                SKILL.md + scripts/
tests/test_gists_add.py, test_curate_merge.py, test_runner.py (extended),
tests/test_proj_add_gist.py, tests/test_feed_schema.py (manual.json)
```

## Code style

Follow the existing packages. That means pure functions over documents, one
`write` at the end, errors that say what was left unchanged, and contract
constants imported from `feed-schema`, never restated.

```python
def add(content_root, public_root, date, item, gist, figure=None, rank="top", dry_run=False):
    """Insert or replace one item and its gist in a published edition.

    Everything is applied to a copy of the tree and validated there; the real
    tree is written only when the copy passes, so a refusal changes nothing.
    """
    plan = _plan(content_root, public_root, date, item, gist, figure, rank)
    with tempfile.TemporaryDirectory() as tmp:
        staged = _stage(content_root, public_root, plan, pathlib.Path(tmp))
        contract.validate_content_root(staged)  # raises: nothing written
        if dry_run:
            return plan.diff()
        _commit(staged, plan.paths)  # restores both roots if a write fails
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
  - a figure copy, and a late JSON write, made to fail: both roots match their
    originals;
  - `--dry-run` writes nothing;
  - running twice is a no-op apart from timestamps;
  - the latest edition is the default date, and a date with no edition is
    refused.
- **Curate merge:**
  - published items are byte-identical after a merge, including ones missing
    from the new snapshots;
  - new items are numbered on from the last rank, and ranks stay 1..N;
  - a story whose title, id or source changed is not added twice;
  - `--item` changes one item;
  - a manual item missing from the edition is put back with no new items, also
    when a snapshot story has the same link; a hidden one stays hidden;
  - `--item` after a refresh that dropped the story writes nothing and names the
    recovery.
- **Runner:** a second run with the same snapshots changes nothing in
  `content/` and never calls Claude; a run with one new item writes one item
  and one gist; a repair runs build without Claude; `--item` is passed
  through. These use the existing fake `claude`. The push race uses real
  temporary git repos: a conflicting push, then a second full run in the same
  checkout that syncs and publishes; and a rebase that merges cleanly into an
  invalid tree, which is not pushed. The clean start uses them too: with a
  staged edit outside the publish paths, or a local edit inside them, the staged
  diff and file bytes are unchanged and nothing is fetched, committed or pushed;
  after a failed run, the next one starts.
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
  - drop a published item, or delete a gist file, in any run;
  - put fetched third-party text under `content/`;
  - reference aiBytes-hub.

## Success criteria

1. On 2026-12-01, `run.py --skip-fetch --no-push` run twice keeps every
   published item, including the hand-added Grok Build one, unchanged. The
   second run changes nothing, and `validate.py` passes after both.
2. Re-creating AIB-167e with `gists.py add` reproduces today's
   `editions/2026-12-01.json` and the gist files byte-for-byte, apart from
   `updated_at`.
3. A failing `add` leaves `git status` clean.
4. A repeat run that finds new stories adds them at the end of their
   categories; one that finds none says "nothing new" in Slack.
5. `/proj-add-gist` takes a URL to a merged PR and a live, checked gist, with
   exactly one approval stop.
6. All tests pass, and `.claude/rules/gists.md` and `feed-schema.md` describe
   `gists.py add` and the one-item rule.

## Decisions (publisher, 31 Dec 2026)

- **Q1. A run on a published date refreshes it.** It merges, so nothing is lost
  however often it runs, and gists stay reachable by URL. This replaces the
  draft's "skip", and removes `--refresh` and `--force`: merging is now the only
  behaviour.
- **Q2. An ad hoc link goes into the latest existing edition.** There is always
  one, so nothing is queued.
- **Q3. New items from a refresh go at the end of their category.**
- **Q4. Hand-added items are recorded in `content/manual.json`,** which the
  merge also reads.

A hand-added item still goes to the top of its category (S1), as in AIB-167e:
the publisher chose it. Q3 covers items a refresh finds.
