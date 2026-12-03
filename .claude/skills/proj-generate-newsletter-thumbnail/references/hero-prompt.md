# Hero prompt

One prompt for every agent. The publisher runs it from the repo root in any
coding agent with an image tool (Grok CLI and Antigravity so far), or pastes
it into a chat app. Fill the slots, then hand it over
once, with the command for each agent they plan to use. An agent with
an image tool that is running this skill itself skips the hand-over and runs
the filled prompt directly (see "Can you generate images?" in `SKILL.md`). Issue 19 shipped from
the two-prompt version this replaced (`week-48-Issue-19/thumbnails/`).

## Slots

| Slot | What goes in it | Issue 19 |
|---|---|---|
| `{NUM}` | the issue number | `19` |
| `{HEADLINE_1}` / `{HEADLINE_2}` | the subject line without its emoji, shortened to two balanced lines, **no person's name** | `Anthropic goes public, Meta's agent` / `leaks data, FBI warns` |
| `{STOP_1..3_LABEL}` | one to three words per story, in capitals | `IPO`, `AGENT LEAK`, `FBI ALERT` |
| `{STOP_1..3_SCENE}` | the story drawn as a flat object, never a person or a logo | a ringing stock-exchange bell above a chart that shoots up, then dips |

`{AGENT}` stays in the prompt as written: each agent fills it with its own
name, so one prompt saves a different file per agent. Three stops is the
shape: the story of the week and the two other title hooks. Two stops is fine
for a two-hook title.

## Running it

From the repo root, with the filled prompt in `$PROMPT` (or pasted in):

| Agent | Name it uses | Command |
|---|---|---|
| Grok CLI | `grok` | `grok "$PROMPT"` |
| Antigravity (Gemini) | `agy` | `agy -i "$PROMPT"` |
| Gemini web UI | `gemini-web` | paste it; save the download, then pass it with `--image gemini-web=PATH --watermark gemini-web` |

Any other agent that can generate an image works the same way, with no change
here: it names itself in lowercase and saves
`.cache/thumbnails/issue-{NUM}-hero-<name>.png`. An agent without an image
tool tends to draw one in code instead; don't use those.

## The prompt

```text
Generate the hero image for aiBytes_ newsletter Issue #{NUM}.

Before you start, pick your agent name: one lowercase word for the tool you are running in (grok for Grok CLI, agy for Antigravity, codex for Codex, claude for Claude Code, gemini for Gemini CLI). That word is {AGENT} below.

If you can read files, read the brand guide at docs/image-guide/AI Bytes Image Generation Style Guide.pdf and follow it. Do NOT read anything under .claude/skills/ - those are Claude's post-processing steps, not the brand. If you cannot read files (a chat app), skip that: every rule that matters is restated here.

BRAND
- Style: playful, flat 2D vector illustration, simple cartoon shapes with bold navy outlines. Mood friendly, energetic, educational. Not isometric, not 3D, not photorealistic, no gradients beyond soft flat shading.
- Aspect ratio: 16:9 landscape, 1920x1080 or larger.
- Background: soft cream/beige with colorful confetti dots and small plus signs.
- Colors: navy #1A1A2E (outlines and headline), orange #FF7A00, teal green, purple #8B5CF6, blue #3B82F6; secondary light gray, yellow, pink, pastel blue, red-orange for pops.
- Typography: bold navy sans-serif headline at the CENTER-TOP; small, thin, light-gray attribution at the top-right.
- Visual motif: a dark-gray winding road with white dashed center lines connecting the stops of the story. It runs off the edges or curves away; it never ends in a hard square cut.
- Icons and labels: rounded rectangular boxes, each with a flat friendly cartoon icon and a short label.
- No character: leave out the guide's cartoon developer. The scene carries the story.
- The attribution is exactly: aiBytes_  (lowercase "ai", capital "B", trailing underscore). Never "AI Bytes Newsletter".
- No real company logos, no real people, no readable brand marks, no hoodie hackers, skulls, red alarm schemes, neon or dark backgrounds, and no text other than the headline, the attribution and the labels.

CONTENT
- Headline, centered at the top, two lines:
  "{HEADLINE_1}
  {HEADLINE_2}"
- Road with three stops, left to right, each with a label box:
  1. "{STOP_1_LABEL}": {STOP_1_SCENE}.
  2. "{STOP_2_LABEL}": {STOP_2_SCENE}.
  3. "{STOP_3_LABEL}": {STOP_3_SCENE}.
- Fill the frame: the scene takes the lower two-thirds, with no large empty band at the bottom.

SAFE AREA: Substack crops this image to about 3:2 on the post page, cutting roughly 8% off each side, and to 1.91:1 for social previews, cutting the top and bottom. So:
- Keep the headline, the attribution, all three stops and their labels inside the central 76% of the width and the central 84% of the height.
- Center the headline; never left-align it against the edge.
- Put the attribution about 13% in from the right edge and 9% down from the top.
- Only confetti, background and the road in the outer margins.

OUTPUT: save the image as .cache/thumbnails/issue-{NUM}-hero-{AGENT}.png (create the folder; .cache/ is git-ignored). Do not write anywhere else in the repo and do not commit anything. In a chat app, just return the image.

Then check your own output before you finish: open the image, confirm the headline, the labels and the attribution are spelled exactly as above (numbers and units included), nothing is cut off when you imagine cropping 8% from the left and right, and there are no stray marks or watermarks in the corners. Report the path you saved and what you checked.
```
