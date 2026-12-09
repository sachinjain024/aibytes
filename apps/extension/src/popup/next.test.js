import { test } from "node:test";
import assert from "node:assert/strict";
import { LAST_KEY, asLast, chooseItem, gistItems, readLast, writeLast } from "./next.js";

// Today's edition in rank order: four items with a gist, one without.
const ITEMS = [
  { id: "a", gist: "a-gist" },
  { id: "b", gist: "b-gist" },
  { id: "plain" },
  { id: "c", gist: "c-gist" },
  { id: "d", gist: "d-gist" },
];
const TODAY = "2026-12-08";
const readOf = (...ids) => (item) => ids.includes(item.id);
const none = () => false;

// chrome.storage.local, just enough for the cursor.
function fakeChrome(initial = {}) {
  const data = { ...initial };
  return {
    data,
    storage: {
      local: {
        get: async (key) => (key in data ? { [key]: data[key] } : {}),
        set: async (values) => { Object.assign(data, values); },
      },
    },
  };
}

test("first open of the day: the top-ranked item with a gist", () => {
  assert.equal(chooseItem({ items: ITEMS, isRead: none, last: null, date: TODAY }).id, "a");
});

test("the next open: the next unread item after the last one shown", () => {
  const last = { date: TODAY, item_id: "a" };
  assert.equal(chooseItem({ items: ITEMS, isRead: none, last, date: TODAY }).id, "b");
});

test("the next open skips items without a gist and items already read", () => {
  const last = { date: TODAY, item_id: "b" };
  assert.equal(chooseItem({ items: ITEMS, isRead: readOf("c"), last, date: TODAY }).id, "d");
});

test("after the last item it wraps to the top", () => {
  const last = { date: TODAY, item_id: "d" };
  assert.equal(chooseItem({ items: ITEMS, isRead: readOf("a"), last, date: TODAY }).id, "b");
});

test("an unread last item comes round again once the others are read", () => {
  const last = { date: TODAY, item_id: "b" };
  assert.equal(chooseItem({ items: ITEMS, isRead: readOf("a", "c", "d"), last, date: TODAY }).id, "b");
});

test("a cursor from another edition is ignored: from the top", () => {
  const last = { date: "2026-12-07", item_id: "c" };
  assert.equal(chooseItem({ items: ITEMS, isRead: none, last, date: TODAY }).id, "a");
});

test("a cursor naming an item no longer in the edition starts from the top", () => {
  const last = { date: TODAY, item_id: "gone" };
  assert.equal(chooseItem({ items: ITEMS, isRead: readOf("a"), last, date: TODAY }).id, "b");
});

test("every item with a gist read: null, the list with the done state", () => {
  const last = { date: TODAY, item_id: "a" };
  assert.equal(chooseItem({ items: ITEMS, isRead: readOf("a", "b", "c", "d"), last, date: TODAY }), null);
});

test("an edition with no gists: null", () => {
  assert.equal(chooseItem({ items: [{ id: "x" }, { id: "y", gist: "" }], isRead: none, last: null, date: TODAY }), null);
});

test("an empty edition: null", () => {
  assert.equal(chooseItem({ items: [], isRead: none, last: null, date: TODAY }), null);
});

test("asLast keeps a well-formed cursor and only its two fields", () => {
  assert.deepEqual(asLast({ date: TODAY, item_id: "a", extra: 1 }), { date: TODAY, item_id: "a" });
});

test("asLast refuses anything else", () => {
  for (const bad of [null, undefined, "x", 3, [], {}, { date: TODAY }, { item_id: "a" }, { date: "yesterday", item_id: "a" },
    { date: TODAY, item_id: "" }, { date: TODAY, item_id: 4 }, { date: 20261208, item_id: "a" }]) {
    assert.equal(asLast(bad), null, JSON.stringify(bad));
  }
});

test("a corrupt cursor counts as none: from the top", () => {
  assert.equal(chooseItem({ items: ITEMS, isRead: none, last: { date: TODAY, item_id: 7 }, date: TODAY }).id, "a");
});

test("gistItems keeps the items with a gist, in order", () => {
  assert.deepEqual(gistItems(ITEMS).map((i) => i.id), ["a", "b", "c", "d"]);
});

test("readLast: the stored cursor", async () => {
  const chrome = fakeChrome({ [LAST_KEY]: { date: TODAY, item_id: "b" } });
  assert.deepEqual(await readLast(chrome), { date: TODAY, item_id: "b" });
});

test("readLast: missing or corrupt is null", async () => {
  assert.equal(await readLast(fakeChrome()), null);
  assert.equal(await readLast(fakeChrome({ [LAST_KEY]: "{oops" })), null);
});

test("readLast: a storage that rejects is null", async () => {
  const chrome = { storage: { local: { get: async () => { throw new Error("no"); } } } };
  assert.equal(await readLast(chrome), null);
});

test("writeLast stores { date, item_id } under aibytes-popup-last", async () => {
  const chrome = fakeChrome();
  await writeLast(chrome, { date: TODAY, item_id: "c" });
  assert.equal(LAST_KEY, "aibytes-popup-last");
  assert.deepEqual(chrome.data[LAST_KEY], { date: TODAY, item_id: "c" });
  assert.deepEqual(await readLast(chrome), { date: TODAY, item_id: "c" });
});

test("writeLast does not throw when the storage rejects", async () => {
  const chrome = { storage: { local: { set: async () => { throw new Error("full"); } } } };
  const warn = console.warn;
  console.warn = () => {};
  try {
    await writeLast(chrome, { date: TODAY, item_id: "c" });
  } finally {
    console.warn = warn;
  }
});
