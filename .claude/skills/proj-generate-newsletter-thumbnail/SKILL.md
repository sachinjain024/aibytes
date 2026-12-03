---
name: proj-generate-newsletter-thumbnail
description: Make the hero image for an aiBytes_ issue - write one prompt from the brand guide that any image-capable agent (Grok CLI, Antigravity, the Gemini web UI...) runs from the repo root, then take every image they save in .cache/thumbnails/, move anything outside Substack's crop safe area, remove the Gemini web UI's watermark when there is one, compress each to under 200KB, and save them in the issue's thumbnails/ folder for the publisher to pick one. An agent that has an image tool itself (Antigravity, Grok CLI, Gemini CLI, Codex) runs the prompt and generates the image in the same pass instead of handing the prompt over. Use whenever the user wants a thumbnail, hero, cover, header image, social preview or OG image for the newsletter, an image prompt for an issue (Grok, Gemini, Antigravity, agy), or to prepare, resize or fix a generated hero - triggers include "give me the thumbnail prompt", "prompt for Grok", "prompt for agy", "make the thumbnail for issue N", "generate the thumbnail", "prepare the hero", or "/proj-generate-newsletter-thumbnail".
---

# Generate Newsletter Thumbnail (aiBytes_)

Each Substack post carries one hero image: the post's cover on the archive and
in readers' feeds, and the Open Graph preview whenever the issue is shared.
The publisher generates it in **one or more agents** (Grok CLI and Antigravity
from Issue 20, the Gemini web UI on Issue 19) from **one prompt** Claude
writes. Claude prepares every image they make, and the publisher picks one to
upload. All prepared variants are kept in the repo.

The 1200x630 HTML card this skill used to render (three backgrounds, Issues
1-16) is retired.

## Can you generate images?

Decide this first: it sets where step 1 ends.

- **Yes** (Antigravity, Grok CLI, Gemini CLI, Codex, any agent with an image
  generation tool): the publisher invoked this skill to get the image, not a
  prompt. Fill the prompt in step 1, then **run it yourself** in the same turn:
  pick your agent name as the prompt says, generate the image, and save it as
  `.cache/thumbnails/issue-{num}-hero-{agent}.png` under the repo root. Copy
  it there if your image tool writes to its own scratch or artifacts folder
  first (Antigravity left Issue 21's in `~/.gemini/antigravity-cli/brain/`).
  Do not stop to hand the
  prompt over or ask for permission to generate. The prompt's line "do not read
  anything under `.claude/skills/`" is meant for an agent that only receives the
  prompt; you have already read this skill, so ignore it. Then go on to step 3
  if you can run Python; otherwise report the saved path and stop.
  Issue 21's Antigravity run stopped after the prompt because this section was
  missing.
- **No** (Claude Code has no image tool): hand the prompt to the publisher as in
  step 1, wait for step 2, then prepare what they made. Never draw the hero in
  code (SVG, HTML, matplotlib) instead.

## Workflow

### 1. Write the prompt

Fill the one template in `references/hero-prompt.md`. If you can generate
images, run it now (see above). Otherwise hand it to the
publisher in chat as one code block, with the command for each agent they use
(`grok "$PROMPT"`, `agy -i "$PROMPT"`) from the repo root. The slots:

- **Headline**: the subject line without its emoji, shortened to two balanced
  lines.
- **Stops**: the story of the week and the title's other hooks, each a short
  label plus a scene drawn as objects.
- **Issue number**: for the output path.

Leave `{AGENT}` in place: the prompt tells each agent to name itself (`grok`,
`agy`, ...) and save `.cache/thumbnails/issue-{num}-hero-{agent}.png`, so one
prompt gives one file per agent. It also tells the agent to read
`docs/image-guide/`, never this skill, and restates the rules for a chat app
that can't read files.

The brand guide is `docs/image-guide/AI Bytes Image Generation Style Guide.pdf`:
flat playful 2D vector, cream background with confetti dots and plus signs,
navy outlines, the guide's palette, a centre-top title, a winding road
connecting the story's points, and rounded icon-and-label boxes. Two standing
overrides of the guide:

- **No character.** The guide's cartoon developer was tried and rejected on
  Issue 17. The scene carries the story.
- **The attribution is exactly `aiBytes_`**, small and light gray at the top
  right. Never "AI Bytes Newsletter".

**Name no real person** in the prompt. Gemini refuses any prompt that names
a public figure ("I can't depict some public figures"), even with no person in
the scene. Issue 18's first prompt named Jensen Huang and was refused; "The
chipmaker loses its CEO" worked. Companies and agencies are fine.

### 2. The publisher generates

Each agent saves to `.cache/thumbnails/` of the checkout it ran in, which may
be the main checkout rather than a worktree. A chat app (the Gemini web UI)
downloads to `~/Downloads` instead, about 2730x1536 with a sparkle watermark in
the bottom-right corner. Ask which agents they ran, and for the path of any
download.

### 3. Prepare them

```bash
python3 .claude/skills/proj-generate-newsletter-thumbnail/scripts/prepare_hero.py \
  --issue-dir newsletter/issues/{yyyy}/week-NN-Issue-N \
  --cache-dir <checkout>/.cache/thumbnails \
  --previews {scratchpad}/hero-N
```

With no `--image`, it takes every `issue-N-hero-<agent>.png` in the cache
folder.

| Flag | What it does |
|---|---|
| `--issue-dir` | required, the issue folder; the number comes from its `-Issue-N` suffix |
| `--cache-dir` | where the agents saved (default `.cache/thumbnails`) |
| `--image NAME=PATH` | an original from elsewhere, e.g. `gemini-web=~/Downloads/x.png`; repeatable, and replaces the cache scan |
| `--watermark NAME...` | fill the Gemini web UI's sparkle in these variants. Only the web UI adds it; check the bottom-right preview of any other Gemini image |
| `--move-attribution NAME...` | move `aiBytes_` inside the safe area where it sits outside |
| `--previews` | where the crop previews go (default: a new temp folder). Keep it outside the repo |
| `--output-root` | write `thumbnails/` somewhere else, used by the tests |
| `--gemini`, `--grok` | Issue 19's shorthands, for `--image gemini=PATH --watermark gemini` and `--image grok=PATH` |

For each image it:

1. Fills the watermark when asked, blending from the box's four edges (a flat
   fill leaves a seam).
2. Moves the attribution when asked, so its right edge sits 13% in. It
   refuses a match too big to be the attribution, so it never smears the
   headline.
3. Reports margin warnings:
   - **`cut:`** dark marks fall outside Substack's crop.
   - **`tight:`** they survive the crop but sit inside the 12% / 8% margin.
4. Resizes to 1456px wide with Lanczos and saves a progressive JPEG at quality
   85, stepping down until it is under 200KB.

It writes `thumbnails/issue-{num}-hero-<agent>.jpg` per variant, and prints a
JSON report.

### 4. Look, fix, report

Open every preview: both 3:2 crops, both 1.91:1 crops, and the top-right and
bottom-right corners. The script finds what it can; the eye check is what
catches the rest.

- **Run `--move-attribution`** for any variant whose `aiBytes_` is cut in the
  3:2 crop. Gemini put it at the very edge on Issue 19.
- **Run `--watermark`** for any variant with a sparkle in the bottom-right
  corner.
- **Treat a `cut:` warning on the headline or a label as a regenerate.** Moving
  a headline is not a fix.
- **Check the spelling** of the headline, the labels and any number ("3h" came
  out as "3l" in Grok's Issue 19 image). A misspelling means a regenerate.
- **Look for stray marks** and hard-cut road ends.

Then tell the publisher, per variant, what you fixed, what still needs a
regenerate, and which one you'd upload and why.

### 5. Hand over

When the publisher picks one, copy its JPG to `~/Downloads` for the upload.
They upload it as the post cover or under Settings → Social preview. Tick the
ticket's thumbnail item and note the files.

## Rules

- **Safe area.** Substack's post page crops the 16:9 hero to about 3:2, cutting
  roughly 8% off each side. The social preview crops to 1.91:1, cutting the top
  and bottom. Keep the headline, the labels and the attribution inside the
  central 76% of the width and 84% of the height, with the headline centred.
  Issue 18's left-aligned headline lost its first letters on the post page.
- **Never commit the originals.** Git keeps every binary forever; Issue 17's
  4.4MB PNG is still the largest file in the repo. Only the two prepared JPGs go
  in, each under 200KB.
- **Every variant ships in the repo**, as the record of what the cover could
  have been, the way the card's three backgrounds used to.
