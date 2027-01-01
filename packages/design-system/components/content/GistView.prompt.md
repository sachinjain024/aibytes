The gist view: what the panel beside the feed and the gist page both show for one item. It takes the gist file (`content/gists/<slug>.json`) as `gist` and nothing else, so the page can render it without loading an edition, and it renders on a server with no `window`.

```jsx
<GistView gist={gist} as="panel" actions={<><SavedNote … /><ReactionBar … /></>} />
<GistView gist={gist} as="page" />
```

Top to bottom: the kicker (source name, "First covered 5 Nov 2026", the "HN front page" label, a `brief` label on a short gist); the item's image just before the title (the item's own `image`, drawn by `ItemImage`, so a launch logo, a repo's circular avatar or a news thumbnail match the feed card; no image, or one that fails, shows the source mark, the orange "Y" for Hacker News); a small Source button; the lede; the figure, when the gist has one; one row of stats; the sections for the kind; the closing buttons; References; then `actions`.

- **Heading levels.** The title is the page's `h1` with `as="page"` and an `h2` in the panel; every section heading (Stats, Why it matters, References ...) sits one level under it, `h2` on the page and `h3` in the panel, so no level is skipped (AIB-171i). Style them through `.gist-sec :is(h2,h3)`, never by tag alone.
- **Stats.** One line: "STATS (As of 6 Nov 2026)", the date only. The server writes the UTC day and the browser swaps in the reader's own day after it mounts. The cells take one row at every width: as many as fit show, in the order below, and the rest are hidden, never wrapped (AIB-183q). Cells by kind: Hacker News points, comments, submitted by, posted (an age such as 19h); repo stars, forks, contributors, open issues, created, language, licence; launch upvotes, comments; X post likes, reposts, replies, views; a news gist has none. `stars_gained` and `last_release` stay in the file and are not shown. Counts of 1,000 or more are short (1.2k, 140k, 1.2M), except Hacker News points and comments, which stay whole.
- **Buttons.** Labelled by the link's role and host, never by the page's own title (that is the button's tooltip): "Source", then "HN Discussion", "Product Hunt" or "Discussion". The first, the destination, is filled; each ends with a small arrow that marks a link to another site, and opens in a new tab. A gist with only a discussion link has one filled button.
- **Figure.** `gist.figure` (`url`, `alt`) is an opt-in image drawn full width under the lede, above the stats, with a 1px border and the card radius. It is set by hand on the rare gist whose picture carries the story; the run never writes one, and an X post never shows one. It is the one exception to images as small accents (AIB-167e).
- **References.** Links with role `source` are listed under "References", each by its own title, after the closing buttons. A gist with none shows no heading.
- **An X post** has no sections: the post (author, handle, date, text) and its counts, with no written summary.
- **`titleId`** is the title's id, `gist-title` by default, which `GistPanel` names with `aria-labelledby`. Where several gists share a page (the phone reader's slides) each needs its own; `ReaderSlide` passes `gist-title-<item id>`.

Tokens only; both themes. The stats, buttons and sections are styled by `.gist-*` classes in `components.css`.
