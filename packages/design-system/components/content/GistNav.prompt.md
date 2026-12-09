The position of the open gist and up and down to the next item (AIB-173i), for the gist panel's bar. "4 of 33" in small tabular figures, then two 28px icon buttons with chevrons. Up and down, not left and right: the feed is a vertical list, and left and right would read as the previous and next edition.

```jsx
<GistPanel gist={gist} pageHref={href} onClose={close} autoFocus={false}
  nav={<GistNav n={index + 1} total={list.length} onPrev={() => select(index - 1)} onNext={() => select(index + 1)}
    posLabel={t("web.pos")} prevLabel={t("web.prev")} nextLabel={t("web.next.label")} />}>
  <GistView gist={gist} as="panel" />
</GistPanel>
```

Up is disabled on the first item and down on the last. Each button's name is also its tooltip (`data-tip`). The app owns the list, the order and the `j` / `k` keys; GistNav only draws the position and calls back. `posLabel` is a template with `{n}` and `{total}`.
