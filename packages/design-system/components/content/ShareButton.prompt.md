Share a gist through the device's share sheet (AIB-173i): Messages, Mail, WhatsApp and the rest, on a phone. Used in the phone reader's action row, before Copy link. Not in the popup.

```jsx
<ShareButton title={item.title} url={`https://aibytes.io/gists/${gist.slug}/`} label={t("share.share")} />
```

A 32px icon button named and tipped "Share". It is drawn only where `navigator.share` exists, and only after mount, so a page rendered on the server matches the browser's first render; most desktop browsers have no share sheet and show nothing. Closing the sheet without sharing (an `AbortError`) is silent; so is any other failure. Pair it with `CopyLinkButton`, which works everywhere.
