# Implementation Plan: AIB-173i, the gist-first home

Map: `docs/specs/AIB-173i-capability-map.md` (approved 9 Dec 2026). Module
specs (approved 9 Dec 2026): `docs/specs/AIB-173i-{read-history,
ledger-gist-first-ui, brand-icon, app-desktop-home, app-phone-reader,
extension-gist-first}.md`. Ticket: `.longclaw/tickets/AIB-173i/ticket.md`.
Task list: `docs/plans/AIB-173i-todo.md`. Its task ids match the ticket's
checklist numbers (T1.1 is checklist 1.1).

## Overview

Six modules, seven PRs. PR #90 (`AIB-173i-gist-first-home`) carries the
prototype, the decision record, the map, the specs and this plan. It merges
first. The first build PRs, #91 (A), #93 (B) and #92 (C), are stacked on
#90's branch and retarget to `main` when it merges; D, E and F branch from
`main` once A and B are in.

| PR | Branch | Tasks | What a reader sees after merge |
|---|---|---|---|
| #90 | `AIB-173i-gist-first-home` | (docs) | Nothing |
| A | `aib-173i-read-history` | T1.1–T1.2 | Nothing |
| B | `aib-173i-ledger` | T2.1–T2.8 | The open card's A3 border and notch; the toolbar wraps instead of clipping |
| C | `aib-173i-brand-icon` | T3.1–T3.3 | The raised icon on the site (the extension's icons wait for F) |
| D | `aib-173i-desktop-home` | T4.1–T4.6 | The gist-first desktop home |
| E | `aib-173i-phone-reader` | T5.1–T5.5 | The phone reader |
| F | `aib-173i-extension` | T6.1–T6.4 | Nothing until the store update ships |

T3.1 needs the publisher's pick before T3.2 starts. It is the first thing to
do, so the choice runs alongside A and B. T3.4 (by eye) and T3.5 (by hand,
the publisher) come after C.

## Dependency graph

```
A read-history ─────┬──────────────► D desktop ──┐
                    │                            │
B ledger ───────────┼──────────────► E phone ────┼──► the ticket's last check (1280, 390, popup, light and dark)
                    │                            │
                    └──────────────► F extension ┘
C brand-icon: T3.1 (pick) ─► T3.2–T3.3 ─► site now, extension PNGs in F's store release
```

- A and B are independent of each other: B builds no read state, it only
  takes `read` and `onMarkUnread` as props.
- D, E and F each need A and B merged. They do not depend on each other. The
  order D → E → F is a suggestion: D carries the most design, and F waits for
  a store release anyway.
- E touches `App.jsx` beside D. If D is still open when E starts, E branches
  from D and is rebased after D merges.

## Architecture decisions (from the specs)

- **One read store per browser profile**, in `packages/app-core`, with the
  `localSaves` shape, so a synced store can replace it later without the
  surfaces changing. The site and the extension do not share data.
- **The rules are pure and shared**: `nextUnread` and `dwellTimer` live in
  `readHistory.js`. Each surface wires the timer to its own events.
- **Ledger stays dumb.** Components take `open`, `read`, `nav`,
  `autoFocus` and labels as props. Read state, ranking and URLs stay in the
  apps.
- **Desktop default gist is client-only and not in the URL**, so the
  prerendered snapshot, the canonical link and Back do not change.
- **Phone reader mounts after hydration** over the same prerendered tree,
  with a CSS guard against a flash of the list.
- **Extension writes its cursor (`aibytes-popup-last`) on open**, and marks
  read at the 3-second mark, because a closing popup cannot finish a write.
- **No permission change** anywhere; `storage` is already granted.

## Verification checkpoints

- **After A:** `npm test -w @aibytes/app-core` and `-w @aibytes/extension`
  pass. `apps/web` diff is empty.
- **After B:** the Ledger suites and `tests/test_design_system.py` pass. The
  UI-kit Gist-first screen matches the prototype at 1280, 1920 and 390px,
  light and dark. aibytes.io built from `main` differs only in the two noted
  places. Check with `impeccable shot` before and after.
- **After C:** favicon in a tab, light and dark; apple-touch icon on a phone.
- **After D, E, F:** each module's success criteria, at real sizes, before its
  PR is opened. Then the ticket's last item: 1280px, 390px and the popup, in
  both themes.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| The framed shell fights the existing viewport-centred workspace rule and breaks pages that are not the feed (Saved, weekly, privacy) | `is-framed` is opt-in per page. B's UI-kit screen covers it. D sets it on the feed first and checks Saved and weekly at 1280 and 1920 |
| The A3 restyle of `open` shows on the live site before D ships | It is the agreed look for the open card. B's PR names it, with before and after screenshots |
| Hydration mismatch or a flash of the list on phones (E) | The reader takes over in an effect. A CSS guard at ≤760px hides the snapshot until `is-reading` is set. Check on a real phone with a throttled connection |
| Scroll snapping with long gists feels sticky on iOS | `scroll-snap-type: y mandatory` with slides at least the viewport's height lets long slides scroll freely. If it still sticks, switch to `proximity` and check again; no spec change needed |
| `j`/`k` clash with typing | Ignore keys while focus is in inputs or dialogs, or with a modifier held. Tested in `home.test.js` |
| The popup paints late because it now waits for a gist file | Paint the bar and a loading `GistView` from the cached edition straight away; the gist file is small. Measure open-to-paint before and after |
| Read state grows without bound | 30-day prune and a 2,000-entry cap, both tested |

## Parallel vs sequential

- **Parallel:** A, B and T3.1 now. Then D, E and F once A and B are in.
- **Sequential:** T3.1 → T3.2 → T3.3; each module's tasks in their listed
  order (the pure module and its tests first, then the wiring, then the check
  by eye).
