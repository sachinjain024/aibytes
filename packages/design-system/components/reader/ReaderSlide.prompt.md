One screen of the phone reader (AIB-173i, E2: the whole gist, scrolled). Put the slides in a `.ldg-reader` scroller; the next item snaps in when its top reaches the screen (`scroll-snap-type: y proximity`, so a long gist still scrolls freely). Smooth scrolling is off under reduced motion, and so is the hint's nudge; otherwise it nudges three times and rests (WCAG 2.2.2).

```jsx
<div className="ldg-reader" ref={scroller} onScroll={track}>
  {items.map((item, i) => (
    <ReaderSlide key={item.id} item={item} gist={gists[item.id]} shareUrl={gistUrl(item)}
      saved={saves.has(item.id)} onToggleSave={toggleSave} hint={i === 0 && readCount === 0}
      labels={{ save: t("m.save"), saved: t("m.saved"), source: t("m.source"), swipe: t("m.swipe"),
        share: t("share.share"), copy: t("share.copy"), copied: t("share.copied") }} />
  ))}
  <ReaderEnd … />
</div>
```

The action row sticks to the bottom of the screen while its slide is showing, on `--bg` with a `--control-border` line above it: the save star and its label, Share, Copy link, then "Open {source}" (a `--link` text link with an arrow, new tab, `ref=aiBytes_` as on cards). Which item is on screen, what counts as read and where the reader starts are the app's.

Every slide is on the page at once, so each gist's title takes its own id, `gist-title-<item id>` (GistView's `titleId`), never the panel's single `gist-title`.
