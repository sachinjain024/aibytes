# Task list: AIB-168j

Plan: `docs/plans/AIB-168j-plan.md`. Spec: `docs/specs/AIB-168j-incremental-gists.md`.
Every task also passes the full suite and `validate.py` before its commit.

## 3. `gists.py add`

### 3.1 `content/manual.json` and its contract
- [x] `manual.schema.json`, a `feed.d.ts` type and a `validate.py` check: every
      entry's item exists in its edition. A missing file is valid.
- [x] The Grok Build item (2026-12-01) is back-filled.
- [x] Tests: valid, orphan entry, malformed, missing file.
- Files: `packages/feed-schema/`, `content/manual.json`, `tests/test_feed_schema.py`

### 3.2 Add or replace one item and its gist
- [ ] Goes into the newest edition by default; an explicit date with no edition
      is refused.
- [ ] A new item goes to the top of its category and later ranks move down one;
      no other byte of any other item changes.
- [ ] The same id is replaced in place with its rank kept; the same source
      reuses its gist and slug.
- [ ] Updates counts, the index total, the gist index and `manual.json`.
- [ ] Checked on a copy; a rejected add, or a write that fails part-way, leaves
      the tree byte-identical (test injects a late failure).
      `--dry-run` writes nothing. A second identical run changes only
      `updated_at`.
- Files: `packages/gists/aibytes_gists/add.py`, `cli.py`, `tests/test_gists_add.py`

### 3.3 `--figure`
- [ ] Copies a jpg, png or webp of up to 200 KB to `gist-images/<slug>.<ext>`,
      and sets the figure and, if the item has none, its image.
- [ ] The figure is staged with the JSON and written first. A failed figure copy
      or later JSON write restores `content/` and `gist-images/` alike.
- [ ] A larger file is refused with the `sips` command that shrinks it.
- [ ] Re-creating AIB-167e on a copy matches the published files, apart from
      `updated_at`.

**Checkpoint:** rehearse an add on a copy of `content/` and view it on the dev server.

## 4. Runs merge

### 4.1 Curate merges into a published edition
- [ ] `draft` asks only about new items; `build` keeps published items
      byte-identical and numbers new ones on from the last rank.
- [ ] A story with a changed title, or seen from a second source, is not added twice.
- [ ] `draft` reports missing manual items as repairs, and `build` puts them back
      with no summaries file. Tested with no new stories, and with a snapshot
      story that has the manual item's link. Hidden items stay hidden.
- [ ] A date with no edition builds exactly as today.
- Files: `packages/curate/aibytes_curate/merge.py`, `cli.py`, `tests/test_curate_merge.py`

### 4.2 The gists step leaves existing gists alone
- [ ] A daily draft skips items that already have a `gist`. An item whose gist
      failed earlier is tried again.
- [ ] A story from an earlier edition that is new to this one still gets its
      extra appearance.
- Files: `packages/gists/aibytes_gists/draft.py`, `tests/test_gists.py`

### 4.3 The runner handles a repeat run
- [ ] Repairs but nothing new: build runs, Claude is not called for summaries, and
      validation passes.
- [ ] Nothing new, no repairs and no gist missing: Claude is not called, `content/` is unchanged, and Slack says
      "nothing new".
- [ ] New items: Slack says how many were added.
- [ ] A stale `summaries.json` is removed before Claude runs.
- Files: `packages/runner/aibytes_runner/cli.py`, `notify.py`, `tests/test_runner.py`

### 4.4 `--item ID`
- [ ] Rewrites one item's summary, tags and gist prose from the saved snapshots.
      Id, rank, slug, appearances and `created_at` stay.
- [ ] The story is found by source page or link. After a refresh that dropped it,
      nothing is written, Claude is not called, and the error names
      `gists.py add` with the same id, and says it records the item as hand-added.
- [ ] An unknown id, or a hand-added one, is refused with what to run instead.
- [ ] `edition.yml` takes an `item` input.

### 4.5 A push that collides with a hand-added gist
- [ ] A pushing run refuses before sync when anything is staged, or when
      `content/` or `newsletter/data/` has local changes. The staged diff and
      file bytes are unchanged, and nothing is committed or pushed.
- [ ] Something staged during the run stops it before its `git add`.
- [ ] A run that fails after a clean start stashes only its own files, names the
      stash, and the next run starts. `--no-push` never stashes or refuses.
- [ ] On a rebase conflict the run aborts, undoes only its own commit, pushes
      nothing and reports it with the commit's sha.
- [ ] A second full run in the same checkout syncs, and keeps both the
      hand-added item and the new ones (real temporary git repos).
- [ ] After a clean rebase, `validate.py` runs before the second push; an invalid
      result is treated like a conflict.
- [ ] Uncommitted edits in the checkout are never overwritten.

**Checkpoint:** on a copy, run 2026-12-01 twice; the second run changes nothing.

## 5. `/proj-add-gist`

### 5.1 `SKILL.md`
- [ ] Ticket, research, draft, preview, one approval stop, add, PR, live check.
- [ ] Updates from `origin/main` right before writing, so it uses the latest edition.

### 5.2 Scripts and tests
- [ ] `make_item.py` and `check_live.py`, tested offline in
      `tests/test_proj_add_gist.py`.

## 6. Rules and docs
- [ ] `gists.md`, `feed-schema.md`, `curate.md` and `CLAUDE.md` describe
      `gists.py add`, `manual.json` and merging runs.

## 7. Ship
- [ ] Full Python and web suites and `validate.py` pass; PR reviewed and merged.
- [ ] One real repeat run on Actions adds or changes nothing it shouldn't.
