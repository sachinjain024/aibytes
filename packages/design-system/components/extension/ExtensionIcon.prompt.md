The aiBytes_ Chrome extension's icon, as the toolbar shows it: `BrandIcon` (AIB-173i), which at the usual 14 to 24px is its small form, S2: the blue bolt tile on its orange shadow, no white outline. Use it wherever the UI points at the extension: the onboarding page's "Select [icon] in the toolbar to open today's edition", the pin animation's toolbar, and the install box in the sidebar.

```jsx
<span>Select <ExtensionIcon size={20} /> in the toolbar</span>
<ExtensionIcon size={24} title="aiBytes_ for Chrome" />
```

It is a logo, not a themed mark: the colours are fixed and the same in light and dark, and it is never recoloured with tokens. Without `title` it is `aria-hidden`, because the text beside it names it. It is not the Wordmark's `icon` variant.

Chrome's toolbar and the store take PNGs, not SVG: `assets/extension/icon-{16,32,48,128}.png` (small at 16 and 32, raised at 48 and 128), made with the site's favicons from `components/brand/brandIcon.js` by `node scripts/brand-icons.mjs`. Rerun that only if the icon changes.
