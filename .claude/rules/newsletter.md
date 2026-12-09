---
paths:
  - "newsletter/**"
  - ".claude/skills/generate-*/**"
  - ".claude/skills/*-fetch-items/**"
  - ".claude/skills/fetch-weekly-items/**"
  - ".claude/skills/ph-download-api-specs/**"
---

# Newsletter pipeline

Everything the weekly aiBytes_ issue needs lives under `newsletter/`:

- `newsletter/issues/{yyyy}/week-NN-Issue-N/` — the published issue HTML, its
  Substack export (its Beehiiv export up to Issue 16), `social/`, and
  `thumbnails/`.
- `newsletter/data/{yyyy}/{mm}/weeks/week-NN/` — the weekly source snapshots the
  issue is written from. Produced by the fetch skills; committed.
- `newsletter/sources/<provider>/<api>/` — downloaded/mirrored reference docs
  (the ProductHunt GraphQL mirror). Regenerate with the skill, never hand-edit.
  The mirror is ProductHunt's markup, not our design: the design hook skips
  `newsletter/sources/producthunt/**` (`detector.ignoreFiles` in
  `.impeccable/config.json`, approved by the publisher). Don't fix, triage or
  report design findings there.
- `newsletter/apis/aibytes/` — Requestly project mirroring the HTTP calls the
  fetch skills make. Keep collections in sync with the source modules.
- `newsletter/artifacts/` — dated taste decision records (`YYYY-MMM-DD-*.html`).

## Design system

The newsletter is **deliberately not** a consumer of `packages/design-system`.
Email HTML cannot load a stylesheet, and the Beehiiv paste flow needs styles
inline, so the palette is duplicated inside
`.claude/skills/generate-newsletter-content/assets/template.html`. That
duplication is intentional. Do not "fix" it by pointing the template at
`packages/design-system` — it would break the email rendering. If a brand colour
changes, update it there too. The hero image follows the separate brand guide in
`docs/image-guide/` (see the proj-generate-newsletter-thumbnail skill).

## Taste decisions

Anything that is a judgement call about how the issue reads or looks — an intro
hook, a section treatment, a thumbnail background — goes through an artifact of
numbered variations first, then lands in three places: the issue output, the
skill that generates it, and a dated decision record in `newsletter/artifacts/`.
