The aiBytes_ icon (AIB-173i): the raised store icon, a blue `#285ed1` bolt tile with a white outline and an orange `#ff7a00` shadow offset down and right. Under 48px it takes its small form, S2 (the publisher's pick, 9 Dec 2026): no white outline, the blue tile straight on its orange shadow, with a larger bolt, so it stays crisp in a browser tab and the Chrome toolbar.

```jsx
<BrandIcon size={16} />                    // small, chosen by size
<BrandIcon size={24} variant="raised" />   // an on-screen logo beside the wordmark
```

- A logo: the colours are fixed and the same in both themes. Never put it on theme tokens.
- `aria-hidden` by default, since the wordmark beside it carries the name. Pass `title` when it stands alone.
- One source: the shapes live in `brandIcon.js`, which `scripts/brand-icons.mjs` also draws to make `favicon.svg`, `favicon.ico`, `apple-touch-icon.png` and the extension PNGs. Change the icon there, then rerun the script.
- Used by `AppHeader` (`.logo-mark`), `Wordmark` (full and compact) and `ExtensionIcon`.
