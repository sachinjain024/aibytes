import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_IMAGE, editionHead, editionTitle, gistHead, HOME_HEAD, ONBOARDING_HEAD, PRIVACY_HEAD, SAVED_HEAD, WEEKLY_ARCHIVE_HEAD, weeklyArchiveHead, weeklyIssueHead, withHead } from "./pageMeta.js";

const SHELL = `<!doctype html>
<html lang="en">
  <head>
    <meta name="description" content="The latest in AI for developers." />
    <title>aiBytes_</title>
  </head>
  <body><div id="root"></div></body>
</html>`;

const ENTRY = {
  number: 16,
  slug: "issue-16",
  title: "🪤 A backdoored Claude Code extension & Anthropic's \"S-1\"",
  description: "Plus Google's Genie 4 <world model>.",
};

test("an issue page carries its own title, description and canonical URL", () => {
  const html = withHead(SHELL, weeklyIssueHead(ENTRY));
  assert.match(html, /<title>aiBytes_ #16: 🪤 A backdoored Claude Code extension &amp; Anthropic's &quot;S-1&quot;<\/title>/);
  assert.match(html, /<meta name="description" content="Plus Google's Genie 4 &lt;world model&gt;\." \/>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/aibytes\.io\/weekly\/issue-16\/" \/>/);
  assert.match(html, /<meta property="og:url" content="https:\/\/aibytes\.io\/weekly\/issue-16\/" \/>/);
  assert.equal(html.match(/<title>/g).length, 1);
  assert.equal(html.match(/name="description"/g).length, 1);
});

test("the tags land inside the head, before the body", () => {
  const html = withHead(SHELL, weeklyIssueHead(ENTRY));
  assert.ok(html.indexOf('rel="canonical"') < html.indexOf("</head>"));
});

test("an issue with no description still gets one", () => {
  const head = weeklyIssueHead({ ...ENTRY, description: "" });
  assert.equal(head.description, "Issue #16 of aiBytes_, the week in AI for developers.");
});

test("the archive is canonical at /weekly", () => {
  assert.equal(WEEKLY_ARCHIVE_HEAD.url, "https://aibytes.io/weekly/");
});

test("a $ in the title is kept literally, not read as a replacement pattern", () => {
  const html = withHead(SHELL, { title: "Costs $& more", description: "d", url: "https://aibytes.io/weekly/" });
  assert.match(html, /<title>Costs \$&amp; more<\/title>/);
});

test("the Saved page is titled and kept out of search engines", () => {
  const html = withHead(SHELL, SAVED_HEAD);
  assert.match(html, /<title>aiBytes_ · Saved<\/title>/);
  assert.match(html, /<meta name="robots" content="noindex" \/>/);
  assert.ok(html.indexOf('name="robots"') < html.indexOf("</head>"));
});

test("a page without robots gets no robots tag", () => {
  assert.doesNotMatch(withHead(SHELL, weeklyIssueHead(ENTRY)), /name="robots"/);
  assert.doesNotMatch(withHead(SHELL, WEEKLY_ARCHIVE_HEAD), /name="robots"/);
});

test("the onboarding page is titled, canonical at /extension-onboarding, and noindex", () => {
  const html = withHead(SHELL, ONBOARDING_HEAD);
  assert.match(html, /<title>aiBytes_ · Chrome extension<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/aibytes\.io\/extension-onboarding\/" \/>/);
  assert.match(html, /<meta name="robots" content="noindex" \/>/);
});

test("the privacy page is titled, canonical at /privacy, and indexable", () => {
  const html = withHead(SHELL, PRIVACY_HEAD);
  assert.match(html, /<title>aiBytes_ · Privacy<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/aibytes\.io\/privacy\/" \/>/);
  assert.doesNotMatch(html, /name="robots"/);
});

const LEDE = "TinyEval is a 300-line Python file that runs prompt evaluations against any OpenAI-compatible endpoint, with no dependencies to install and a table you can read.";
const GIST = {
  slug: "hn-show-hn-tinyeval", kind: "hn", depth: "full", title: "Show HN: TinyEval – an eval harness in one file",
  lede: LEDE, source_url: "https://news.ycombinator.com/item?id=50443587", image: { type: "none" },
  created_at: "2026-08-27T08:04:10Z", updated_at: "2026-08-28T09:00:00Z",
  appearances: [{ item_id: "hn-tinyeval", edition_date: "2026-08-27" }],
};

test("a full gist page is titled, described, canonical and indexable", () => {
  const head = gistHead(GIST);
  assert.equal(head.title, "Show HN: TinyEval – an eval harness in one file · aiBytes_");
  assert.equal(head.url, "https://aibytes.io/gists/hn-show-hn-tinyeval/");
  assert.equal(head.robots, undefined);
  assert.ok(head.description.length <= 156);
  assert.ok(head.description.endsWith("…"));
  assert.ok(LEDE.startsWith(head.description.slice(0, -1).trimEnd()));
  const html = withHead(SHELL, head);
  assert.doesNotMatch(html, /name="robots"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/aibytes\.io\/gists\/hn-show-hn-tinyeval\/" \/>/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image" \/>/);
});

test("a short lede is used as it is, and cut only at a word boundary", () => {
  const short = "A short lede that stands alone and says what the thing is in one go.";
  assert.equal(gistHead({ ...GIST, lede: short }).description, short);
  const cut = gistHead({ ...GIST, lede: "word ".repeat(60).trim() }).description;
  assert.match(cut, /^(word )*word…$/);
});

test("a full gist carries one Article block that says what it is based on", () => {
  const head = gistHead(GIST);
  assert.equal(head.jsonLd["@type"], "Article");
  assert.equal(head.jsonLd.headline, GIST.title);
  assert.equal(head.jsonLd.isBasedOn, GIST.source_url);
  assert.equal(head.jsonLd.datePublished, GIST.created_at);
  assert.equal(head.jsonLd.dateModified, GIST.updated_at);
  assert.equal(head.jsonLd.mainEntityOfPage, head.url);
  const html = withHead(SHELL, head);
  // The Article, then the gist's breadcrumbs (AIB-171i).
  assert.equal(html.match(/application\/ld\+json/g).length, 2);
  assert.equal(html.match(/"@type":"Article"/g).length, 1);
  assert.equal(html.match(/"@type":"BreadcrumbList"/g).length, 1);
});

test("a brief or preview gist is noindex with no structured data, but still shares", () => {
  for (const depth of ["brief", "preview"]) {
    const head = gistHead({ ...GIST, depth });
    assert.equal(head.robots, "noindex", depth);
    assert.equal(head.jsonLd, undefined, depth);
    const html = withHead(SHELL, head);
    assert.match(html, /<meta name="robots" content="noindex" \/>/);
    assert.match(html, /rel="canonical"/);
    assert.match(html, /og:title/);
    assert.doesNotMatch(html, /ld\+json/);
  }
});

test("an X preview with no lede is described from the post", () => {
  const head = gistHead({ slug: "x-a-b", kind: "x_post", depth: "preview", title: "A post", image: { type: "none" },
    preview: { author_name: "Ada", author_handle: "@ada", text: "Evals are the new unit tests, and nobody is writing them yet." },
    created_at: GIST.created_at, updated_at: GIST.updated_at, appearances: [] });
  assert.equal(head.description, "Ada on X: Evals are the new unit tests, and nobody is writing them yet.");
});

test("a gist with no picture of its own shares the site's card, with its size and alt text (AIB-171i)", () => {
  const html = withHead(SHELL, gistHead(GIST));
  assert.match(html, /<meta property="og:image" content="https:\/\/aibytes\.io\/og-image\.png" \/>/);
  assert.match(html, /<meta property="og:image:width" content="1200" \/>/);
  assert.match(html, /<meta property="og:image:height" content="630" \/>/);
  assert.match(html, /<meta property="og:image:alt" content="aiBytes_: /);
  assert.equal(DEFAULT_IMAGE.image, "https://aibytes.io/og-image.png");
});

test("every page without an image of its own gets the site's card as a large preview", () => {
  for (const head of [HOME_HEAD, WEEKLY_ARCHIVE_HEAD, PRIVACY_HEAD, weeklyIssueHead(ENTRY), editionHead("2026-12-07", [])]) {
    const html = withHead(SHELL, head);
    assert.match(html, /<meta property="og:image" content="https:\/\/aibytes\.io\/og-image\.png" \/>/, head.url);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image" \/>/, head.url);
    assert.equal(html.match(/og:image"/g).length, 1, head.url);
  }
});

test("nothing from a gist can break out of the head", () => {
  const nasty = { ...GIST, title: 'Say "hi" </title><script>x</script> & <b>', lede: 'A lede with "quotes", <angle> brackets & </script><script>alert(1)</script> that is long enough to count.',
    source_url: 'https://example.com/?a="1"&b=<2>' };
  const html = withHead(SHELL, gistHead(nasty));
  assert.equal(html.match(/<title>/g).length, 1);
  assert.doesNotMatch(html, /<script>x<\/script>|<script>alert/);
  assert.equal(html.match(/<script type="application\/ld\+json">/g).length, 2);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  for (const block of blocks) assert.doesNotMatch(block, /<\/script|<!--|<(?!\\)/);
  const [article, crumbs] = blocks.map((block) => JSON.parse(block));
  assert.equal(article.headline, nasty.title);
  assert.equal(crumbs.itemListElement.at(-1).name, nasty.title);
});

test("a thumbnail is a large share card; a logo or avatar gives way to the site's card (AIB-171i)", () => {
  const thumb = withHead(SHELL, gistHead({ ...GIST, image: { type: "thumbnail", url: "https://techcrunch.com/a.jpg" } }));
  assert.match(thumb, /<meta property="og:image" content="https:\/\/techcrunch\.com\/a\.jpg" \/>/);
  assert.match(thumb, /<meta name="twitter:card" content="summary_large_image" \/>/);
  for (const type of ["logo", "avatar"]) {
    const card = withHead(SHELL, gistHead({ ...GIST, image: { type, url: "https://ph-files.imgix.net/a.png" } }));
    assert.match(card, /<meta property="og:image" content="https:\/\/aibytes\.io\/og-image\.png" \/>/, type);
    assert.doesNotMatch(card, /ph-files/, type);
    assert.match(card, /<meta name="twitter:card" content="summary_large_image" \/>/, type);
  }
});

test("a figure wins the share preview, with its alt text, as a large card (AIB-167e)", () => {
  const figure = { url: "https://aibytes.io/gist-images/a.jpg", alt: "The announcement post" };
  const html = withHead(SHELL, gistHead({ ...GIST, image: { type: "logo", url: "https://ph-files.imgix.net/a.png" }, figure }));
  assert.match(html, /<meta property="og:image" content="https:\/\/aibytes\.io\/gist-images\/a\.jpg" \/>/);
  assert.match(html, /<meta property="og:image:alt" content="The announcement post" \/>/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image" \/>/);
  assert.doesNotMatch(html, /ph-files/);
});

// AIB-171i: the home page and each edition page have their own head.
const edItem = (id, rank, extra = {}) => ({ id, title: "Item " + id, rank, category: "repos", hidden: false, ...extra });

test("the home page is titled for search, canonical at /, and indexable", () => {
  const html = withHead(SHELL, HOME_HEAD);
  assert.ok(HOME_HEAD.title.length <= 60, HOME_HEAD.title);
  assert.match(html, /<link rel="canonical" href="https:\/\/aibytes\.io\/" \/>/);
  assert.match(html, /<meta property="og:url" content="https:\/\/aibytes\.io\/" \/>/);
  assert.doesNotMatch(html, /name="robots"/);
});

test("an edition page names its day and its top three visible items, in rank order", () => {
  const items = [edItem("c", 3), edItem("a", 1), edItem("h", 2, { hidden: true }), edItem("x", 4, { category: "x" }), edItem("b", 5), edItem("d", 6)];
  const head = editionHead("2026-12-07", items);
  assert.equal(head.title, "AI for developers, Dec 7, 2026 · aiBytes_");
  assert.equal(head.title, editionTitle("2026-12-07"));
  assert.equal(head.url, "https://aibytes.io/2026-12-07/");
  assert.equal(head.description, "Dec 7, 2026: Item a; Item c; Item b and 1 more. AI launches, repos, threads and news for developers.");
});

test("an edition description is cut at a word, and an empty edition still has one", () => {
  const long = Array.from({ length: 5 }, (_, i) => edItem("n" + i, i + 1, { title: "A rather long item title that goes on for a while " + i }));
  const head = editionHead("2026-12-07", long);
  assert.ok(head.description.length <= 156, head.description);
  assert.ok(head.description.endsWith("…"));
  assert.equal(editionHead("2026-12-07", []).description, "Dec 7, 2026. AI launches, repos, threads and news for developers.");
});

test("two editions never share a title or description", () => {
  const a = editionHead("2026-12-06", [edItem("a", 1)]);
  const b = editionHead("2026-12-07", [edItem("a", 1)]);
  assert.notEqual(a.title, b.title);
  assert.notEqual(a.description, b.description);
});

// AIB-171i item 4: structured data on every indexable page.
const ldBlocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test("the home page names the site and its publisher, one node each", () => {
  const [graph] = ldBlocks(withHead(SHELL, HOME_HEAD));
  const [site, org] = graph["@graph"];
  assert.equal(site["@type"], "WebSite");
  assert.equal(site.url, "https://aibytes.io/");
  assert.equal(site.publisher["@id"], org["@id"]);
  assert.equal(org["@type"], "Organization");
  assert.equal(org.logo.url, "https://aibytes.io/apple-touch-icon.png");
});

test("an edition is a CollectionPage listing what a reader sees, with breadcrumbs", () => {
  const items = [edItem("b", 2, { gist: "gh-b" }), edItem("a", 1, { url: "https://example.com/a" }), edItem("h", 3, { hidden: true })];
  const [page, crumbs] = ldBlocks(withHead(SHELL, editionHead("2026-12-07", items)));
  assert.equal(page["@type"], "CollectionPage");
  assert.equal(page.url, "https://aibytes.io/2026-12-07/");
  assert.equal(page.datePublished, "2026-12-07");
  assert.equal(page.isPartOf["@id"], "https://aibytes.io/#website");
  assert.equal(page.mainEntity.numberOfItems, 2);
  assert.deepEqual(page.mainEntity.itemListElement.map((e) => [e.position, e.name, e.url]),
    [[1, "Item a", "https://example.com/a"], [2, "Item b", "https://aibytes.io/gists/gh-b/"]]);
  assert.deepEqual(crumbs.itemListElement.map((e) => e.item), ["https://aibytes.io/", "https://aibytes.io/2026-12-07/"]);
});

test("an edition item whose gist has no page is listed by its own URL", () => {
  const head = editionHead("2026-12-07", [edItem("b", 1, { gist: "gh-b", url: "https://example.com/b" })], () => false);
  assert.equal(head.jsonLd.mainEntity.itemListElement[0].url, "https://example.com/b");
});

test("a weekly issue built with its items is a CollectionPage; the app's call stays plain", () => {
  assert.equal(weeklyIssueHead(ENTRY).jsonLd, undefined);
  const head = weeklyIssueHead({ ...ENTRY, published_on: "2026-11-23" }, [edItem("a", 1)]);
  assert.equal(head.jsonLd["@type"], "CollectionPage");
  assert.equal(head.jsonLd.datePublished, "2026-11-23");
  assert.deepEqual(head.breadcrumbs.map((c) => c.url), ["https://aibytes.io/", "https://aibytes.io/weekly/", "https://aibytes.io/weekly/issue-16/"]);
});

test("the archive lists its issues, newest first", () => {
  const head = weeklyArchiveHead([{ number: 2, slug: "issue-2", title: "Two" }, { number: 1, slug: "issue-1", title: "One" }]);
  assert.equal(head.title, WEEKLY_ARCHIVE_HEAD.title);
  assert.deepEqual(head.jsonLd.mainEntity.itemListElement.map((e) => e.url), ["https://aibytes.io/weekly/issue-2/", "https://aibytes.io/weekly/issue-1/"]);
});

test("a gist's breadcrumbs go through the edition, or the archive and issue, it first appeared in", () => {
  const day = gistHead(GIST).breadcrumbs.map((c) => c.url);
  assert.equal(day[0], "https://aibytes.io/");
  assert.equal(day.at(-1), "https://aibytes.io/gists/hn-show-hn-tinyeval/");
  const weekly = gistHead({ ...GIST, appearances: [{ item_id: "w", issue_slug: "issue-9" }] }).breadcrumbs.map((c) => c.url);
  assert.deepEqual(weekly.slice(1, 3), ["https://aibytes.io/weekly/", "https://aibytes.io/weekly/issue-9/"]);
  assert.equal(gistHead(GIST).jsonLd.publisher.logo.url, "https://aibytes.io/apple-touch-icon.png");
  assert.equal(gistHead(GIST).jsonLd.image, "https://aibytes.io/og-image.png");
});

test("a gist that shares its title carries its suffix in <title> and og:title, not in its headline", () => {
  const head = gistHead(GIST, { titleSuffix: "Hacker News" });
  assert.equal(head.title, "Show HN: TinyEval – an eval harness in one file (Hacker News) · aiBytes_");
  assert.equal(head.jsonLd.headline, GIST.title);
  assert.equal(gistHead(GIST).title, "Show HN: TinyEval – an eval harness in one file · aiBytes_");
});
