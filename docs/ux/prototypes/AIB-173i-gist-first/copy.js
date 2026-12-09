// Every reader-facing string in the AIB-173i prototype (see ../_kit/copy.js).
// The prototype's own narration (the review panel, "Opens in a new tab" notes),
// browser chrome and the edition's own content are not copy and are left out.
import { makeCopy } from "../_kit/copy.js";

export const COPY = makeCopy([
  // Desktop
  { key: "web.count", where: "Desktop › Toolbar › Item count", text: "{count} items" },
  { key: "web.unread", where: "Desktop › Toolbar › Unread count, after the item count", text: "{count} unread" },
  { key: "web.keys", where: "Desktop › Under the feed › Keyboard hint", text: "j and k move between items. Esc closes the gist." },
  { key: "web.read", where: "Read item › Mark at the bottom right, on every surface (C2)", text: "Read", when: o => o.read === "2" },
  { key: "web.unmark", where: "Read item › Tick at the bottom right › Hover label and screen-reader name (C3)", text: "Mark as unread", when: o => o.read === "3" },
  { key: "web.pos", where: "Desktop › Gist panel › Bar › Position", text: "{n} of {total}" },
  { key: "web.prev", where: "Desktop › Gist panel › Bar › Previous item button, label", text: "Previous item" },
  { key: "web.next.label", where: "Desktop › Gist panel › Bar › Next item button, label", text: "Next item" },
  { key: "web.reopen", where: "Desktop › Feed, gist closed › Button to open the selected item's gist again", text: "Show gist" },
  { key: "web.save", where: "Desktop › Gist panel › Save, not saved", text: "Save" },
  { key: "web.saved", where: "Desktop › Gist panel › Save, saved", text: "Saved" },
  { key: "web.next", where: "Desktop › Gist panel › Next item button", text: "Next" },
  { key: "web.end", where: "Desktop › End of the feed", text: "That's the {date} edition." },

  // Share, on every surface
  { key: "share.share", where: "Gist actions › Share button, label (phone and popup)", text: "Share" },
  { key: "share.copy", where: "Gist actions › Copy link button, label", text: "Copy link" },
  { key: "share.copied", where: "Gist actions › After Copy link, a short notice", text: "Link copied" },

  // Phone
  { key: "m.prev", where: "Phone reader › Top bar › Previous item button, label", text: "Previous item" },
  { key: "m.next", where: "Phone reader › Top bar › Next item button, label", text: "Next item" },
  { key: "m.count", where: "Phone reader › Top bar › Position", text: "{n} of {total}" },
  { key: "m.all", where: "Phone reader › Top bar › Button to the list (F1)", text: "All items", when: o => o.mlist === "1" },
  { key: "m.tab.read", where: "Phone › Bottom bar › Reader tab (F2)", text: "Read", when: o => o.mlist === "2" },
  { key: "m.tab.all", where: "Phone › Bottom bar › List tab (F2)", text: "All items", when: o => o.mlist === "2" },
  { key: "m.swipe", where: "Phone reader › First item › Hint at the bottom", text: "Swipe up for the next item" },
  { key: "m.more", where: "Phone reader › Short gist › Button to the full gist (E1)", text: "Read the full gist", when: o => o.mcard === "1" },
  { key: "m.less", where: "Phone reader › Full gist › Button back to the short gist (E1)", text: "Show less", when: o => o.mcard === "1" },
  { key: "m.source", where: "Phone reader › Bottom of each item › Link to the source", text: "Open {source}" },
  { key: "m.save", where: "Phone reader › Bottom of each item › Save, not saved", text: "Save" },
  { key: "m.saved", where: "Phone reader › Bottom of each item › Save, saved", text: "Saved" },
  { key: "m.end.title", where: "Phone reader › Last screen › Title", text: "That's the {date} edition." },
  { key: "m.end.body", where: "Phone reader › Last screen › Body", text: "{read} of {total} read." },
  { key: "m.end.list", where: "Phone reader › Last screen › Button", text: "See all items" },
  { key: "m.end.top", where: "Phone reader › Last screen › Second button", text: "Back to the first item" },
  { key: "m.list.back", where: "Phone list › Top bar › Back to the reader (F1)", text: "← Reader", when: o => o.mlist === "1" },
  { key: "m.list.unread", where: "Phone list › Heading › Unread count", text: "{count} unread" },

  // Extension popup
  { key: "pop.all", where: "Popup › Gist › Bar › Button to the list (replaces the ×)", text: "All items" },
  { key: "pop.pos", where: "Popup › Gist › Position in the edition", text: "{n} of {total}" },
  { key: "pop.nextlabel", where: "Popup › Gist › Bar › Next item button, label", text: "Next item" },
  { key: "pop.prev", where: "Popup › Gist › Bar › Previous item button, label", text: "Previous item" },
  { key: "pop.more", where: "Popup › Short gist › Button to the full gist (H1)", text: "Read the full gist", when: o => o.pdepth === "1" },
  { key: "pop.save", where: "Popup › Gist › Save, not saved", text: "Save" },
  { key: "pop.saved", where: "Popup › Gist › Save, saved", text: "Saved" },
  { key: "pop.site", where: "Popup › Footer and gist › Link to the site", text: "View on Web" },
  { key: "pop.list.head", where: "Popup › List › Heading", text: "Today · {count} unread" },
  { key: "pop.foot.meta", where: "Popup › List › Footer › Edition and count", text: "{date} · {count} items" },
  { key: "pop.done", where: "Popup › Every item read › Title", text: "You've read the {date} edition." },
  { key: "pop.done.body", where: "Popup › Every item read › Body", text: "The next edition is published at 13:30 IST." },
  { key: "pop.signin", where: "Popup › Header › Sign in link", text: "Sign in" },
  { key: "pop.savedbtn", where: "Popup › Header › Saved star button, screen-reader label", text: "Saved items" },
]);

export const t = (key, vars) => COPY.t(key, vars);
