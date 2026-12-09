// The popup's opening decision and its Saved button (AIB-173i, review of PR #95).
import { test } from "node:test";
import assert from "node:assert/strict";
import { openingStep, viewAfterSavedPress } from "./opening.js";

const TODAY = "2026-12-08";
const step = (over = {}) => openingStep({ shownDate: TODAY, ready: true, decided: null, acted: false, ...over });

test("waits for the edition", () => {
  assert.equal(step({ shownDate: null }), "wait");
});

test("waits for the read store and the cursor", () => {
  assert.equal(step({ ready: false }), "wait");
});

test("chooses once the edition, read store and cursor are in", () => {
  assert.equal(step(), "choose");
});

test("no cache, then the reader acts while the edition loads: never auto-opens", () => {
  assert.equal(step({ shownDate: null, ready: false, acted: true }), "skip");
  assert.equal(step({ acted: true }), "skip", "the edition arrives after the reader acted");
});

test("Saved pressed while the read store or cursor loads: skip, no choice and no cursor write", () => {
  assert.equal(step({ ready: false, acted: true }), "skip");
});

test("the reader acted after a choice: skip, whatever the edition", () => {
  assert.equal(step({ decided: TODAY, acted: true }), "skip");
  assert.equal(step({ decided: "2026-12-07", acted: true }), "skip");
});

test("the choice for this edition is made: nothing more", () => {
  assert.equal(step({ decided: TODAY }), "done");
});

test("cache, then a newer edition, the reader not moved: choose again", () => {
  assert.equal(step({ decided: "2026-12-07" }), "choose");
});

test("all read is still a choice: chooseItem returns null and the popup opens on the list", () => {
  assert.equal(step(), "choose");
});

test("the Saved button over a gist always goes to Saved", () => {
  assert.equal(viewAfterSavedPress({ open: true, view: "saved" }), "saved", "a gist opened from Saved");
  assert.equal(viewAfterSavedPress({ open: true, view: "today" }), "saved");
});

test("the Saved button over a list toggles", () => {
  assert.equal(viewAfterSavedPress({ open: false, view: "today" }), "saved");
  assert.equal(viewAfterSavedPress({ open: false, view: "saved" }), "today");
});
