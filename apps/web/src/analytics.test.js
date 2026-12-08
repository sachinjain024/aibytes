import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import { track } from "./analytics.js";

// AIB-145y gist-analytics: docs/specs/AIB-145y-gist-analytics.md

afterEach(() => { delete globalThis.umami; });

test("no tracker loaded: does nothing and does not throw", () => {
  assert.doesNotThrow(() => track("gist-panel-open", { slug: "hn-x", page: "daily" }));
});

test("tracker loaded: passes the name and data through", () => {
  const calls = [];
  globalThis.umami = { track: (name, data) => calls.push([name, data]) };
  track("gist-panel-open", { slug: "hn-x", page: "weekly" });
  assert.deepEqual(calls, [["gist-panel-open", { slug: "hn-x", page: "weekly" }]]);
});

test("a tracker that throws, or is not a function, never breaks the page", () => {
  globalThis.umami = { track: () => { throw new Error("blocked"); } };
  assert.doesNotThrow(() => track("gist-panel-open"));
  globalThis.umami = { track: "not a function" };
  assert.doesNotThrow(() => track("gist-panel-open"));
  globalThis.umami = null;
  assert.doesNotThrow(() => track("gist-panel-open"));
});

// Every page the build writes starts from index.html (editionPages() in
// vite.config.js), so the tag here is the tag on every page.
const shell = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const tag = shell.match(/<script[^>]*cloud\.umami\.is[^>]*><\/script>/);

test("the shell carries the Umami tag, deferred, for this site", () => {
  assert.ok(tag, "no Umami script tag in index.html");
  assert.match(tag[0], /\bdefer\b/);
  assert.match(tag[0], /src="https:\/\/cloud\.umami\.is\/script\.js"/);
  assert.match(tag[0], /data-website-id="3bafe9de-d5cd-44f1-8e47-92a2083d53b2"/);
});

test("the tag runs on aibytes.io only, so dev and local builds record nothing", () => {
  assert.match(tag[0], /data-domains="aibytes\.io"/);
});

test("the tag keeps the query string, which carries the UTM tags", () => {
  assert.doesNotMatch(tag[0], /data-exclude-search/);
});

// /privacy has to say what the tag does (AIB-145y T3). The page lives in
// App.jsx, so check its source rather than render the whole app.
const app = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");

test("/privacy names Umami and no longer claims no analytics", () => {
  assert.doesNotMatch(app, /runs no analytics/);
  assert.match(app, /uses <a href="https:\/\/umami\.is">Umami<\/a>/);
  assert.match(app, /changes every month/);
});

test("/privacy describes the Chrome extension without bringing back the no-analytics claim (AIB-76n T23)", () => {
  assert.match(app, /<h2 className="ldg-section-h">The Chrome extension<\/h2>/);
  assert.match(app, /reads nothing from the pages you visit\s+and sends no analytics events/);
  assert.match(app, /Removing the extension from Chrome deletes\s+everything it keeps there/);
});

test("the app never identifies a reader to the analytics tool", () => {
  // saves.js lives in @aibytes/app-core (spec AIB-76n app-core) and is still the site's.
  for (const name of ["App.jsx", "analytics.js", "account.js", "../../../packages/app-core/src/saves.js"]) {
    const src = readFileSync(new URL("./" + name, import.meta.url), "utf8");
    assert.doesNotMatch(src, /umami\.identify|\.identify\(/, name);
  }
});

test("/privacy lists every service that handles reader data", () => {
  const section = app.slice(app.indexOf("Services that handle your data"), app.indexOf(">Questions<"));
  for (const name of ["GitHub", "Google Cloud", "Umami", "Substack", "Slack"]) {
    assert.match(section, new RegExp(`<strong>${name}</strong>`), name);
  }
});

test("/privacy no longer names Google Fonts: the site serves its own fonts (AIB-171i)", () => {
  const page = app.slice(app.indexOf(">Reading<"), app.indexOf(">Questions<"));
  assert.doesNotMatch(page, /Google Fonts/);
});

// Google's sign-in consent screen links to /privacy, so its date must move with
// its text (AIB-171i review). The policy's text, less its date line, is pinned
// by a hash beside the date it was last changed. If this fails, the policy was
// edited: bump "Last changed" in App.jsx to the day it ships, then record that
// date and the new hash (the message prints it) here.
const POLICY = { lastChanged: "8 December 2026", hash: "97e1bc65da2c6e2b" };

test("/privacy's \"Last changed\" date moves with its text", () => {
  const start = app.indexOf('<article className="app-privacy">');
  const body = app.slice(start, app.indexOf("</article>", start));
  assert.match(body, new RegExp(`<p>Last changed ${POLICY.lastChanged}\\.</p>`), "the page shows the recorded date");
  const hash = createHash("sha256").update(body.replace(/<p>Last changed [^<]*<\/p>/, "")).digest("hex").slice(0, 16);
  assert.equal(hash, POLICY.hash, `the policy text changed: bump "Last changed" in App.jsx and set POLICY to { lastChanged: "<that date>", hash: "${hash}" }`);
});
