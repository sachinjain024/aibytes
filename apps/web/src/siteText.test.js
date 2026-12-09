import assert from "node:assert/strict";
import { test } from "node:test";
import { ANY_GIST, escapeHtml, HOME_TEXT, SOURCE_LABEL, visibleItems } from "./siteText.js";
import { visibleItems as snapshotItems } from "./feedSnapshot.js";

test("escapeHtml makes text safe for content and double-quoted attributes; null is empty", () => {
  assert.equal(escapeHtml(`<a href="x">&</a>`), "&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;");
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(undefined), "");
  assert.equal(escapeHtml(21), "21");
});

test("the snapshot and the structured data share one visibleItems", () => {
  assert.equal(snapshotItems, visibleItems);
  const items = [{ id: "b", rank: 2, category: "repos" }, { id: "a", rank: 1, category: "news" }, { id: "h", rank: 3, hidden: true, category: "repos" }, { id: "x", rank: 4, category: "x" }];
  assert.deepEqual(visibleItems(items).map((i) => i.id), ["a", "b"]);
  assert.deepEqual(visibleItems(null), []);
});

test("HOME_TEXT is the agreed copy from the AIB-173i prototype", async () => {
  const { t } = await import("../../../docs/ux/prototypes/AIB-173i-gist-first/copy.js");
  const agreed = { reopen: "web.reopen", next: "web.next", copyLink: "share.copy", linkCopied: "share.copied" };
  assert.deepEqual(Object.keys(HOME_TEXT), Object.keys(agreed));
  for (const [name, key] of Object.entries(agreed)) assert.equal(HOME_TEXT[name], t(key), key);
  assert.ok(Object.isFrozen(HOME_TEXT));
});

test("SOURCE_LABEL names the four feed sources and X; ANY_GIST says yes", () => {
  assert.deepEqual(SOURCE_LABEL, { producthunt: "Product Hunt", hackernews: "Hacker News", github: "GitHub", techcrunch: "TechCrunch", x: "X" });
  assert.ok(Object.isFrozen(SOURCE_LABEL));
  assert.equal(ANY_GIST("anything"), true);
});
