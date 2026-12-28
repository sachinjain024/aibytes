The sidebar: categories with counts on the left of the feed, the footer links and Subscribe at its foot. On desktop the selected category carries a faint gradient and soft shadow, the one sanctioned exception to Ledger's flat, shadowless surfaces; do not reuse that treatment elsewhere. It replaced `SideNav` and `Footer`; it has no date picker, because the date picker is in the `Toolbar`.

```jsx
<Sidebar categories={[{ key: "launches", label: "New Products", count: 3 }]} count={32} active="all" onCategory={setCategory}
  open={menuOpen} onClose={() => setMenuOpen(false)}
  links={[{ label: "Newsletter", href: newsletterUrl }, { label: "Why this?", href: aboutUrl, onClick: trackAbout }, { label: "Privacy", href: "/privacy/" }]}
  subscribeUrl="https://newsletter.aibytes.io/subscribe" />
```

Saves: pass `onSaved` to add a LIBRARY section under the categories with one Saved row (filled star in `--save`, the count, category styling). It shows at every count, 0 included, so readers know saving exists. While the Saved page is showing, pass `savedActive`; the Saved row becomes the current one and no category is marked.

```jsx
<Sidebar … onSaved={openSaved} savedCount={saves.length} savedActive={page === "saved"} />
```

On phones it is the drawer the `AppHeader` menu button opens (pass the same open state to both); it renders its own backdrop. Put live links first and not-yet-live ones (no `href`) last. Mark a page of the site itself `internal: true` (the Weekly Archive): it opens in the same tab, with the archive icon and no outward arrow; every other link opens in a new tab. Pass an optional `onClick` handler on any internal or external link to receive the anchor click event. Entries without an `href` remain plain text. Leave GitHub out when the AppHeader already links it.

`promo` puts a box first in the footer, above the links (AIB-76n): the extension's `ExtensionPromo`, passed only in a desktop Chromium browser that hasn't installed it and hasn't dismissed the box. Without it, the rail renders as before.
