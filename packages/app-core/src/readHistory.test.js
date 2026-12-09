import assert from "node:assert/strict";
import { test } from "node:test";
import { withBlockedStorage } from "./blocked-storage.js";
import {
  asEntry,
  DWELL_MS,
  dwellTimer,
  localReadHistory,
  nextUnread,
  READ_CAP,
  READ_DAYS,
  READ_KEY,
  readEntries,
} from "./readHistory.js";

const memory = (entries = {}) => ({
  entries,
  getItem: (key) => (key in entries ? entries[key] : null),
  setItem: (key, value) => { entries[key] = value; },
});
const broken = {
  getItem() { throw new Error("SecurityError"); },
  setItem() { throw new Error("QuotaExceededError"); },
};
// Another tab's write, as the browser reports it to this one.
const storageEvent = (key) => Object.assign(new Event("storage"), { key });
const stored = (storage) => JSON.parse(storage.entries[READ_KEY]);

const NOW = Date.parse("2026-12-09T08:00:00.000Z");
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const ago = (ms) => new Date(NOW - ms).toISOString();
const clock = (start = NOW) => {
  let t = start;
  const now = () => t;
  now.advance = (ms) => { t += ms; };
  return now;
};

const MONDAY = { id: "hn-48211930-2026-12-08", gist: "2026-12-08-claude-5-launch" };
const WEEKLY = { id: "hn-48211930-issue-20", gist: "2026-12-08-claude-5-launch" };
const NO_GIST = { id: "ph-chatcut-2026-12-08" };

test("the constants are the spec's", () => {
  assert.equal(READ_KEY, "aibytes-read");
  assert.equal(READ_DAYS, 30);
  assert.equal(READ_CAP, 2000);
  assert.equal(DWELL_MS, 3000);
});

test("markRead then isRead round-trips, by id and by gist slug across two items", () => {
  const storage = memory();
  const history = localReadHistory(storage, new EventTarget(), clock());
  assert.equal(history.isRead(MONDAY), false);
  assert.equal(history.isRead(WEEKLY), false);

  assert.deepEqual(history.markRead(MONDAY), { kept: true });
  assert.equal(history.isRead(MONDAY), true);
  assert.equal(history.isRead(WEEKLY), true, "same gist, different id");
  assert.equal(history.isRead(NO_GIST), false);

  assert.deepEqual(history.markRead(NO_GIST), { kept: true });
  assert.equal(history.isRead(NO_GIST), true);
  assert.equal(history.isRead({ id: "other", gist: undefined }), false);

  // Newest first, only the known fields, written to the key.
  assert.deepEqual(stored(storage), [
    { item_id: NO_GIST.id, read_at: new Date(NOW).toISOString() },
    { item_id: MONDAY.id, gist: MONDAY.gist, read_at: new Date(NOW).toISOString() },
  ]);
  assert.deepEqual(history.list(), stored(storage));
  // A fresh store over the same storage (a reload, a new tab) sees it.
  assert.equal(localReadHistory(storage, new EventTarget(), clock()).isRead(WEEKLY), true);
});

test("markRead is a no-op when the item is already read, by id or by gist", () => {
  const storage = memory();
  const history = localReadHistory(storage, new EventTarget(), clock());
  history.markRead(MONDAY);
  const before = history.list();
  assert.deepEqual(history.markRead(MONDAY), { kept: true });
  assert.deepEqual(history.markRead(WEEKLY), { kept: true });
  assert.equal(history.list(), before);
  assert.equal(stored(storage).length, 1);
});

test("markRead adds a gist to an entry read before the item had one, keeping read_at and position", () => {
  const storage = memory({ [READ_KEY]: JSON.stringify([
    { item_id: "other", gist: "g-other", read_at: ago(HOUR) },
    { item_id: MONDAY.id, read_at: ago(DAY) },
  ]) });
  const now = clock();
  const history = localReadHistory(storage, new EventTarget(), now);
  let calls = 0;
  history.subscribe(() => { calls += 1; });
  now.advance(MINUTE);
  assert.deepEqual(history.markRead(MONDAY), { kept: true });
  assert.deepEqual(stored(storage), [
    { item_id: "other", gist: "g-other", read_at: ago(HOUR) },
    { item_id: MONDAY.id, gist: MONDAY.gist, read_at: ago(DAY) },
  ]);
  assert.equal(calls, 1);
  assert.equal(history.isRead(WEEKLY), true, "the weekly copy, with the same gist, now reads as read");
});

test("markUnread on an item that is not read neither writes nor notifies", () => {
  const storage = memory({ [READ_KEY]: JSON.stringify([{ item_id: "other", read_at: ago(HOUR) }]) });
  const history = localReadHistory(storage, new EventTarget(), clock());
  const before = history.list();
  let calls = 0;
  history.subscribe(() => { calls += 1; });
  let writes = 0;
  const setItem = storage.setItem;
  storage.setItem = (...args) => { writes += 1; setItem(...args); };
  assert.deepEqual(history.markUnread(MONDAY), { kept: true });
  assert.equal(writes, 0);
  assert.equal(calls, 0);
  assert.equal(history.list(), before);
});

test("markUnread removes every entry matching by id or gist; isRead is then false for both", () => {
  const storage = memory({ [READ_KEY]: JSON.stringify([
    { item_id: WEEKLY.id, gist: WEEKLY.gist, read_at: ago(HOUR) },
    { item_id: "other", gist: "g-other", read_at: ago(HOUR) },
    { item_id: MONDAY.id, gist: MONDAY.gist, read_at: ago(DAY) },
  ]) });
  const history = localReadHistory(storage, new EventTarget(), clock());
  assert.equal(history.isRead(MONDAY), true);
  assert.equal(history.isRead(WEEKLY), true);

  assert.deepEqual(history.markUnread(MONDAY), { kept: true });
  assert.equal(history.isRead(MONDAY), false);
  assert.equal(history.isRead(WEEKLY), false);
  assert.deepEqual(stored(storage).map((e) => e.item_id), ["other"]);
});

test("invalid JSON, a non-array and malformed entries read as empty or are dropped", () => {
  const good = { item_id: "a", gist: "g-a", read_at: ago(HOUR) };
  const plain = { item_id: "b", read_at: ago(2 * HOUR) };
  const read = (value) => readEntries(memory({ [READ_KEY]: value }), NOW);
  assert.deepEqual(readEntries(memory(), NOW), []);
  assert.deepEqual(read("{not json"), []);
  assert.deepEqual(read(JSON.stringify({ item_id: "a", read_at: ago(HOUR) })), []);
  assert.deepEqual(read(JSON.stringify("[]")), []);
  assert.deepEqual(read(JSON.stringify([
    good,
    plain,
    null,
    "a",
    7,
    { item_id: "", read_at: ago(HOUR) },
    { item_id: 7, read_at: ago(HOUR) },
    { read_at: ago(HOUR) },
    { item_id: "no-time" },
    { item_id: "bad-time", read_at: "yesterday" },
    { item_id: "num-time", read_at: NOW },
    { ...good, read_at: ago(MINUTE) }, // a later duplicate: the first is kept
  ])), [good, plain]);
  // An empty or non-string gist is left off; unknown fields are not carried.
  assert.deepEqual(asEntry({ item_id: "c", gist: "", read_at: ago(HOUR), title: "x" }), { item_id: "c", read_at: ago(HOUR) });
  assert.deepEqual(asEntry({ item_id: "c", gist: 3, read_at: ago(HOUR) }), { item_id: "c", read_at: ago(HOUR) });
  assert.equal(asEntry(null), null);
});

test("a storage that throws: nothing is read, markRead is not kept but holds for the page view", () => {
  assert.deepEqual(readEntries(broken, NOW), []);
  const history = localReadHistory(broken, new EventTarget(), clock());
  assert.equal(history.isRead(MONDAY), false);
  assert.deepEqual(history.markRead(MONDAY), { kept: false });
  assert.equal(history.isRead(MONDAY), true);
  assert.equal(history.isRead(WEEKLY), true);
  assert.deepEqual(history.markUnread(MONDAY), { kept: false });
  assert.equal(history.isRead(MONDAY), false);
});

test("blocked site data, where reading localStorage itself throws, is an in-memory store", () => {
  withBlockedStorage(() => {
    assert.deepEqual(readEntries(), []);
    const history = localReadHistory(undefined, new EventTarget());
    assert.deepEqual(history.markRead(MONDAY), { kept: false });
    assert.equal(history.isRead(MONDAY), true);
  });
});

test("entries more than 30 days old are pruned on read, and written back on the next write", () => {
  const storage = memory({ [READ_KEY]: JSON.stringify([
    { item_id: "fresh", read_at: ago(29 * DAY + 23 * HOUR) },
    { item_id: "stale", read_at: ago(30 * DAY + MINUTE) },
  ]) });
  assert.deepEqual(readEntries(storage, NOW).map((e) => e.item_id), ["fresh"]);

  const history = localReadHistory(storage, new EventTarget(), clock());
  assert.equal(history.isRead({ id: "fresh" }), true);
  assert.equal(history.isRead({ id: "stale" }), false);
  assert.equal(stored(storage).length, 2, "reading does not write");
  history.markRead({ id: "new" });
  assert.deepEqual(stored(storage).map((e) => e.item_id), ["new", "fresh"]);
});

test("a long-open page prunes what has expired since it loaded on its next write", () => {
  const storage = memory({ [READ_KEY]: JSON.stringify([{ item_id: "old", read_at: ago(29 * DAY) }]) });
  const now = clock();
  const history = localReadHistory(storage, new EventTarget(), now);
  now.advance(2 * DAY);
  history.markRead({ id: "new" });
  assert.deepEqual(stored(storage).map((e) => e.item_id), ["new"]);
});

test("the store keeps at most 2,000 entries, dropping the oldest", () => {
  const full = Array.from({ length: READ_CAP + 5 }, (_, i) => ({ item_id: `i-${i}`, read_at: ago(HOUR + i * 1000) }));
  const storage = memory({ [READ_KEY]: JSON.stringify(full) });
  const read = readEntries(storage, NOW);
  assert.equal(read.length, READ_CAP);
  assert.equal(read.at(-1).item_id, `i-${READ_CAP - 1}`);

  const history = localReadHistory(storage, new EventTarget(), clock());
  history.markRead({ id: "newest" });
  const after = stored(storage);
  assert.equal(after.length, READ_CAP);
  assert.equal(after[0].item_id, "newest");
  assert.equal(after.at(-1).item_id, `i-${READ_CAP - 2}`);
});

test("list() is the same array until a change", () => {
  const history = localReadHistory(memory(), new EventTarget(), clock());
  const before = history.list();
  assert.equal(history.list(), before);
  history.markRead(MONDAY);
  const after = history.list();
  assert.notEqual(after, before);
  assert.equal(history.list(), after);
});

test("subscribers hear own writes and other tabs' storage events for the key or null, not other keys", () => {
  const storage = memory();
  const tab = new EventTarget();
  const history = localReadHistory(storage, tab, clock());
  let calls = 0;
  const unsubscribe = history.subscribe(() => { calls += 1; });

  history.markRead(MONDAY);
  assert.equal(calls, 1);
  history.markUnread(MONDAY);
  assert.equal(calls, 2);

  // Another tab marks the weekly item read.
  storage.entries[READ_KEY] = JSON.stringify([{ item_id: WEEKLY.id, gist: WEEKLY.gist, read_at: ago(MINUTE) }]);
  tab.dispatchEvent(storageEvent(READ_KEY));
  assert.equal(calls, 3);
  assert.equal(history.isRead(MONDAY), true);

  tab.dispatchEvent(storageEvent("aibytes-saves"));
  assert.equal(calls, 3);

  // All storage cleared.
  delete storage.entries[READ_KEY];
  tab.dispatchEvent(storageEvent(null));
  assert.equal(calls, 4);
  assert.equal(history.isRead(MONDAY), false);

  unsubscribe();
  history.markRead(MONDAY);
  tab.dispatchEvent(storageEvent(READ_KEY));
  assert.equal(calls, 4);
});

test("nextUnread: from the top, after an id, wrapping, skipping items without a gist", () => {
  const items = [
    { id: "a", gist: "g-a" },
    { id: "b" },
    { id: "c", gist: "g-c" },
    { id: "d", gist: "g-d" },
  ];
  const read = new Set(["c"]);
  const isRead = (item) => read.has(item.id);
  assert.equal(nextUnread(items, isRead), items[0]);
  assert.equal(nextUnread(items, isRead, "a"), items[3], "skips b (no gist) and c (read)");
  assert.equal(nextUnread(items, isRead, "d"), items[0], "wraps to the top");
  assert.equal(nextUnread(items, isRead, "missing"), items[0], "an unknown id starts at the top");
  read.add("a");
  assert.equal(nextUnread(items, isRead, "d"), items[3], "wraps all the way round to itself");
});

test("nextUnread is null when every item with a gist is read, and on an empty list", () => {
  const items = [{ id: "a", gist: "g-a" }, { id: "b" }];
  assert.equal(nextUnread(items, (item) => item.id === "a"), null);
  assert.equal(nextUnread(items, (item) => item.id === "a", "a"), null);
  assert.equal(nextUnread([], () => false), null);
  assert.equal(nextUnread([{ id: "b" }], () => false), null);
});

const timer = () => {
  const now = clock();
  const reads = [];
  return { now, reads, dwell: dwellTimer({ now, onRead: (item) => reads.push(item.id) }) };
};

test("dwellTimer: leaving under 3s does not call onRead; at 3s it does", () => {
  const { now, reads, dwell } = timer();
  dwell.show(MONDAY);
  now.advance(DWELL_MS - 1);
  assert.equal(dwell.elapsed(), DWELL_MS - 1);
  dwell.leave();
  assert.deepEqual(reads, []);

  dwell.show(NO_GIST);
  now.advance(DWELL_MS);
  assert.deepEqual(reads, [], "never on its own");
  dwell.leave();
  assert.deepEqual(reads, [NO_GIST.id]);
  assert.equal(dwell.elapsed(), 0, "nothing current after leave");
  dwell.leave();
  assert.deepEqual(reads, [NO_GIST.id], "a second leave does nothing");
});

test("dwellTimer: hidden time is not counted", () => {
  const { now, reads, dwell } = timer();
  dwell.show(MONDAY);
  now.advance(2000);
  dwell.hide();
  now.advance(60_000);
  assert.equal(dwell.elapsed(), 2000);
  dwell.resume();
  now.advance(999);
  dwell.leave();
  assert.deepEqual(reads, []);

  dwell.show(MONDAY);
  now.advance(2000);
  dwell.hide();
  now.advance(5000);
  dwell.resume();
  now.advance(1000);
  dwell.leave();
  assert.deepEqual(reads, [MONDAY.id]);
});

test("dwellTimer: a default opening (counts: false) is read once the reader leaves after 3s", () => {
  const { now, reads, dwell } = timer();
  dwell.show(MONDAY, { counts: false });
  now.advance(DWELL_MS);
  assert.deepEqual(reads, []);
  dwell.leave();
  assert.deepEqual(reads, [MONDAY.id]);
});

test("dwellTimer: closing a default opening (counts: false) after 3s does not read it", () => {
  const { now, reads, dwell } = timer();
  dwell.show(MONDAY, { counts: false });
  now.advance(DWELL_MS);
  dwell.leave({ closed: true });
  assert.deepEqual(reads, []);
  assert.equal(dwell.elapsed(), 0, "nothing current after the close");
});

test("dwellTimer: closing a gist the reader opened (counts: true) after 3s reads it", () => {
  const { now, reads, dwell } = timer();
  dwell.show(MONDAY, { counts: true });
  now.advance(DWELL_MS);
  dwell.leave({ closed: true });
  assert.deepEqual(reads, [MONDAY.id]);

  dwell.show(WEEKLY);
  now.advance(DWELL_MS);
  dwell.leave({ closed: true });
  assert.deepEqual(reads, [MONDAY.id, WEEKLY.id], "counts defaults to true");
});

test("dwellTimer: closing under 3s reads nothing, whichever kind of opening", () => {
  const { now, reads, dwell } = timer();
  dwell.show(MONDAY);
  now.advance(DWELL_MS - 1);
  dwell.leave({ closed: true });
  dwell.show(WEEKLY, { counts: false });
  now.advance(DWELL_MS - 1);
  dwell.leave({ closed: true });
  assert.deepEqual(reads, []);
});

test("dwellTimer: a show of a new item leaves a default opening as a move, not a close", () => {
  const { now, reads, dwell } = timer();
  dwell.show(MONDAY, { counts: false });
  now.advance(DWELL_MS);
  dwell.show(NO_GIST);
  assert.deepEqual(reads, [MONDAY.id]);
});

test("dwellTimer: show of a second item leaves the first", () => {
  const { now, reads, dwell } = timer();
  dwell.show(MONDAY);
  now.advance(DWELL_MS);
  dwell.show(NO_GIST);
  assert.deepEqual(reads, [MONDAY.id]);
  assert.equal(dwell.elapsed(), 0);
  now.advance(1000);
  dwell.show(WEEKLY);
  assert.deepEqual(reads, [MONDAY.id], "the second was under 3s");
});
