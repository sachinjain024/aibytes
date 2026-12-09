import assert from "node:assert/strict";
import { test } from "node:test";
import { closeLink, dwellGate, gistAfterFilter, itemParam, moveKey, panelWidth, position, screenOrder, selectedItem, shownGist, stepItem, syncDwell, wireDwell } from "./home.js";
import { dwellTimer } from "@aibytes/app-core/readHistory.js";

test("closeLink: after a move from the default, × or Escape drops the ?gist= the move wrote", () => {
  // The review's steps: load / (the default, nothing in the URL), press j (?gist=b), press Escape.
  assert.equal(closeLink({ linked: null, historyState: null, location: { pathname: "/", search: "" } }), null);
  assert.deepEqual(closeLink({ linked: "gist-b", historyState: null, location: { pathname: "/", search: "?gist=gist-b" } }), { to: "/" });
});

test("closeLink: the filters of the page as it is now are kept, not as it was when the panel opened", () => {
  assert.deepEqual(closeLink({ linked: "gist-b", historyState: null, location: { pathname: "/", search: "?c=repos&gist=gist-b" } }), { to: "/?c=repos" });
});

test("closeLink: Back when this page view pushed the panel open on the same list", () => {
  const location = { pathname: "/", search: "?gist=gist-b" };
  assert.deepEqual(closeLink({ linked: "gist-b", historyState: { gist: true, base: "/" }, location }), { back: true });
  assert.deepEqual(closeLink({ linked: "gist-b", historyState: { gist: true, base: "/?c=news" }, location }), { to: "/" });
});

// The home's timer as FeedShell drives it: syncDwell on every render's item, desktop or not.
function homeTimer() {
  let t = 0;
  const read = [];
  const tracked = [];
  const timer = dwellTimer({ now: () => t, onRead: (item) => { read.push(item.id); tracked.push(["gist-read", { surface: "desktop" }]); } });
  const gate = dwellGate(timer);
  let current = null;
  const at = (desktop, item, counts = false) => { current = syncDwell(timer, gate, current, { desktop, item, counts }); };
  return { timer, read, tracked, at, advance: (ms) => { t += ms; } };
}
const A = { id: "a", gist: "gist-a" };
const B = { id: "b", gist: "gist-b" };

test("syncDwell: a phone-width session never reads or tracks the desktop default, whatever the reader taps", () => {
  const home = homeTimer();
  home.at(false, A); // the default the phone never shows
  home.advance(3500);
  home.at(false, B, true); // a tap on another card: a ?gist= sheet on the phone
  home.advance(5000);
  home.at(false, null); // the sheet closed
  home.advance(5000);
  home.timer.leave({ closed: true }); // the tab closes
  assert.deepEqual(home.read, []);
  assert.deepEqual(home.tracked, []);
});

test("syncDwell: on desktop the default counts from when it shows; a move after 3s reads it", () => {
  const home = homeTimer();
  home.at(true, A);
  home.advance(3000);
  home.at(true, B, true);
  assert.deepEqual(home.read, ["a"]);
});

test("syncDwell: crossing 760px pauses and resumes the same item: not a move, and phone time does not count", () => {
  const home = homeTimer();
  home.at(true, A);
  home.advance(2000);
  home.at(false, A); // to the phone: paused
  home.advance(10000);
  home.at(true, A); // back: resumed, the same item
  assert.deepEqual(home.read, []);
  home.advance(500);
  home.at(true, B, true); // 2.5s on screen in all: not read
  assert.deepEqual(home.read, []);
  home.advance(3000);
  home.at(true, A); // 3s on B
  assert.deepEqual(home.read, ["b"]);
});

test("syncDwell: × on desktop leaves the item", () => {
  const home = homeTimer();
  home.at(true, B, true);
  home.advance(3000);
  home.at(true, null);
  assert.deepEqual(home.read, ["b"]);
});

test("dwellGate: time runs only while the page is visible and the panel is on screen", () => {
  let t = 0;
  const read = [];
  const timer = dwellTimer({ now: () => t, onRead: (item) => read.push(item.id) });
  const gate = dwellGate(timer);
  timer.show(A);
  gate.page(true); t += 5000;
  gate.offScreen(true); t += 5000;
  gate.page(false); t += 5000; // still off screen
  gate.offScreen(false); t += 2000;
  timer.leave();
  assert.deepEqual(read, []);
});

// A page for wireDwell: a document with a visibility state and a window, both event targets.
function page(visibilityState = "visible") {
  const doc = new EventTarget();
  doc.visibilityState = visibilityState;
  const win = new EventTarget();
  return { doc, win };
}
function clockedTimer() {
  let t = 0;
  const read = [];
  const timer = dwellTimer({ now: () => t, onRead: (item) => read.push(item.id) });
  return { timer, read, advance: (ms) => { t += ms; } };
}

test("wireDwell: pagehide on the default opening after 3s marks nothing", () => {
  const { doc, win } = page();
  const { timer, read, advance } = clockedTimer();
  wireDwell(timer, { doc, win });
  timer.show({ id: "a", gist: "gist-a" }, { counts: false });
  advance(3500);
  win.dispatchEvent(new Event("pagehide"));
  assert.deepEqual(read, []);
});

test("wireDwell: pagehide on a gist from the URL or a click after 3s marks it read", () => {
  const { doc, win } = page();
  const { timer, read, advance } = clockedTimer();
  wireDwell(timer, { doc, win });
  timer.show({ id: "b", gist: "gist-b" }, { counts: true });
  advance(3000);
  win.dispatchEvent(new Event("pagehide"));
  assert.deepEqual(read, ["b"]);
});

test("wireDwell: moving on from the default after 3s marks it read; before 3s it does not", () => {
  const { doc, win } = page();
  const { timer, read, advance } = clockedTimer();
  wireDwell(timer, { doc, win });
  timer.show({ id: "a", gist: "gist-a" }, { counts: false });
  advance(2900);
  timer.show({ id: "b", gist: "gist-b" });
  advance(3100);
  timer.leave();
  assert.deepEqual(read, ["b"]);
});

test("wireDwell: time stops while the page is hidden, and a hidden load starts stopped", () => {
  const { doc, win } = page("hidden");
  const { timer, read, advance } = clockedTimer();
  wireDwell(timer, { doc, win });
  timer.show({ id: "a", gist: "gist-a" });
  advance(10000);
  doc.visibilityState = "visible";
  doc.dispatchEvent(new Event("visibilitychange"));
  advance(2000);
  doc.visibilityState = "hidden";
  doc.dispatchEvent(new Event("visibilitychange"));
  advance(10000);
  timer.leave();
  assert.deepEqual(read, []);
});

test("wireDwell: the unwire removes both listeners", () => {
  const { doc, win } = page();
  const { timer, read, advance } = clockedTimer();
  const unwire = wireDwell(timer, { doc, win });
  timer.show({ id: "b", gist: "gist-b" });
  advance(3000);
  unwire();
  win.dispatchEvent(new Event("pagehide"));
  assert.deepEqual(read, []);
});

// An edition in screen order: c has no gist, d shares b's gist.
const ITEMS = [
  { id: "a", gist: "gist-a" },
  { id: "b", gist: "gist-b" },
  { id: "c" },
  { id: "d", gist: "gist-b" },
  { id: "e", gist: "gist-e" },
];
const readOf = (...ids) => (item) => ids.includes(item.id);
const NONE_READ = () => false;

test("screenOrder: Grouped reads category by category, Ranked as ranked", () => {
  const ranked = [{ id: "r1", category: "repos" }, { id: "n1", category: "news" }, { id: "p1", category: "launches" }, { id: "r2", category: "repos" }];
  assert.deepEqual(screenOrder(ranked, "grouped").map((i) => i.id), ["p1", "r1", "r2", "n1"]);
  assert.deepEqual(screenOrder(ranked, "ranked").map((i) => i.id), ["r1", "n1", "p1", "r2"]);
  assert.equal(screenOrder(null, "grouped"), null);
});

test("itemParam: one well-formed ?item= id, else null", () => {
  assert.equal(itemParam("?item=gh-x-2026-11-13"), "gh-x-2026-11-13");
  assert.equal(itemParam("?c=repos&item=ph-chatcut-2026-08-27&gist=a"), "ph-chatcut-2026-08-27");
  assert.equal(itemParam(""), null);
  assert.equal(itemParam("?item="), null);
  assert.equal(itemParam("?item=a&item=b"), null);
  assert.equal(itemParam("?item=" + "a".repeat(201)), null);
  assert.equal(itemParam("?item=%3Cscript%3E"), null);
});

test("shownGist: ?gist= wins, and is not a default opening", () => {
  assert.deepEqual(shownGist({ urlSlug: "gist-e", urlItem: null, closed: false, items: ITEMS, isRead: NONE_READ }), { slug: "gist-e", byDefault: false });
});

test("shownGist: ?gist= wins over ?item=", () => {
  assert.deepEqual(shownGist({ urlSlug: "gist-e", urlItem: "a", closed: false, items: ITEMS, isRead: NONE_READ }), { slug: "gist-e", byDefault: false });
});

test("shownGist: ?gist= still shows after the panel was closed in this page view (a click reopened it)", () => {
  assert.deepEqual(shownGist({ urlSlug: "gist-a", urlItem: null, closed: true, items: ITEMS, isRead: NONE_READ }), { slug: "gist-a", byDefault: false });
});

test("shownGist: ?item= naming an item with a gist opens that gist as a link", () => {
  assert.deepEqual(shownGist({ urlSlug: null, urlItem: "d", closed: false, items: ITEMS, isRead: NONE_READ }), { slug: "gist-b", id: "d", byDefault: false });
});

test("shownGist: ?item= for an item without a gist, or not in the list, is ignored", () => {
  assert.deepEqual(shownGist({ urlSlug: null, urlItem: "c", closed: false, items: ITEMS, isRead: readOf("a") }), { slug: "gist-b", id: "b", byDefault: true });
  assert.deepEqual(shownGist({ urlSlug: null, urlItem: "zz", closed: false, items: ITEMS, isRead: NONE_READ }), { slug: "gist-a", id: "a", byDefault: true });
});

test("shownGist: the item the phone reader was on (?item=) opens on desktop after crossing 760px", () => {
  assert.deepEqual(shownGist({ urlSlug: null, urlItem: "e", closed: false, items: ITEMS, isRead: NONE_READ }), { slug: "gist-e", id: "e", byDefault: false });
});

test("shownGist: with nothing in the URL, the first unread item with a gist opens by default", () => {
  assert.deepEqual(shownGist({ urlSlug: null, urlItem: null, closed: false, items: ITEMS, isRead: readOf("a", "b") }), { slug: "gist-b", id: "d", byDefault: true });
});

test("shownGist: a closed panel stays closed when the URL names no gist", () => {
  assert.equal(shownGist({ urlSlug: null, urlItem: null, closed: true, items: ITEMS, isRead: NONE_READ }), null);
});

test("shownGist: when every item with a gist is read, the first item with a gist opens", () => {
  assert.deepEqual(shownGist({ urlSlug: null, urlItem: null, closed: false, items: ITEMS, isRead: () => true }), { slug: "gist-a", id: "a", byDefault: true });
});

test("shownGist: no item with a gist, or no items yet, means no panel", () => {
  assert.equal(shownGist({ urlSlug: null, urlItem: null, closed: false, items: [{ id: "c" }], isRead: NONE_READ }), null);
  assert.equal(shownGist({ urlSlug: null, urlItem: null, closed: false, items: null, isRead: NONE_READ }), null);
});

test("shownGist: the default stays on `current` while it is in the list, whatever is read meanwhile", () => {
  // a was marked unread with its tick: the panel does not jump back to it.
  assert.deepEqual(shownGist({ urlSlug: null, urlItem: null, closed: false, items: ITEMS, isRead: NONE_READ, current: "e" }), { slug: "gist-e", id: "e", byDefault: true });
  // A category without e: the new list's first unread.
  assert.deepEqual(shownGist({ urlSlug: null, urlItem: null, closed: false, items: ITEMS.slice(0, 4), isRead: readOf("a"), current: "e" }), { slug: "gist-b", id: "b", byDefault: true });
});

test("selectedItem: the id the shown gist names, else the card clicked, else its first card in the list", () => {
  assert.equal(selectedItem(ITEMS, { slug: "gist-b", id: "d", byDefault: false }, null).id, "d");
  assert.equal(selectedItem(ITEMS, { slug: "gist-b", byDefault: false }, { slug: "gist-b", id: "d" }).id, "d");
  assert.equal(selectedItem(ITEMS, { slug: "gist-b", byDefault: false }, { slug: "gist-a", id: "a" }).id, "b");
  assert.equal(selectedItem(ITEMS, { slug: "gist-zz", byDefault: false }, null), null);
  assert.equal(selectedItem(ITEMS, null, null), null);
  assert.equal(selectedItem(null, { slug: "gist-a", byDefault: false }, null), null);
});

test("stepItem: next and previous item with a gist, skipping those without", () => {
  assert.equal(stepItem(ITEMS, "b", 1).id, "d");
  assert.equal(stepItem(ITEMS, "d", -1).id, "b");
  assert.equal(stepItem(ITEMS, "a", 1).id, "b");
});

test("stepItem: nothing past either end", () => {
  assert.equal(stepItem(ITEMS, "a", -1), null);
  assert.equal(stepItem(ITEMS, "e", 1), null);
});

test("stepItem: from an item not in the list (a category dropped it), down goes to the top, up nowhere", () => {
  const news = ITEMS.slice(3);
  assert.equal(stepItem(news, "a", 1).id, "d");
  assert.equal(stepItem(news, "a", -1), null);
  assert.equal(stepItem(null, "a", 1), null);
});

test("position: n of total over the items with a gist in the list", () => {
  assert.deepEqual(position(ITEMS, "a"), { n: 1, total: 4 });
  assert.deepEqual(position(ITEMS, "d"), { n: 3, total: 4 });
  assert.deepEqual(position(ITEMS.slice(3), "d"), { n: 1, total: 2 });
});

test("position: null when the open gist has no card with a gist in the list, so there is never a \"0 of N\"", () => {
  assert.equal(position(ITEMS, "c"), null);
  assert.equal(position(ITEMS, null), null);
  assert.equal(position(ITEMS.slice(3), "a"), null);
  assert.equal(position(null, "a"), null);
});

test("gistAfterFilter: a gist from the URL is kept when its item is in the new list", () => {
  const shown = { slug: "gist-b", byDefault: false };
  assert.equal(gistAfterFilter({ shown, selectedId: "d", nextItems: ITEMS.slice(3) }), "gist-b");
});

test("gistAfterFilter: dropped when its item is not, so the new list's first unread opens", () => {
  const shown = { slug: "gist-b", byDefault: false };
  assert.equal(gistAfterFilter({ shown, selectedId: "b", nextItems: ITEMS.slice(4) }), null);
});

test("gistAfterFilter: an ?item= link is written as ?gist= when it stays (the filter query drops ?item=)", () => {
  const shown = { slug: "gist-e", id: "e", byDefault: false };
  assert.equal(gistAfterFilter({ shown, selectedId: "e", nextItems: ITEMS.slice(4) }), "gist-e");
});

test("gistAfterFilter: a default opening or a closed panel puts nothing in the URL", () => {
  assert.equal(gistAfterFilter({ shown: { slug: "gist-a", id: "a", byDefault: true }, selectedId: "a", nextItems: ITEMS }), null);
  assert.equal(gistAfterFilter({ shown: null, selectedId: null, nextItems: ITEMS }), null);
});

test("gistAfterFilter: a shared ?gist= with no card in the list stays while a card of that gist is in the new list", () => {
  const shown = { slug: "gist-b", byDefault: false };
  assert.equal(gistAfterFilter({ shown, selectedId: null, nextItems: ITEMS.slice(3) }), "gist-b");
  assert.equal(gistAfterFilter({ shown, selectedId: null, nextItems: ITEMS.slice(4) }), null);
});

test("panelWidth: the stored width wins", () => {
  assert.equal(panelWidth(1280, 480), 480);
  assert.equal(panelWidth(1920, 900), 900);
});

test("panelWidth: otherwise 560, or what the rail, a 760px column and the gaps leave, up to 760", () => {
  assert.equal(panelWidth(1280, null), 560);
  assert.equal(panelWidth(1440, null), 560);
  assert.equal(panelWidth(1700, null), 642);
  assert.equal(panelWidth(1920, null), 760);
  assert.equal(panelWidth(2560, undefined), 760);
});

const key = (k, extra = {}) => ({ key: k, target: { closest: () => null }, ...extra });

test("moveKey: j is next, k is previous, anything else nothing", () => {
  assert.equal(moveKey(key("j")), "next");
  assert.equal(moveKey(key("k")), "prev");
  assert.equal(moveKey(key("J", { shiftKey: true })), null);
  assert.equal(moveKey(key("ArrowDown")), null);
});

test("moveKey: ignored with a modifier held", () => {
  for (const mod of ["metaKey", "ctrlKey", "altKey", "shiftKey"]) assert.equal(moveKey(key("j", { [mod]: true })), null, mod);
});

test("moveKey: ignored while typing in a text field", () => {
  const field = { closest: (selector) => (selector.includes("input") ? {} : null) };
  assert.equal(moveKey(key("j", { target: field })), null);
  assert.equal(moveKey(key("k", { target: { isContentEditable: true, closest: () => null } })), null);
});

test("moveKey: ignored while a dialog is open, or once something else handled the key", () => {
  assert.equal(moveKey(key("j"), { dialogOpen: true }), null);
  assert.equal(moveKey(key("j", { defaultPrevented: true })), null);
});

test("moveKey: a target without closest (the document) still moves", () => {
  assert.equal(moveKey({ key: "j", target: null }), "next");
});
