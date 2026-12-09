Copy link for a gist (AIB-173i), on every surface: under the gist in the desktop panel, in the phone reader's action row, and in the popup (through `PopupActionBar`'s `copyHref`).

```jsx
<CopyLinkButton href={`https://aibytes.io/gists/${gist.slug}/`} label={t("share.copy")} copiedLabel={t("share.copied")} />
```

A 32px icon button (two chain links) named and tipped "Copy link". Pressing it writes `href` to the clipboard and shows "Link copied" beside it for two seconds, in a `role="status"` region so a screen reader hears it once. The region is always rendered (`.ldg-sr` hides it while it is empty), never `display:none`, so the screen reader is already watching it when the text arrives. If the clipboard is missing or refuses (an insecure page, a denied permission), a read-only field with the link appears instead, selected, so the reader can copy it by hand, and the region announces `fallbackLabel` (default: nothing, since nothing was copied and there is no copy key for the fallback yet; the focused, selected field is what the screen reader reads); it goes when it loses focus. Ledger keeps nothing; the link is the app's.
