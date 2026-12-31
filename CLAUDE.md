# CLAUDE.md

Guidance for Claude Code (claude.ai/code) working in this repository.

## What this repo is

`aibytes` is the workspace behind aiBytes_: the weekly newsletter, and the app
and Chrome extension that surface the same data. Detailed conventions live in
path-scoped rules under `.claude/rules/`, which load only when you touch the
matching files — this file stays a map.

## Layout

| Path | What it is |
|---|---|
| `newsletter/` | The whole newsletter pipeline: `issues/`, `data/` snapshots, `sources/` mirrors, `apis/` Requestly project, `artifacts/` decision records |
| `docs/` | The app product spec and the design-system brief — the source documents for the app and extension |
| `docs/specs/` | Feature specs, one file per spec, named for the ticket: `AIB-79t-rank-backfill.md` |
| `docs/plans/` | Implementation plans and their task lists: `AIB-77u-plan.md`, `AIB-77u-todo.md` |
| `docs/decisions/` | Decision records, one per ticket: `product/` for product and business decisions (`AIB-134j-newsletter-on-substack.md`), `architecture/` for engineering ones. Newsletter taste decisions stay in `newsletter/artifacts/` |
| `packages/design-system/` | **Ledger**: tokens + React components for the app and extension (**not** the newsletter) |
| `packages/fetchers/` | Shared, cadence-agnostic Python fetch machinery for every data source |
| `packages/curate/` | The curate step: a day's raw snapshots become one published edition |
| `packages/gists/` | The gists step: a day's edition (or a weekly issue) becomes gist pages. Claude writes the prose between `draft` and `build` |
| `packages/runner/` | The daily runner: the scheduled job that publishes an edition, the GitHub Actions workflows that schedule it (launchd agents as a fallback), and the watchdog |
| `packages/subscribers/` | Export, mark and count app subscribers in the `aibytes` Firestore database. Prints counts and paths only |
| `packages/feed-schema/` | The contract for everything in `content/`: schemas, `feed.d.ts`, `validate.py`, `hide.py` |
| `content/` | The published data — `editions/YYYY-MM-DD.json`, `index.json`, `tags.json`, `hidden.json`, `manual.json` (items added by hand), `gists/` |
| `.claude/skills/` | Claude Code skills. Stays at the repo root — nested skill dirs are not in autocomplete until a file in them is touched |
| `.claude/rules/` | Path-scoped conventions, loaded on demand |
| `apps/web/` | The aibytes.io daily-edition app: Vite + React, a static build for GitHub Pages served from the root, with `content/` at `/content/` *(scaffold; AIB-8h phase 4)* |
| `functions/` | The `aibytes-web` Cloud Functions codebase. Two callables: `aibytesReportSubscribeFailure`, and `aibytesExtensionToken` (AIB-76n), which mints the extension's sign-in token. Its own `package.json`, outside the npm workspaces |
| `packages/app-core/` | Logic the site and the extension share: ranking (`order.js`), feed visibility, dates, browser storage, saves, the Saved list, the account store and merge. Pure modules, no React. Look here, not in `apps/web/src`, for ranking and saves |
| `apps/extension/` | The aiBytes_ Chrome extension (AIB-76n): an MV3 popup and module service worker on the same edition JSON, built with Vite. Load `apps/extension/dist` unpacked. Its permissions are frozen; see `.claude/rules/extension.md` |
| `tests/` | stdlib `unittest` suite for the Python side |

`.agents/skills` is a symlink to `.claude/skills` so Codex and other tools using
the open [Agent Skills](https://agentskills.io) format find the same skills.
Never put real files under `.agents/`.

## Commands

```bash
# Fetch every source. --cadence weekly (default) | daily | monthly
python3 packages/fetchers/fetch.py --cadence daily --output-root feed

# The weekly newsletter run, via the skills (subprocess per source, skippable)
python3 .claude/skills/fetch-weekly-items/scripts/fetch_weekly_items.py
python3 .claude/skills/fetch-weekly-items/scripts/fetch_weekly_items.py --skip producthunt

# Preview the Ledger design system and the nine app screens
npm run preview:design-system   # then open http://localhost:4300/ui_kits/aibytes-app/

# Curate one day's snapshots into an edition. Claude writes the summaries
# between the two commands - see the curate-edition skill.
python3 packages/curate/curate.py draft --date 2026-08-31
python3 packages/curate/curate.py build --date 2026-08-31 --summaries summaries.json
python3 packages/curate/curate.py rank --date 2026-08-31   # back-fill rank only, offline

# Gists for one edition. Claude writes gists.json between the two — see the
# write-gists skill. Weekly: after .cache/gists/issue-N/items.json exists.
python3 packages/gists/gists.py draft --date 2026-11-11
python3 packages/gists/gists.py build --date 2026-11-11 --gists .cache/gists/2026-11-11/gists.json
python3 packages/gists/gists.py draft --issue issue-19
# One story by hand, into the latest edition (or --date). /proj-add-gist is the full routine.
python3 packages/gists/gists.py add --item item.json --gist gist.json --dry-run
python3 .claude/skills/generate-newsletter-content/scripts/publish_gists.py --issue issue-19 --wait 600

# The daily runner: sync main -> fetch -> curate -> validate -> commit -> push, then Slack.
# This is what the edition workflow calls at 13:30 IST (08:00 UTC); --date backfills a day, or adds what
# is new to one already published; it never rewrites or drops a published item.
python3 packages/runner/run.py --date 2026-08-31
python3 packages/runner/run.py --date 2026-08-31 --item ID   # redo one item, nothing else
python3 packages/runner/run.py --skip-fetch --no-push   # rehearse, change nothing
python3 packages/runner/check.py                        # is today's edition published?
bash packages/runner/aibytes_runner/launchd/install.sh  # fallback only: (re)install the launchd agents

# The web app (apps/web). Dev serves content/ live; build copies it to dist/content/
npm install
npm run dev:web                 # then open http://localhost:5173/
npm run build:web               # static output in apps/web/dist, one page per edition
npm test -w @aibytes/web        # node --test: the router
npm test -w @aibytes/app-core   # node --test: ranking, visibility, saves, merge
npm run test:rules -w @aibytes/app-core   # the account store against the Firestore emulator

# The Chrome extension (apps/extension)
npm run dev:extension           # rebuilds apps/extension/dist on save; load it unpacked
npm test -w @aibytes/extension  # node --test, including a production build's manifest

# Check the published content tree against its contract
python3 packages/feed-schema/validate.py

# Hide one item from a published edition (moves the edition, index, and log together)
python3 packages/feed-schema/hide.py ph-chatcut-2026-08-27 --reason "duplicate launch"

# App subscribers (AIB-140p). --until must be a finished Asia/Kolkata day.
# --output must be outside this repo. Prints counts, never emails.
python3 packages/subscribers/subscribers.py export --until 2026-11-10 --output ~/Downloads/aibytes-subscribers-2026-11-10.csv
python3 packages/subscribers/subscribers.py mark-imported --until 2026-11-10 --yes
python3 packages/subscribers/subscribers.py status
npm test --prefix functions

# Functions deploy, by the publisher only. Scoped to this repo's codebase.
# Never a bare `firebase deploy`, never `--only functions` alone, never `--force`.
# If the CLI offers to delete a function, answer no and stop.
# firebase deploy --only functions:aibytes-web --project ai-bytes-b42d2

# Tests. AIBYTES_SKIP_LIVE=1 skips the ones that hit live APIs.
python3 -m unittest discover -s tests -v
AIBYTES_SKIP_LIVE=1 python3 -m unittest discover -s tests -v
```

ProductHunt needs `PH_API_KEY` in `.env`, and the daily runner reads
`AIBYTES_SLACK_WEBHOOK` from the same file. Both are credentials; see below.
Start from `cp .env.template .env`; the template is committed and lists every
key, with no values.

## This repo is public

It is deployed to GitHub Pages, so treat everything here as world-readable.
Secrets live only in a git-ignored `.env` or the macOS Keychain, never in a
committed file, a skill script default, a test fixture, or a Requestly
environment. A Slack incoming-webhook URL is a bearer credential - anyone
holding it can post into the workspace - so `AIBYTES_SLACK_WEBHOOK` is treated
exactly like an API key. `newsletter/apis/aibytes/environments/local.json` is git-ignored for
exactly this reason. Before adding a file that carries a token, an email
address, or a subscriber list, assume it will be indexed.

## aiBytes-hub is a separate project

`aiBytes-hub` is a different repo with its own Chrome extension backed by
Firebase APIs. It is **not** part of this workspace and must not be referenced
in code, docs, comments, or schemas here. Nothing in this repo consumes it and
nothing here is built for it. If work ever genuinely needs to cross into it, the
user will call that out explicitly — do not infer the connection yourself.

## Conventions

- Specs go in `docs/specs/` and plans (with their task lists) in `docs/plans/`,
  each file prefixed with its LongClaw ticket key. This overrides any skill
  default such as `SPEC.md` at the root or `tasks/plan.md` and `tasks/todo.md`.
  Record the spec's path in the ticket.
- Decision records go in `docs/decisions/product/` or
  `docs/decisions/architecture/`, prefixed with the ticket key the same way.
  Taste decisions about the newsletter are the exception and stay in
  `newsletter/artifacts/`.
- New skills go in `.claude/skills/<skill-name>/` with a `SKILL.md` (name +
  description frontmatter) and scripts under `scripts/`.
- Skill scripts that write snapshots must support `--output-root` and a
  `--date`, and must not assume the output path is inside the repo — that is how
  the tests redirect output to a temp dir.
- Every new skill script must be covered by the test suite, and the suite must
  pass before committing. Fetch skills: an end-to-end test in
  `tests/test_skill_scripts.py` plus offline unit tests. Other skill scripts:
  their own `tests/test_<skill>.py`, with the external-tool test skipped when
  the tool is missing (see `tests/test_create_substack_draft.py`).
  Third-party skills vendored unmodified under `.claude/skills/` (listed in
  `.claude/skills/THIRD_PARTY.md`) are exempt; that file names their scripts.
- Fetch logic belongs in `packages/fetchers`, not in a skill script. See
  `.claude/rules/fetchers.md`. Curation logic belongs in `packages/curate` the
  same way; its skill carries the voice rules, not the code. See
  `.claude/rules/curate.md`. Gist writing belongs in `packages/gists` the same
  way; the write-gists skill carries the voice rules. See
  `.claude/rules/gists.md`.
- Anything under `content/` is a published contract read by a shipped Chrome
  extension that cannot be hotfixed. Add fields, never rename or remove them,
  and run `validate.py` before committing. See `.claude/rules/feed-schema.md`.

## Git workflow

Newsletter content never lands on `main` directly:

1. Branch from an up-to-date `main`, named for the issue (`issue-06`, or
   `issue-06-social` when follow-up content lands separately).
2. Commit the week's generated output there: `newsletter/data/` snapshots, the
   `newsletter/issues/{yyyy}/week-NN-Issue-{num}/` folder, social posts, thumbnails.
3. Push and open a PR against `main` with `gh pr create`; merge once reviewed.

Three special cases:

- **Tooling changes that come out of an issue** (a template, skill, package or
  test change made because of what the week's issue needed) land on that
  issue's branch and ship in its PR, as their own commits. Keep them out of
  the content commits so they can be reviewed apart. Only tooling work that
  isn't tied to an issue gets its own branch and PR.
- **The weekly issue's gists** ship first, in their own PR, as soon as the
  issue's rows are chosen: `generate-newsletter-content/scripts/publish_gists.py`
  builds them on a fresh `origin/main`, commits only `content/gists/` on
  `issue-N-gists`, and squash-merges it straight away so Pages has them live
  before the newsletter is sent. The issue PR then carries everything else.
- **The daily edition** is automated and cannot open PRs.
  `packages/runner/run.py`, started by the `edition` GitHub Actions workflow at 13:30 IST, pushes
  `content/` and `newsletter/data/` straight to `main`; GitHub Pages deploys on
  push. That is the one case where generated content bypasses review. It stages
  only those two paths - never `git add -A` - and it refuses to push from any
  branch but `main`, or to start when anything is staged or those two paths have
  local changes. It fast-forwards to `origin/main` before it fetches, so a
  merged curate change reaches the next edition.
