// The popup's read wiring (AIB-173i extension-gist-first), on a fake clock: the
// dwell timer's leave() is called by the popup itself at 3 seconds, once.
import { test } from "node:test";
import assert from "node:assert/strict";
import { localReadHistory } from "@aibytes/app-core/readHistory.js";
import { popupReader } from "./reading.js";

// A clock and a setTimeout/clearTimeout that only move when told to.
function fakeClock() {
  let now = 0;
  let next = 1;
  const timers = new Map();
  return {
    now: () => now,
    setTimeout: (fn, ms) => { const id = next++; timers.set(id, { at: now + ms, fn }); return id; },
    clearTimeout: (id) => { timers.delete(id); },
    pending: () => timers.size,
    advance(ms) {
      const until = now + ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, t]) => t.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].fn();
      }
      now = until;
    },
  };
}

function setup() {
  const clock = fakeClock();
  const read = [];
  const reader = popupReader({ onRead: (item) => read.push(item.id), now: clock.now, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout });
  return { clock, read, reader };
}

const A = { id: "a", gist: "a-gist" };
const B = { id: "b", gist: "b-gist" };

test("at 3 seconds the popup leaves the item itself and it is read, once", () => {
  const { clock, read, reader } = setup();
  reader.show(A);
  clock.advance(2999);
  assert.deepEqual(read, []);
  clock.advance(1);
  assert.deepEqual(read, ["a"]);
  clock.advance(10000);
  assert.deepEqual(read, ["a"], "no second call while it stays on screen");
  assert.equal(clock.pending(), 0);
});

test("a later move does not count the item a second time", () => {
  const { clock, read, reader } = setup();
  reader.show(A);
  clock.advance(5000);
  reader.show(B);
  reader.leave();
  assert.deepEqual(read, ["a"]);
});

test("a move before 3 seconds marks nothing", () => {
  const { clock, read, reader } = setup();
  reader.show(A);
  clock.advance(2000);
  reader.show(B);
  clock.advance(1500);
  assert.deepEqual(read, [], "B has had only 1.5s");
  reader.leave();
  clock.advance(10000);
  assert.deepEqual(read, []);
  assert.equal(clock.pending(), 0, "leaving clears the timeout");
});

test("the next item gets its own 3 seconds after a move", () => {
  const { clock, read, reader } = setup();
  reader.show(A);
  clock.advance(1000);
  reader.show(B);
  clock.advance(3000);
  assert.deepEqual(read, ["b"]);
});

test("hidden time does not count, and the timeout waits for the rest", () => {
  const { clock, read, reader } = setup();
  reader.show(A);
  clock.advance(2000);
  reader.hide();
  clock.advance(60000);
  assert.deepEqual(read, []);
  reader.resume();
  clock.advance(999);
  assert.deepEqual(read, []);
  clock.advance(1);
  assert.deepEqual(read, ["a"]);
});

test("dispose clears the timeout and marks nothing", () => {
  const { clock, read, reader } = setup();
  reader.show(A);
  clock.advance(2000);
  reader.dispose();
  assert.equal(clock.pending(), 0);
  clock.advance(10000);
  assert.deepEqual(read, []);
});

test("hide and resume with no item are harmless", () => {
  const { clock, read, reader } = setup();
  reader.hide();
  reader.resume();
  clock.advance(5000);
  assert.deepEqual(read, []);
  assert.equal(clock.pending(), 0);
});

test("a gist opened while hidden starts counting on resume", () => {
  const { clock, read, reader } = setup();
  reader.hide();
  reader.show(A);
  clock.advance(5000);
  assert.deepEqual(read, []);
  reader.resume();
  clock.advance(3000);
  assert.deepEqual(read, ["a"]);
});

test("with the real read store, the item is read at 3 seconds with its gist", () => {
  const map = new Map();
  const storage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) };
  const clock = fakeClock();
  const reads = localReadHistory(storage, null, () => 1_765_000_000_000 + clock.now());
  const reader = popupReader({ onRead: (item) => reads.markRead(item), now: clock.now, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout });
  reader.show(A);
  clock.advance(3000);
  assert.equal(reads.isRead(A), true);
  assert.deepEqual(reads.list().map((e) => [e.item_id, e.gist]), [["a", "a-gist"]]);
  assert.equal(reads.isRead(B), false);
});

test("every gist the popup shows counts as the reader's own opening", () => {
  const shown = [];
  const timer = { show: (item, opts) => shown.push([item.id, opts]), leave() {}, hide() {}, resume() {}, elapsed: () => 0 };
  const clock = fakeClock();
  const reader = popupReader({ timer, now: clock.now, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout });
  reader.show(A);
  reader.show(B);
  assert.deepEqual(shown, [["a", { counts: true }], ["b", { counts: true }]]);
});
