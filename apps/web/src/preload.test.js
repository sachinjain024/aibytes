import assert from "node:assert/strict";
import { test } from "node:test";
import { createPreload } from "./preload.js";

const doc = (text) => ({ getElementById: (id) => (id === "content-preload" && text !== null ? { textContent: text } : null) });

test("a preloaded file is handed out once, then the app fetches", () => {
  const take = createPreload(doc(JSON.stringify({ "index.json": { editions: [] } })));
  assert.deepEqual(take("index.json"), { editions: [] });
  assert.equal(take("index.json"), undefined);
});

test("a file the page did not embed is undefined", () => {
  assert.equal(createPreload(doc(JSON.stringify({ "index.json": {} })))("editions/2026-12-07.json"), undefined);
});

test("no block, a broken block, an array, or no document is no preload and never throws", () => {
  for (const d of [doc(null), doc("{not json"), doc("[1]"), null, {}]) assert.equal(createPreload(d)("index.json"), undefined);
});

test("inherited names are not files", () => {
  assert.equal(createPreload(doc("{}"))("constructor"), undefined);
});
