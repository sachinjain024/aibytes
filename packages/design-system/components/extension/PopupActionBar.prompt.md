The bar under a gist in the popup (AIB-76n, pick D2): the `SaveStar`, its label ("Save", or "Saved" once starred), and the link to the gist's page on aibytes.io at the right.

```jsx
<PopupActionBar saved={isSaved} onToggleSave={toggle}>
  <a className="ldg-popup-link" href={gistUrl}>View on Web</a>
</PopupActionBar>
```

Same height and tint as `PopupFooter`, so the bottom of the popup doesn't jump between the list and a gist.

Copy link (AIB-173i): pass `copyHref`, the gist's page, and a `CopyLinkButton` sits before the link. There is no Share in the popup.

```jsx
<PopupActionBar saved={isSaved} onToggleSave={toggle} copyHref={gistUrl} labels={{ save: t("pop.save"), saved: t("pop.saved"), copy: t("share.copy"), copied: t("share.copied") }}>
  <a className="ldg-popup-link" href={gistUrl}>View on Web</a>
</PopupActionBar>
```
