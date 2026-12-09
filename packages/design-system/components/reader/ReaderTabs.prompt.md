The bottom bar of aibytes.io on a phone (AIB-173i, F2): Read (the reader) and All items (the ranked list, with read rows faded and ticked). Always visible; it costs at least 56px of every screen (more with a larger text size, never clipping its labels), chosen over a button at the top because it is easier to find.

```jsx
<ReaderTabs current={screen} onRead={() => setScreen("read")} onAll={() => setScreen("all")}
  readPanel="reader" allPanel="list" labels={{ read: t("m.tab.read"), all: t("m.tab.all") }} />
```

It follows the WAI-ARIA tabs pattern: one tab stop, the arrow keys (and Home and End) move and select. The selected tab is `--text` at 600 with a 2px `--link` line along its top; the other is `--text-2`. Keyboard focus draws inside the tab. Below it, the safe-area inset is kept clear. The tablist is named by `label` (default "Views"); it sits in a plain `<div>`, not a `<nav>`, so the name is said once. `readPanel` and `allPanel` become `aria-controls` only when given; if you pass them, render each panel with `role="tabpanel"` and that id.
