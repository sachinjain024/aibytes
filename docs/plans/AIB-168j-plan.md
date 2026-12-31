# Implementation Plan: AIB-168j, incremental gists

Status: **approved 31 Dec 2026**.
Spec: `docs/specs/AIB-168j-incremental-gists.md`.
Ticket: `.longclaw/tickets/AIB-168j/ticket.md`. Task list: `docs/plans/AIB-168j-todo.md`.
The ticket's checklist uses the same numbers.

## Overview

One branch (`AIB-168j-incremental-gists`), one commit per task, one
squash-merged PR.

| Phase | What works at the end |
|---|---|
| 3. `gists.py add` | A gist goes into the latest edition with one command |
| 4. Runs merge | Running a date again adds new stories and loses nothing |
| 5. `/proj-add-gist` | A link becomes a live gist, with one approval stop |
| 6-7. Rules and ship | Docs match, everything passes, the PR is merged |

## Order

```
3.1 manual.json ─┬─ 3.2 add ── 3.3 figure ─────────────┬─ 5.1 ── 5.2 ── 6 ── 7
                 └─ 4.1 merge ─┬─ 4.3 runner ── 4.5 ───┘
                    4.2 gists ─┘        └─ 4.4 --item
```

Checkpoints: after 3.3 and after 4.5, run the full suite and `validate.py`, and
rehearse on a copy of the real `content/`.

## Decisions

- **Merging is the only behaviour.** No skip, refresh or force modes.
- **Published items are copied, never rebuilt.** The merge starts from the
  edition file and appends, so no code path can drop an item.
- **Match by source page, then by link, not by id.** Ids come from titles, and a
  retitled story would otherwise appear twice.
- **`--item` goes last in its phase.** Nothing else depends on it, so it can be
  cut if the PR gets too big.

## Risks

| Risk | Handling |
|---|---|
| A second run today rewrites every gist's stats and `updated_at` | 4.2 drafts only items with no `gist` |
| A run with no new items fails today: an empty summaries file is an error | 4.3 skips those steps |
| A hand-added gist merges while a run is in progress | 4.5: the run undoes its own commit and fails; a re-run in the same checkout merges |
| The edition commit sweeps up someone's staged work, and undoing it loses that work | 4.5: a pushing run refuses to start unless the index and publish paths are clean |
| Refusing on leftovers would block every re-run after a failure | 4.5: a failed run stashes its own files |
| A rebase merges cleanly as text but leaves wrong counts or ranks | 4.5 validates again before the second push |
| A manual item is missing on a day with no new stories | 4.1 and 4.3: `draft` reports repairs, and build runs without Claude |
| PR #116 (AIB-180j) keys launch gists by launch id, and `gists.py add` finds a gist by its page | Whichever merges second teaches `add` to match a launch by its id. Otherwise adding a product's second launch would overwrite the first one's gist |
| A write fails half-way through an add | 3.2 and 3.3: both roots are staged, and restored on failure |
| `hide.py` and curate write JSON with different escaping, so an edit could rewrite a whole file | 3.2 keeps each file's existing style. 4.1 only writes when something changed, and in the style `gists build` already leaves behind |
| The day's snapshots and curation files are overwritten by a refresh | Accepted: the edition holds the published items. `--item` on a story no longer in the snapshots writes nothing and points to `gists.py add` (4.4) |
| `curate.py rank` refuses a refreshed date, whose snapshots no longer match | Accepted: it only back-fills editions that have no rank |

## Not in this plan

- More scheduled runs. The cron stays at once a day.
- Updating votes or stars on published items during a refresh.
- Removing a hand-added item; use `hide.py`.
