// The built site, on fixture content: the gist pages, the sitemap and robots.txt
// (spec AIB-145y-app-gist-pages, T25). It runs a real `vite build` against a
// content tree written to a temp dir, so it takes several seconds.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, existsSync, writeFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const web = path.resolve(here, "..");
const vite = path.join(path.dirname(createRequire(import.meta.url).resolve("vite/package.json")), "bin", "vite.js");

const LEDE = "TinyEval is a 300-line Python file that runs prompt evaluations against any OpenAI-compatible endpoint.";
const item = (id, rank, extra = {}) => ({
  id, title: "Item " + id, summary: "About item " + id + ".", url: "https://example.com/" + id, source: "hackernews", source_url: "https://news.ycombinator.com/item?id=" + rank,
  category: "hn_threads", tags: [], image: { type: "none" }, rank, hidden: false, ...extra,
});
const gist = (slug, depth, itemId, extra = {}) => ({
  schema_version: 1, slug, kind: "hn", source: "hackernews", category: "hn_threads", title: "Gist " + slug, url: "https://example.com/" + slug,
  source_url: "https://news.ycombinator.com/item?id=" + slug.length, image: { type: "none" }, tags: [], depth,
  lede: depth === "preview" ? undefined : LEDE + " (" + slug + ")", sections: [{ key: "key_points", points: ["One point for " + slug + "."] }],
  links: [{ role: "destination", title: "Example", url: "https://example.com/" + slug }],
  appearances: [{ item_id: itemId, edition_date: "2026-08-27" }], created_at: "2026-08-27T08:00:00Z", updated_at: "2026-08-28T09:00:00Z", ...extra,
});

let dir;
let out;
let build;
const read = (...p) => readFileSync(path.join(out, ...p), "utf8");

before(() => {
  dir = mkdtempSync(path.join(tmpdir(), "aibytes-gist-build-"));
  const content = path.join(dir, "content");
  out = path.join(dir, "dist");
  for (const sub of ["editions", "gists", "weekly/issues"]) mkdirSync(path.join(content, sub), { recursive: true });
  const w = (file, data) => writeFileSync(path.join(content, file), JSON.stringify(data));
  w("index.json", { schema_version: 1, editions: [{ date: "2026-08-27", path: "editions/2026-08-27.json" }] });
  w("editions/2026-08-27.json", { schema_version: 1, date: "2026-08-27", items: [item("full", 1, { gist: "full-one" }), item("brief", 2), item("gone", 3, { hidden: true }), item("other", 4, { front_page: true }), item("more", 5, { gist: "no-such-gist" })] });
  w("weekly/index.json", { schema_version: 1, issues: [] });
  w("tags.json", { schema_version: 1, groups: [] });
  w("gists/full-one.json", gist("full-one", "full", "full"));
  w("gists/brief-one.json", gist("brief-one", "brief", "brief"));
  w("gists/hidden-one.json", gist("hidden-one", "full", "gone"));
  w("gists/index.json", { schema_version: 1, gists: [] });
  build = spawnSync(process.execPath, [vite, "build", "--outDir", out, "--emptyOutDir"], { cwd: web, env: { ...process.env, AIBYTES_CONTENT: content }, encoding: "utf8" });
});

after(() => rmSync(dir, { recursive: true, force: true }));

test("the build succeeds", () => {
  assert.equal(build.status, 0, build.stdout + build.stderr);
});

test("a full gist's page holds its text, its head and its structured data, with no script needed", () => {
  const page = read("gists", "full-one", "index.html");
  assert.match(page, new RegExp(LEDE.slice(0, 60)));
  assert.match(page, /<h1[^>]*>Gist full-one<\/h1>/);
  assert.match(page, /One point for full-one\./);
  assert.match(page, /<title>Gist full-one · aiBytes_<\/title>/);
  assert.match(page, /<link rel="canonical" href="https:\/\/aibytes\.io\/gists\/full-one\/" \/>/);
  assert.match(page, /application\/ld\+json/);
  assert.doesNotMatch(page, /name="robots"/);
  assert.match(page, /<div id="root"><div class="app-shell redesign"/);
});

test("the page links back and offers more from the same edition, not the gist's own item or a hidden one", () => {
  const page = read("gists", "full-one", "index.html");
  assert.match(page, /href="\/2026-08-27\/">← Back to Thu, Aug 27</);
  assert.match(page, /More from Thu, Aug 27/);
  assert.match(page, /Item other/);
  assert.match(page, /Item more/);
  assert.doesNotMatch(page, /Item gone/);
  assert.doesNotMatch(page, />Item full</);
});

test("the server markup already holds what the browser will render first: the save row and the theme toggle", () => {
  const page = read("gists", "full-one", "index.html");
  assert.match(page, /class="gist-actions"/);
  assert.match(page, /<button type="button" class="gist-save-label">Save<\/button>/);
  assert.doesNotMatch(page, /Added to your Saved items/);
  assert.match(page, /id="themeToggle"[^>]*aria-label="Switch to dark theme"/);
});

test("a More from row carries the Front page label when its item was on the HN front page", () => {
  assert.match(read("gists", "full-one", "index.html"), /Front page[\s\S]*Item other|Item other[\s\S]*Front page/);
});

const titleLink = (slug, title) => read("gists", slug, "index.html").match(new RegExp(`<h3>(<a [^>]*>)${title}</a></h3>`))[1];

test("a More from row with a gist opens that gist in the same tab; one without opens the source in a new tab (AIB-158v)", () => {
  // brief-one's page lists the "full" item, whose gist is full-one; full-one's page lists "brief", which has none.
  assert.equal(titleLink("brief-one", "Item full"), '<a href="/gists/full-one/">');
  const source = titleLink("full-one", "Item brief");
  assert.match(source, /href="https:\/\/example\.com\/brief[^"]*"/);
  assert.match(source, /target="_blank"/);
});

test("a More from row whose gist has no page opens the source, in the markup and in the data the browser hydrates (AIB-158v)", () => {
  const link = titleLink("full-one", "Item more");
  assert.match(link, /href="https:\/\/example\.com\/more[^"]*"/);
  assert.match(link, /target="_blank"/);
  assert.doesNotMatch(read("gists", "full-one", "index.html"), /no-such-gist/);
});

test("the Subscribe button opens the newsletter in a new tab, tagged with ref=aiBytes_", () => {
  const page = read("gists", "full-one", "index.html");
  const link = page.match(/<a [^>]*weekly-subscribe__action[^>]*>/)[0];
  assert.match(link, /href="https:\/\/newsletter\.aibytes\.io\/subscribe\?ref=aiBytes_"/);
  assert.match(link, /target="_blank"/);
  assert.doesNotMatch(link, /rel=/, "browsers already treat _blank as noopener, and the target is ours");
});

test("the shell sets no theme of its own until the browser has mounted, so a dark reader never sees it flash light", () => {
  const page = read("gists", "full-one", "index.html");
  assert.match(page, /<div class="app-shell redesign">/);
  assert.doesNotMatch(page, /app-shell redesign" data-theme/);
});

test("the page carries its own data, escaped, for the browser to take over", () => {
  const page = read("gists", "full-one", "index.html");
  const block = page.match(/<script type="application\/json" id="gist-data">([\s\S]*?)<\/script>/)[1];
  assert.doesNotMatch(block, /</);
  const data = JSON.parse(block);
  assert.equal(data.gist.slug, "full-one");
  assert.deepEqual(data.more.map((i) => i.id), ["brief", "other", "more"]);
});

test("a brief gist has a page that says noindex, with no structured data", () => {
  const page = read("gists", "brief-one", "index.html");
  assert.match(page, /<meta name="robots" content="noindex" \/>/);
  assert.doesNotMatch(page, /ld\+json/);
  assert.match(page, new RegExp(LEDE.slice(0, 60)));
});

test("a hidden gist has no page", () => {
  assert.equal(existsSync(path.join(out, "gists", "hidden-one", "index.html")), false);
});

test("the sitemap lists the full gist and the edition, not the brief or hidden one", () => {
  const xml = read("sitemap.xml");
  assert.match(xml, /<loc>https:\/\/aibytes\.io\/gists\/full-one\/<\/loc><lastmod>2026-08-28<\/lastmod>/);
  assert.match(xml, /<loc>https:\/\/aibytes\.io\/2026-08-27\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/aibytes\.io\/<\/loc>/);
  assert.doesNotMatch(xml, /brief-one|hidden-one|saved|privacy/);
});

// GitHub Pages serves a directory's index.html at the trailing-slash address and
// 301s the bare one, so a sitemap address without the slash is a redirect (AIB-171i).
test("every sitemap address is a built page at its trailing-slash URL, and a page's canonical is that URL", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 3);
  for (const loc of locs) {
    const { origin, pathname } = new URL(loc);
    assert.equal(origin, "https://aibytes.io", loc);
    assert.ok(pathname.endsWith("/"), loc + " has no trailing slash");
    const file = path.join(out, ...pathname.split("/").filter(Boolean), "index.html");
    assert.ok(existsSync(file), loc + " has no index.html in dist/");
    const canonical = /<link rel="canonical" href="([^"]+)"/.exec(readFileSync(file, "utf8"));
    if (canonical) assert.equal(canonical[1], loc, loc + "'s canonical");
  }
});

test("the home page and an edition page carry their own head; 404.html stays the bare shell", () => {
  const home = read("index.html");
  assert.match(home, /<title>aiBytes_ · Daily AI news, launches and repos for developers<\/title>/);
  assert.match(home, /<link rel="canonical" href="https:\/\/aibytes\.io\/" \/>/);
  assert.equal(home.match(/rel="canonical"/g).length, 1);
  const day = read("2026-08-27", "index.html");
  assert.match(day, /<title>AI for developers, Aug 27, 2026 · aiBytes_<\/title>/);
  assert.match(day, /<link rel="canonical" href="https:\/\/aibytes\.io\/2026-08-27\/" \/>/);
  assert.doesNotMatch(read("404.html"), /rel="canonical"/);
  // The default share image every one of these points at ships at the site root (AIB-171i).
  assert.ok(existsSync(path.join(out, "og-image.png")));
  for (const page of [home, day]) assert.match(page, /<meta property="og:image" content="https:\/\/aibytes\.io\/og-image\.png" \/>/);
  // The shell the gist pages were built from was bare: one canonical each.
  assert.equal(read("gists", "full-one", "index.html").match(/rel="canonical"/g).length, 1);
});

// AIB-171i item 3: content a crawler can read without running the script.
const preloadOf = (page) => JSON.parse(/<script type="application\/json" id="content-preload">([\s\S]*?)<\/script>/.exec(page)[1]);

test("an edition page carries its items, one H1 and the JSON for its first render", () => {
  const day = read("2026-08-27", "index.html");
  assert.equal(day.match(/<h1/g).length, 1);
  assert.match(day, /<h1 class="weekly-archive__title">aiBytes_ edition, Thursday, August 27, 2026<\/h1>/);
  assert.match(day, /<div id="root"><main id="main"/);
  assert.match(day, /href="\/gists\/full-one\/"/);
  // An item whose gist has no file is linked to the item itself, never to a missing page.
  const root = /<div id="root">([\s\S]*?)<\/div><script type="application\/json" id="content-preload">/.exec(day)[1];
  assert.doesNotMatch(root, /no-such-gist/);
  assert.match(root, /href="https:\/\/example\.com\/more"/);
  const files = preloadOf(day);
  assert.deepEqual(Object.keys(files).filter((k) => files[k] !== undefined && files[k] !== null).sort().filter((k) => k !== "tags.json"), ["editions/2026-08-27.json", "index.json"]);
  assert.equal(files["editions/2026-08-27.json"].date, "2026-08-27");
});

test("the home page carries the latest edition's snapshot; 404 and saved stay empty", () => {
  const home = read("index.html");
  const latest = preloadOf(home)["index.json"].editions[0].date;
  assert.ok(preloadOf(home)[`editions/${latest}.json`]);
  assert.match(home, /<h1 class="weekly-archive__title">aiBytes_ edition, /);
  for (const page of [read("404.html"), read("saved", "index.html")]) {
    assert.match(page, /<div id="root"><\/div>/);
    assert.doesNotMatch(page, /content-preload/);
  }
});

test("every image on every built page has alt text, and no gist page skips a heading level (AIB-171i)", () => {
  const pages = [];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith(".html")) pages.push(p); } };
  walk(out);
  assert.ok(pages.length > 5);
  for (const file of pages) {
    for (const [img] of readFileSync(file, "utf8").matchAll(/<img\b[^>]*>/g)) assert.match(img, /\salt="/, path.relative(out, file) + ": " + img);
  }
  const gist = read("gists", "full-one", "index.html");
  const levels = [...gist.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
  for (let i = 1; i < levels.length; i++) assert.ok(levels[i] <= levels[i - 1] + 1, `h${levels[i - 1]} then h${levels[i]}`);
});

// AIB-171i item 8: the guard over the whole built site. Every indexable page
// names itself once, uniquely, at the address that answers 200, with a share
// image; the sitemap holds those pages and nothing else.
function builtPages() {
  const pages = [];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (e.name === "index.html") pages.push(p); } };
  walk(out);
  return pages.map((file) => ({ file: path.relative(out, file), html: readFileSync(file, "utf8") }));
}
const one = (html, re) => { const all = [...html.matchAll(re)]; return all.length === 1 ? all[0][1] : null; };

test("every indexable page has one unique title and description, a trailing-slash canonical and a share image", () => {
  const indexable = builtPages().filter((p) => !/<meta name="robots" content="noindex"/.test(p.html));
  assert.ok(indexable.length >= 4);
  const titles = new Map();
  const descriptions = new Map();
  for (const { file, html } of indexable) {
    const title = one(html, /<title>([^<]*)<\/title>/g);
    const description = one(html, /<meta name="description" content="([^"]*)" \/>/g);
    const canonical = one(html, /<link rel="canonical" href="([^"]*)" \/>/g);
    assert.ok(title, file + ": one <title>");
    assert.ok(description, file + ": one description");
    assert.ok(canonical, file + ": one canonical");
    const expected = "https://aibytes.io/" + path.dirname(file).replace(/^\.$/, "").split(path.sep).filter(Boolean).map((p) => p + "/").join("");
    assert.equal(canonical, expected, file + ": canonical is its own trailing-slash address");
    assert.ok(one(html, /<meta property="og:image" content="([^"]*)" \/>/g), file + ": one og:image");
    assert.ok(!titles.has(title), `${file} shares its title with ${titles.get(title)}`);
    assert.ok(!descriptions.has(description), `${file} shares its description with ${descriptions.get(description)}`);
    titles.set(title, file);
    descriptions.set(description, file);
  }
});

test("the sitemap holds only built, indexable pages, each once", () => {
  const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(new Set(locs).size, locs.length, "no address twice");
  for (const loc of locs) {
    const html = readFileSync(path.join(out, ...new URL(loc).pathname.split("/").filter(Boolean), "index.html"), "utf8");
    assert.doesNotMatch(html, /<meta name="robots" content="noindex"/, loc + " is noindex");
  }
});

test("the site serves its own fonts: nothing built asks Google Fonts, and the CSS carries Inter and Bricolage (AIB-171i)", () => {
  const assets = readdirSync(path.join(out, "assets"));
  for (const name of assets.filter((n) => /\.(css|js)$/.test(n))) {
    assert.doesNotMatch(readFileSync(path.join(out, "assets", name), "utf8"), /fonts\.googleapis\.com|fonts\.gstatic\.com/, name);
  }
  assert.doesNotMatch(read("index.html"), /fonts\.googleapis\.com/);
  const css = assets.filter((n) => n.endsWith(".css")).map((n) => readFileSync(path.join(out, "assets", n), "utf8")).join("");
  assert.match(css, /font-family:\s*['"]?Inter['"]?/);
  assert.match(css, /font-family:\s*['"]?Bricolage Grotesque['"]?/);
  assert.ok(assets.some((n) => /^inter-latin-400-normal.*\.woff2$/.test(n)), "Inter's Latin 400 ships");
  // The first-paint fonts are preloaded on every page, built from the shell or not.
  for (const page of [read("index.html"), read("2026-08-27", "index.html"), read("gists", "full-one", "index.html")]) {
    const preloads = [...page.matchAll(/<link rel="preload" as="font" type="font\/woff2" href="\/assets\/([^"]+)" crossorigin="">/g)].map((m) => m[1]);
    assert.equal(preloads.length, 3);
    for (const file of preloads) assert.ok(assets.includes(file), file + " is built");
  }
});

test("the extension's onboarding page is a real page that says noindex, and is not in the sitemap", () => {
  const page = read("extension-onboarding", "index.html");
  assert.match(page, /<meta name="robots" content="noindex" \/>/);
  assert.match(page, /<link rel="canonical" href="https:\/\/aibytes\.io\/extension-onboarding\/" \/>/);
  assert.doesNotMatch(read("sitemap.xml"), /extension-onboarding/);
});

test("robots.txt allows everything and names the sitemap", () => {
  assert.equal(read("robots.txt"), "User-agent: *\nAllow: /\n\nSitemap: https://aibytes.io/sitemap.xml\n");
});

test("every built page links the favicon, and the icon files ship at the site root (GitHub #38, AIB-173i)", () => {
  for (const file of ["favicon.svg", "favicon.ico", "apple-touch-icon.png"]) assert.ok(existsSync(path.join(out, file)), file + " is not in dist/");
  // The brand icon's small form (S2): the blue tile on its orange shadow, the white bolt.
  for (const fill of ["#285ed1", "#ff7a00", "#fff"]) assert.match(read("favicon.svg"), new RegExp(`fill="${fill}"`));
  // The links carry a version from the icons' bytes, so a browser that cached the old icon fetches the new one.
  const v = createHash("sha256").update(Buffer.concat(["favicon.svg", "favicon.ico", "apple-touch-icon.png"].map((f) => readFileSync(path.join(out, f))))).digest("hex").slice(0, 8);
  for (const page of [["index.html"], ["2026-08-27", "index.html"], ["404.html"], ["saved", "index.html"], ["gists", "full-one", "index.html"]]) {
    const html = read(...page);
    assert.ok(html.includes(`<link rel="icon" href="/favicon.svg?v=${v}" type="image/svg+xml" />`), page.join("/") + ": favicon.svg?v= should be " + v);
    assert.ok(html.includes(`<link rel="icon" href="/favicon.ico?v=${v}" sizes="any" />`), page.join("/") + ": favicon.ico?v= should be " + v);
    assert.ok(html.includes(`<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${v}" />`), page.join("/") + ": apple-touch-icon.png?v= should be " + v);
  }
});
