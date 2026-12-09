import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { anchorShift, endCounts, gistWindow, keepReader, observedCurrent, planAll, planRead, readerSequence, readerTimer, startItem, withItem, withTab } from "./reader.js";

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

test("All items is pushed, marked so the way back can pop it", () => {
  assert.deepEqual(planAll({ pathname: "/", search: "?item=a" }), { to: "/?item=a&tab=all", state: { readerTab: true } });
});

test("back to the reader pops the All items entry when this page pushed it, so Back then leaves the reader", () => {
  assert.deepEqual(planRead({ readerTab: true }, { pathname: "/", search: "?item=a&tab=all" }, "b"), { back: true });
  assert.deepEqual(planRead({ readerTab: true }, { pathname: "/", search: "?tab=all" }, null), { back: true });
});

test("back to the reader replaces the URL when All items was a link or a reload", () => {
  assert.deepEqual(planRead(null, { pathname: "/", search: "?c=news&tab=all" }, "b"), { to: "/?c=news&item=b", replace: true });
  assert.deepEqual(planRead(null, { pathname: "/", search: "?c=news&item=a&tab=all" }, null), { to: "/?c=news&item=a", replace: true });
});

// Late-loading gists must not move the reader off its start (review finding 2).
test("until the reader's first own interaction, the observer never changes the current item", () => {
  assert.equal(observedCurrent({ current: "c", interacted: false }, "a"), null);
  assert.equal(observedCurrent({ current: "c", interacted: false }, "end"), null);
});

test("after it, a slide reaching the line becomes current; the same slide is no change", () => {
  assert.equal(observedCurrent({ current: "c", interacted: true }, "b"), "b");
  assert.equal(observedCurrent({ current: "c", interacted: true }, "c"), null);
});

test("growth above the current slide is added to the scroll, so it stays put; growth at or below it is not", () => {
  const changes = [{ index: 0, delta: 300 }, { index: 1, delta: -40 }, { index: 2, delta: 900 }, { index: 3, delta: 50 }];
  assert.equal(anchorShift(changes, 2), 260);
  assert.equal(anchorShift(changes, 0), 0);
  assert.equal(anchorShift([], 5), 0);
});

test("gists load for the item on screen and two either side, nearest first and below first, items without a gist skipped", () => {
  const seq = ["a", "b", null, "d", "e", "f", "g"].map((gist, i) => ({ id: "i" + i, ...(gist ? { gist } : {}) }));
  assert.deepEqual(gistWindow(seq, 3), ["d", "e", "f", "b"], "below before above: a load below never moves the slide on screen");
  assert.deepEqual(gistWindow(seq, 0), ["a", "b"]);
  assert.deepEqual(gistWindow(seq, 6), ["g", "f", "e"]);
  assert.deepEqual(gistWindow(seq, 7), ["g", "f"], "the end screen: the last items");
  assert.deepEqual(gistWindow(seq, -1), []);
});

// The no-flash guard (T5.4): index.html's head script marks only a daily
// edition, not a weekly, saved or gist page, and not ?tab=all.
test("the head script marks daily editions on a phone as reader-pending, and nothing else", () => {
  const shell = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const script = shell.match(/<script>\s*\/\/ The phone reader[\s\S]*?<\/script>/);
  assert.ok(script, "no reader guard in index.html");
  // Runs the script against a fake page; `timers` collects its setTimeout calls.
  const load = (pathname, search = "", narrow = true) => {
    const classes = new Set();
    const timers = [];
    const run = new Function("location", "matchMedia", "document", "setTimeout", script[0].replace(/<\/?script>/g, ""));
    run({ pathname, search }, () => ({ matches: narrow }),
      { documentElement: { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } } },
      (fn, ms) => timers.push({ fn, ms }));
    return { classes, timers };
  };
  const marked = (...args) => load(...args).classes.has("reader-pending");
  for (const page of ["/", "/2026-12-08", "/2026-12-08/"]) assert.equal(marked(page), true, page);
  assert.equal(marked("/", "?c=news&item=a"), true);
  assert.equal(marked("/", "?tab=all"), false);
  assert.equal(marked("/", "", false), false, "desktop");
  for (const page of ["/weekly/", "/weekly/issue-19/", "/saved/", "/gists/x/", "/privacy/"]) assert.equal(marked(page), false, page);
});

test("if the app never comes, the head script unmarks the page after 4s, with a timer, not a CSS animation", () => {
  const shell = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const script = shell.match(/<script>\s*\/\/ The phone reader[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g, "");
  const classes = new Set();
  const timers = [];
  new Function("location", "matchMedia", "document", "setTimeout", script)(
    { pathname: "/", search: "" }, () => ({ matches: true }),
    { documentElement: { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } } },
    (fn, ms) => timers.push({ fn, ms }));
  assert.ok(classes.has("reader-pending"));
  assert.equal(timers.length, 1);
  assert.equal(timers[0].ms, 4000);
  timers[0].fn();
  assert.equal(classes.has("reader-pending"), false, "the list shows");
});

test("reader.css hides the snapshot only until the reader is up, and uses no animation (reduced motion turns them all off)", () => {
  const css = readFileSync(new URL("./reader.css", import.meta.url), "utf8");
  const rule = css.match(/\.reader-pending:not\(\.is-reading\) #root > \[data-snapshot\] \{([^}]*)\}/);
  assert.ok(rule, "no guard rule");
  assert.match(rule[1], /visibility: hidden;/);
  assert.doesNotMatch(css, /animation\s*:|@keyframes/);
});

test("All items keeps room for the tabs at their measured height, which grows with the text size", () => {
  const css = readFileSync(new URL("./reader.css", import.meta.url), "utf8");
  assert.match(css, /\.phone-tabs-space \{ height: var\(--phone-tabs-h,/);
  assert.match(css, /scroll-padding-bottom: var\(--phone-tabs-h,/);
  const ledger = readFileSync(new URL("../../../packages/design-system/components/components.css", import.meta.url), "utf8");
  assert.match(ledger, /\.ldg-reader-tabs__list\{[^}]*min-height:56px/, "the tabs grow with their text");
  assert.doesNotMatch(ledger, /\.ldg-reader-tabs__list\{[^}]*[^-]height:56px/);
});

// The page's one dwell timer, as the reader drives it.
function clock() {
  let t = 0;
  return { now: () => t, tick: (ms) => { t += ms; } };
}
const A = { id: "a", gist: "gist-a" };
const B = { id: "b", gist: "gist-b" };
const timed = () => {
  const c = clock();
  const read = [];
  return { c, read, timer: readerTimer({ now: c.now, onRead: (item) => read.push(item.id) }) };
};

test("a default start shown with counts: false is not read when the page closes, even after 3s", () => {
  const { c, read, timer } = timed();
  timer.open(A, { counts: false });
  c.tick(5000);
  timer.closed();
  assert.deepEqual(read, []);
});

test("a moved-to item is read on close after 3s, and moving on reads the one left", () => {
  const { c, read, timer } = timed();
  timer.open(A, { counts: false });
  c.tick(3000);
  timer.open(B, { counts: true }); // a swipe: A is left as a move
  c.tick(3000);
  timer.closed();
  assert.deepEqual(read, ["a", "b"]);
});

test("under 3s nothing is read; hidden time does not count", () => {
  const { c, read, timer } = timed();
  timer.open(A, { counts: true });
  c.tick(2000);
  timer.hidden(true);
  c.tick(60000);
  timer.hidden(false);
  c.tick(500);
  timer.open(B);
  assert.deepEqual(read, []);
});

test("crossing 760px is not a move: opening the item already on screen keeps its time and counts", () => {
  const { c, read, timer } = timed();
  timer.open(A, { counts: false });
  c.tick(2000);
  timer.open(A, { counts: true }); // the reader mounts again on the same item
  assert.equal(timer.current(), "a");
  c.tick(1500);
  timer.closed();
  assert.deepEqual(read, [], "still the default opening");
  assert.equal(timer.current(), null);
});

test("crossing 760px keeps the time on screen: 2s before and 1.5s after add up to a read", () => {
  const { c, read, timer } = timed();
  timer.open(A, { counts: false });
  c.tick(2000);
  timer.open(A, { counts: true }); // the reader mounts again on the same item
  c.tick(1500);
  timer.leave();
  assert.deepEqual(read, ["a"], "3.5s across the crossing");
});

test("leaving for All items or the end screen is a move", () => {
  const { c, read, timer } = timed();
  timer.open(A, { counts: false });
  c.tick(3000);
  timer.leave();
  assert.deepEqual(read, ["a"]);
  assert.equal(timer.current(), null);
});

test("after a close the page can come back from the back-forward cache on the same item", () => {
  const { c, read, timer } = timed();
  timer.open(A, { counts: true });
  c.tick(1000);
  timer.closed();
  timer.restored();
  assert.equal(timer.current(), "a");
  c.tick(3000);
  timer.leave();
  assert.deepEqual(read, ["a"]);
});
