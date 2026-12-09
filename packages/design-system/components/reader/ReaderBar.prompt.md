The top of the phone reader (AIB-173i, E2): the home on a phone is one item's whole gist per screen, and this bar says where you are and moves up and down.

```jsx
<div className="ldg-reader-app">
  <ReaderBar n={index + 1} total={items.length} onPrev={prev} onNext={next} canNext={index < items.length}
    posLabel={t("m.count")} prevLabel={t("m.prev")} nextLabel={t("m.next")} />
  <div className="ldg-reader">{slides}</div>
  <ReaderTabs current="read" onRead={…} onAll={…} />
</div>
```

At least 52px (it grows with the text size) on `--surface`, a `--control-border` line under it, then the 2px progress line (`--link` on `--surface-2`), which glides unless reduced motion is on. The logo is the raised icon (`BrandIcon`, 24px, as in `AppHeader`) and `aiBytes_`. Up and down, not left and right: the reader scrolls vertically. `pos` replaces the position text, for the end screen.
