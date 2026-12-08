import assert from "node:assert/strict";
import { test } from "node:test";
import { editionHeading, editionSnapshot, preloadScript, visibleItems, weeklyArchiveSnapshot, weeklyHeading, weeklyIssueSnapshot, withSnapshot } from "./feedSnapshot.js";

const item = (id, rank, extra = {}) => ({ id, title: "Item " + id, summary: "About " + id + ".", url: "https://example.com/" + id, source: "github", category: "repos", rank, hidden: false, ...extra });
const ITEMS = [item("b", 2, { gist: "gh-b" }), item("a", 1), item("h", 3, { hidden: true }), item("x", 4, { category: "x", source: "x" })];
const SHELL = '<html><head></head><body><div id="root"></div></body></html>';

test("the edition heading is the app's own, for any time zone", () => {
  assert.equal(editionHeading("2026-12-07"), "aiBytes_ edition, Monday, December 7, 2026");
  assert.equal(weeklyHeading({ number: 21, title: "Big week" }), "aiBytes_ weekly issue #21: Big week");
});

test("only what a reader sees is listed, in rank order", () => {
  assert.deepEqual(visibleItems(ITEMS).map((i) => i.id), ["a", "b"]);
  assert.deepEqual(visibleItems(undefined), []);
});

test("an edition snapshot has one H1, its items in order, and links on", () => {
  const html = editionSnapshot({ date: "2026-12-07", items: ITEMS, older: { date: "2026-12-06" } });
  assert.equal(html.match(/<h1/g).length, 1);
  assert.match(html, /<h1 class="weekly-archive__title">aiBytes_ edition, Monday, December 7, 2026<\/h1>/);
  assert.ok(html.indexOf("Item a") < html.indexOf("Item b"));
  assert.doesNotMatch(html, /Item h|Item x/);
  // A gist is an internal link; an item without one goes out in a new tab.
  assert.match(html, /<a class="weekly-issue" href="\/gists\/gh-b\/">/);
  assert.match(html, /<a class="weekly-issue" href="https:\/\/example\.com\/a" target="_blank" rel="noopener">/);
  assert.match(html, /<a href="\/2026-12-06\/">← Sun, Dec 6<\/a>/);
  assert.match(html, /<a href="\/weekly\/">Weekly archive<\/a>/);
  assert.match(html, /<span>Trending Dev Projects<\/span><span>GitHub<\/span>/);
});

test("a gist without a page is not linked; the row goes to the item", () => {
  const html = editionSnapshot({ date: "2026-12-07", items: ITEMS, hasGist: () => false });
  assert.doesNotMatch(html, /gists/);
  assert.match(html, /href="https:\/\/example\.com\/b"/);
});

test("the oldest edition has no previous link", () => {
  assert.doesNotMatch(editionSnapshot({ date: "2026-08-27", items: ITEMS }), /←/);
});

test("a weekly issue snapshot names the issue and links to the one before", () => {
  const issue = { number: 21, slug: "issue-21", title: "Big week", description: "Plus more.", published_on: "2026-12-07", items: ITEMS };
  const html = weeklyIssueSnapshot({ issue, older: { slug: "issue-20", number: 20 } });
  assert.match(html, /<h1 class="weekly-archive__title">aiBytes_ weekly issue #21: Big week<\/h1>/);
  assert.match(html, /<a href="\/weekly\/issue-20\/">← Issue #20<\/a>/);
  assert.match(html, /Plus more\./);
});

test("the archive lists every issue, linked at its trailing-slash address", () => {
  const html = weeklyArchiveSnapshot({ issues: [{ number: 2, slug: "issue-2", title: "Two", published_on: "2026-09-07" }, { number: 1, slug: "issue-1", title: "One", published_on: "2026-08-31" }] });
  assert.match(html, /<h1 class="weekly-archive__title">aiBytes_ archive<\/h1>/);
  assert.match(html, /href="\/weekly\/issue-2\/"[\s\S]*href="\/weekly\/issue-1\/"/);
});

test("nothing from the content can break out of the markup or the preload", () => {
  const nasty = item("n", 1, { title: '</a><script>alert(1)</script>', summary: '"><img onerror=x>', gist: 'g"x' });
  const html = editionSnapshot({ date: "2026-12-07", items: [nasty] });
  assert.doesNotMatch(html, /<script>|<img/);
  const pre = preloadScript({ "editions/x.json": { title: "</script><script>alert(1)</script>" } });
  assert.equal(pre.match(/<\/script>/g).length, 1);
  assert.deepEqual(JSON.parse(pre.replace(/^<script[^>]*>|<\/script>$/g, "")), { "editions/x.json": { title: "</script><script>alert(1)</script>" } });
});

test("withSnapshot fills the empty #root and adds the preload after it", () => {
  const html = withSnapshot(SHELL, "<main>m</main>", { "index.json": { a: 1 } });
  assert.match(html, /<div id="root"><main>m<\/main><\/div><script type="application\/json" id="content-preload">\{"index\.json":\{"a":1\}\}<\/script>/);
  assert.throws(() => withSnapshot(html, "again", {}), /no empty #root/);
});
