import assert from "node:assert/strict";
import { test } from "node:test";
import { endCounts, keepReader, readerSequence, startItem, withItem, withTab } from "./reader.js";

// AIB-173i module 5, app-phone-reader: docs/specs/AIB-173i-app-phone-reader.md

// A small edition, deliberately out of rank order in the file.
const ITEMS = [
  { id: "c", rank: 3, category: "repos", gist: "gist-c" },
  { id: "a", rank: 1, category: "news", gist: "gist-a" },
  { id: "h", rank: 2, category: "news", gist: "gist-h", hidden: true },
  { id: "b", rank: 4, category: "repos" },
  { id: "d", rank: 5, category: "hn", gist: "gist-d" },
];
const ids = (items) => items.map((item) => item.id);
const none = () => false;
const readOf = (...read) => (item) => read.includes(item.id);

test("the sequence is the edition in rank order, hidden items left out, items without a gist kept", () => {
  assert.deepEqual(ids(readerSequence(ITEMS, "all")), ["a", "c", "b", "d"]);
});

test("the sequence keeps only the active category", () => {
  assert.deepEqual(ids(readerSequence(ITEMS, "repos")), ["c", "b"]);
  assert.deepEqual(ids(readerSequence(ITEMS, undefined)), ["a", "c", "b", "d"]);
});

test("the sequence of nothing is empty", () => {
  assert.deepEqual(readerSequence(null, "all"), []);
});

const SEQ = readerSequence(ITEMS, "all");

test("?item= naming an item in the sequence starts there, and counts as the reader's opening", () => {
  assert.deepEqual(startItem(SEQ, { search: "?item=b", isRead: none }), { id: "b", counts: true });
});

test("?item= naming no item in the sequence falls through to the next unread", () => {
  assert.deepEqual(startItem(SEQ, { search: "?item=h", isRead: none }), { id: "a", counts: false });
  assert.deepEqual(startItem(SEQ, { search: "?item=nope", isRead: readOf("a") }), { id: "c", counts: false });
});

test("no ?item= starts on the next unread, a default opening that does not count", () => {
  assert.deepEqual(startItem(SEQ, { search: "", isRead: readOf("a", "c") }), { id: "d", counts: false });
});

test("?gist= from desktop starts on the item with that gist, and counts", () => {
  assert.deepEqual(startItem(SEQ, { search: "?gist=gist-c", isRead: none }), { id: "c", counts: true });
});

test("?gist= matching no item in the sequence falls through", () => {
  assert.deepEqual(startItem(SEQ, { search: "?gist=gist-h", isRead: none }), { id: "a", counts: false });
  assert.deepEqual(startItem(readerSequence(ITEMS, "repos"), { search: "?gist=gist-a", isRead: none }), { id: "c", counts: false });
});

test("?item= wins over ?gist=", () => {
  assert.deepEqual(startItem(SEQ, { search: "?gist=gist-c&item=d", isRead: none }), { id: "d", counts: true });
});

test("an item carried across 760px from desktop (its ?gist=) is where the reader starts", () => {
  assert.deepEqual(startItem(SEQ, { search: "?c=all&gist=gist-d", isRead: readOf("a") }), { id: "d", counts: true });
});

test("a row chosen in All items wins over the URL and counts", () => {
  assert.deepEqual(startItem(SEQ, { search: "?item=b", isRead: none, chosen: "d" }), { id: "d", counts: true });
  assert.deepEqual(startItem(SEQ, { search: "?item=b", isRead: none, chosen: "h" }), { id: "b", counts: true });
});

test("every item read: the first item, not counting", () => {
  assert.deepEqual(startItem(SEQ, { search: "", isRead: () => true }), { id: "a", counts: false });
});

test("an empty sequence has no start", () => {
  assert.equal(startItem([], { search: "?item=a", isRead: none }), null);
});

test("the end counts how much of the sequence is read", () => {
  assert.deepEqual(endCounts(SEQ, readOf("a", "b", "h")), { read: 2, total: 4 });
  assert.deepEqual(endCounts([], none), { read: 0, total: 0 });
});

test("withItem writes ?item= over the route and filters, and drops ?gist= and ?tab=", () => {
  assert.equal(withItem({ pathname: "/", search: "" }, "a"), "/?item=a");
  assert.equal(withItem({ pathname: "/2026-12-08/", search: "?c=repos&gist=gist-c&item=c&tab=all" }, "b"), "/2026-12-08/?c=repos&item=b");
  assert.equal(withItem({ pathname: "/", search: "?t=agents,open-source" }, "a"), "/?t=agents,open-source&item=a");
});

test("withTab sets ?tab=all for All items and removes it for Read", () => {
  assert.equal(withTab({ pathname: "/", search: "?c=news&item=a" }, "all"), "/?c=news&item=a&tab=all");
  assert.equal(withTab({ pathname: "/", search: "?c=news&item=a&tab=all" }, "read"), "/?c=news&item=a");
});

test("keepReader carries ?item= and ?tab= into a new filter query", () => {
  assert.equal(keepReader("?c=news&item=a&tab=all", "?c=repos"), "?c=repos&item=a&tab=all");
  assert.equal(keepReader("?c=news", "?c=repos"), "?c=repos");
  assert.equal(keepReader("?tab=all", ""), "?tab=all");
});
