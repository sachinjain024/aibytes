The undo control on a read item (AIB-173i, choice C3). A read card fades to about 55%; this 16px circled tick stays at full strength at the bottom right, on the source row. Hover or focus shows "Mark as unread"; pressing it calls `onMarkUnread` and the app brings the card back.

```jsx
<ReadTick onMarkUnread={() => markUnread(item.id)} label={t("web.unmark")} />
```

Usually you do not place it yourself: pass `read` and `onMarkUnread` (and `unreadLabel`) to `Card` or `ListRow` and they draw it. The app decides what counts as read and keeps it; Ledger keeps nothing. Without `onMarkUnread` no tick is drawn. The circle is `--control-border`, the check `--text-2`, turning `--text` on hover and focus; the focus ring is the usual 2px ring.
