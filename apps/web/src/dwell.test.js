import assert from "node:assert/strict";
import { test } from "node:test";
import { release, sharedDwell } from "./dwell.js";
import { readerTimer } from "./reader.js";

// A clock the test moves, and the reads the timer reports with their surface.
const setup = () => {
  let t = 0;
  const reads = [];
  const dwell = sharedDwell({ now: () => t, onRead: (item, surface) => reads.push(`${item.id}:${surface}`) });
  return { dwell, reads, tick: (ms) => { t += ms; } };
};
const A = { id: "a", gist: "ga" };
const B = { id: "b", gist: "gb" };

test("one dwell crossing 760px both ways is one gist-read, from the surface it ends on", () => {
  const { dwell, reads, tick } = setup();
  const desktop = dwell.surface("desktop");
  const phone = dwell.surface("phone");
  desktop.show(A, { counts: true });
  tick(2000);
  desktop.cross(); // the window narrows: desktop goes, the item is kept
  tick(10000); // between the two surfaces: not on screen, not timed
  phone.show(A, { counts: true }); // the phone reader opens on the same item: not a move
  tick(500);
  assert.deepEqual(reads, []);
  phone.cross(); // and wide again
  desktop.show(A, { counts: true });
  tick(600);
  assert.equal(desktop.elapsed(), 3100);
  desktop.leave(); // j: a move
  assert.deepEqual(reads, ["a:desktop"]);
});

test("a dwell already past 3 seconds is read once, not once per surface", () => {
  const { dwell, reads, tick } = setup();
  const desktop = dwell.surface("desktop");
  const phone = dwell.surface("phone");
  desktop.show(A, { counts: true });
  tick(4000);
  desktop.cross();
  phone.show(A, { counts: true });
  tick(4000);
  phone.show(B, { counts: true }); // the reader moves on
  assert.deepEqual(reads, ["a:phone"]);
  phone.leave();
  assert.deepEqual(reads, ["a:phone"], "B had no time on screen");
});

test("a surface that is not the one on screen cannot leave, hide or resume the item", () => {
  const { dwell, reads, tick } = setup();
  const desktop = dwell.surface("desktop");
  const phone = dwell.surface("phone");
  phone.show(A, { counts: true });
  desktop.hide(); // the desktop home's gate, at phone width
  desktop.leave();
  desktop.cross();
  tick(3000);
  assert.equal(phone.elapsed(), 3000);
  phone.leave();
  assert.deepEqual(reads, ["a:phone"]);
});

test("a crossing to a different item leaves the held one as a move", () => {
  const { dwell, reads, tick } = setup();
  const desktop = dwell.surface("desktop");
  const phone = dwell.surface("phone");
  desktop.show(A, { counts: true });
  tick(3500);
  desktop.cross();
  phone.show(B, { counts: true });
  assert.deepEqual(reads, ["a:desktop"]);
  tick(3000);
  phone.leave();
  assert.deepEqual(reads, ["a:desktop", "b:phone"]);
});

test("closing the page on a default opening held across a crossing does not read it", () => {
  const { dwell, reads, tick } = setup();
  const desktop = dwell.surface("desktop");
  const phone = dwell.surface("phone");
  desktop.show(A, { counts: false });
  tick(5000);
  desktop.cross();
  phone.show(A, { counts: false });
  tick(1000);
  phone.leave({ closed: true });
  assert.deepEqual(reads, []);
});

test("the page's visibility pauses the surface on screen", () => {
  const { dwell, tick } = setup();
  const phone = dwell.surface("phone");
  phone.show(A, { counts: true });
  tick(1000);
  phone.hide();
  tick(5000);
  phone.resume();
  tick(1000);
  assert.equal(phone.elapsed(), 2000);
});

test("the phone reader's timer on the shared one: back from desktop on the same item keeps its time", () => {
  const { dwell, reads, tick } = setup();
  const desktop = dwell.surface("desktop");
  const reader = readerTimer({ timer: dwell.surface("phone") });
  reader.open(A, { counts: true });
  tick(2000);
  reader.cross(); // to desktop
  desktop.show(A, { counts: true });
  tick(500);
  desktop.cross(); // back to the phone
  reader.open(A, { counts: true });
  tick(600);
  reader.leave();
  assert.deepEqual(reads, ["a:phone"]);
});

test("the phone reader going without a crossing (Back, another page) closes: the next item shown does not read the one left", () => {
  const { dwell, reads, tick } = setup();
  const reader = readerTimer({ timer: dwell.surface("phone") });
  const desktop = dwell.surface("desktop");
  reader.open(A, { counts: true });
  tick(1000);
  reader.release({ crossing: false }); // unmounted at phone width
  tick(5000); // the next page: A is not on screen
  desktop.show(B, { counts: true });
  assert.deepEqual(reads, [], "A was on screen for 1s");
  assert.equal(desktop.elapsed(), 0);
});

test("the phone reader going without a crossing closes a default opening unread, and reads one the reader opened past 3s", () => {
  const { dwell, reads, tick } = setup();
  const reader = readerTimer({ timer: dwell.surface("phone") });
  reader.open(A, { counts: false });
  tick(4000);
  reader.release({ crossing: false });
  assert.deepEqual(reads, []);
  reader.open(B, { counts: true });
  tick(4000);
  reader.release({ crossing: false });
  assert.deepEqual(reads, ["b:phone"]);
});

test("the desktop home going without a crossing closes too", () => {
  const { dwell, reads, tick } = setup();
  const desktop = dwell.surface("desktop");
  const phone = dwell.surface("phone");
  desktop.show(A, { counts: true });
  tick(1000);
  release(desktop, { crossing: false }); // useGistHome's cleanup at desktop width
  tick(5000);
  phone.show(B, { counts: true });
  assert.deepEqual(reads, []);
});

test("going because of a crossing still pauses and hands the item over, for both surfaces", () => {
  const { dwell, reads, tick } = setup();
  const desktop = dwell.surface("desktop");
  const reader = readerTimer({ timer: dwell.surface("phone") });
  reader.open(A, { counts: true });
  tick(1500);
  reader.release({ crossing: true });
  tick(9000);
  desktop.show(A, { counts: true });
  tick(1000);
  release(desktop, { crossing: true });
  reader.open(A, { counts: true });
  tick(600);
  assert.deepEqual(reads, []);
  reader.leave();
  assert.deepEqual(reads, ["a:phone"]);
});
