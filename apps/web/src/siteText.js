// Small helpers the built pages share (AIB-171i): the head (pageMeta.js), the
// feed snapshot (feedSnapshot.js) and the gist site (gistSite.js). One copy
// each, so the snapshot's list and the structured data's ItemList cannot drift
// apart. Pure, so `node --test` covers them.
import { rankedItems } from "@aibytes/app-core/order.js";
import { inFeed } from "@aibytes/app-core/visibility.js";
import { SOURCES } from "./filters.js";

/** Text made safe for HTML content and double-quoted attributes. null and undefined are empty. */
export const escapeHtml = (text) => String(text ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The items a reader sees, in rank order: hidden and X rows left out, as the feed does. */
export const visibleItems = (items) => rankedItems(Array.isArray(items) ? items : []).filter(inFeed);

/** Every gist slug counts as having a page, unless the caller knows better. */
export const ANY_GIST = () => true;

/**
 * The desktop home's strings (AIB-173i app-desktop-home), as agreed in
 * docs/ux/prototypes/AIB-173i-gist-first/copy.js (web.*, share.*). Change them there
 * first. GistNav's position and arrow labels are Ledger's defaults, the same copy.
 */
export const HOME_TEXT = Object.freeze({
  reopen: "Show gist", // web.reopen
  next: "Next", // web.next
  copyLink: "Copy link", // share.copy
  linkCopied: "Link copied", // share.copied
});

/** A source key's name: the four feed sources, and X for the weekly X rows. */
export const SOURCE_LABEL = Object.freeze(Object.fromEntries([...SOURCES.map((s) => [s.key, s.label]), ["x", "X"]]));

// The phone reader's strings (AIB-173i app-phone-reader), each by its key in the
// approved prototype's copy.js (docs/ux/prototypes/AIB-173i-gist-first/), passed
// to the Ledger reader component that shows it.
export const READER_TEXT = Object.freeze({
  bar: { posLabel: "{n} of {total}", prevLabel: "Previous item", nextLabel: "Next item" }, // m.count, m.prev, m.next
  slide: { // m.save, m.saved, share.share, share.copy, share.copied, m.source, m.swipe
    save: "Save", saved: "Saved", share: "Share", copy: "Copy link", copied: "Link copied",
    source: "Open {source}", swipe: "Swipe up for the next item",
  },
  tabs: { read: "Read", all: "All items" }, // m.tab.read, m.tab.all
  end: { // m.end.title, m.end.body, m.end.list, m.end.top
    title: "That's the {date} edition.", body: "{read} of {total} read.",
    list: "See all items", top: "Back to the first item",
  },
  unread: "Mark as unread", // web.unmark: the tick on a read row
});
