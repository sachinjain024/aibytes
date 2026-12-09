The bar above a gist in the popup. It has two modes.

**All items (AIB-173i, pick G1).** Each click on the toolbar icon opens a fresh popup on the next unread item with a gist, so the popup starts on a gist with no list behind it. The bar is light, on the gist's own ground: All items at the left (it replaces the ×), then "3 of 33" with up and down.

```jsx
<PopupGistBar onAll={showList} pos={{ n: at + 1, total: items.length }} onPrev={() => show(at - 1)} onNext={() => show(at + 1)}
  labels={{ all: t("pop.all"), pos: t("pop.pos"), prev: t("pop.prev"), next: t("pop.nextlabel") }} />
```

Up is marked `aria-disabled="true"` (not `disabled`, which would drop keyboard focus to the page) and does nothing when pressed on the first item, and so is down on the last. The position is a polite live region, so a move is announced. Up and down, not left and right: the edition is a vertical list.

**Back (AIB-76n, pick D2).** For a gist opened from a list, such as Saved: one back button to that list. This mode is unchanged.


```jsx
<PopupGistBar backLabel={from === "saved" ? "← Saved" : "← Today"} onBack={closeGist} />
```

Back returns the list to where it was scrolled.
