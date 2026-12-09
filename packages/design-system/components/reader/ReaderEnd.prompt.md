The end of the edition in the phone reader (AIB-173i). Editions end; there is no infinite scroll. Put it after the last `ReaderSlide` in the `.ldg-reader` scroller.

```jsx
<ReaderEnd date="Dec 8" read={readCount} total={items.length} onList={() => setScreen("all")} onTop={() => jump(0)}
  labels={{ title: t("m.end.title"), body: t("m.end.body"), list: t("m.end.list"), top: t("m.end.top") }} />
```

The title in Bricolage at 24px, the count in `--text-2` with tabular figures, then the two buttons. The app counts what was read.
