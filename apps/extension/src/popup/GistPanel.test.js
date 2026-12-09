// The popup's gist panel (AIB-173i extension-gist-first), rendered to static
// markup: the All items bar, the Saved back bar, Copy link and the loading body.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import Module, { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";

async function load(file) {
  const result = await build({ entryPoints: [new URL(file, import.meta.url).pathname], bundle: true, platform: "node", format: "cjs",
    external: ["react"], write: false, loader: { ".jsx": "jsx", ".js": "jsx" }, jsx: "transform" });
  const mod = new Module(import.meta.filename);
  mod.filename = import.meta.filename;
  mod.paths = Module._nodeModulePaths(new URL(".", import.meta.url).pathname);
  mod.require = createRequire(import.meta.url);
  mod._compile(result.outputFiles[0].text, import.meta.filename);
  return mod.exports;
}

const { GistPanel } = await load("./GistPanel.jsx");
const GIST = JSON.parse(readFileSync(new URL("../../../../content/gists/gh-appwrite.json", import.meta.url), "utf8"));
const SITE = "https://aibytes.io";
const noop = () => {};
const render = (props) => renderToStaticMarkup(React.createElement(GistPanel, { slug: GIST.slug, gist: GIST, site: SITE, saved: false, onToggleSave: noop, ...props }));

test("a gist from today's edition has the All items bar, its position and up and down", () => {
  const html = render({ onAll: noop, pos: { n: 3, total: 33 }, onPrev: noop, onNext: noop });
  assert.match(html, /ldg-popup-gistbar--all/);
  assert.match(html, /All items<\/button>/);
  assert.match(html, /aria-live="polite"[^>]*>3 of 33</);
  assert.match(html, /aria-label="Previous item"/);
  assert.match(html, /aria-label="Next item"/);
  assert.doesNotMatch(html, /← Today/);
});

test("a gist opened from Saved keeps ← Saved", () => {
  const html = render({ onBack: noop });
  assert.match(html, /← Saved<\/button>/);
  assert.doesNotMatch(html, /All items/);
});

// The copied href is only in the DOM once a copy falls back to the field;
// gistLink's own test in links.test.js covers what it is.
test("the action bar has Copy link, and View on Web is tagged", () => {
  const html = render({ onAll: noop, pos: { n: 1, total: 2 }, onPrev: noop, onNext: noop });
  assert.match(html, /aria-label="Copy link"/);
  assert.match(html, new RegExp(`href="https://aibytes.io/gists/${GIST.slug}\\?utm_source=chrome-extension[^"]*"[^>]*>View on Web`));
});

test("while the gist loads, the bars show around an empty, busy body", () => {
  const html = render({ gist: null, onAll: noop, pos: { n: 1, total: 2 }, onPrev: noop, onNext: noop });
  assert.match(html, /class="ldg-popup__scroll ldg-popup__gist ldg-prose" aria-busy="true"><\/div>/);
  assert.match(html, /All items/);
  assert.match(html, /View on Web/);
});

test("a loaded gist draws its body", () => {
  const html = render({ onAll: noop, pos: { n: 1, total: 2 }, onPrev: noop, onNext: noop });
  assert.doesNotMatch(html, /aria-busy/);
  assert.ok(html.includes(GIST.title.replace(/&/g, "&amp;").slice(0, 10)), "the gist's title");
});
