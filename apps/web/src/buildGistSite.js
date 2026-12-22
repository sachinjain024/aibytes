// The file work behind the gist pages, sitemap.xml and robots.txt (spec
// AIB-145y-app-gist-pages), kept out of vite.config.js so it can be read and
// tested on its own. Node only. `renderGistPage` is the server build's export.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { listKey, pageData, robotsTxt, shownGists, siteEntries, sitemapXml, titleSuffixes } from "./gistSite.js";
import { gistHead, withHead } from "./pageMeta.js";

// The slug becomes a directory name, so it is checked here too: the Pages build does not run validate.py.
const SLUG = /^[a-z0-9][a-z0-9-]*$/;

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
const readJsonIf = async (file, fallback) => { try { return await readJson(file); } catch (err) { if (err.code === "ENOENT") return fallback; throw err; } };

/** Every gist file under content/gists, except the index. */
async function loadGists(contentDir) {
  let names = [];
  try { names = await readdir(path.join(contentDir, "gists")); } catch (err) { if (err.code !== "ENOENT") throw err; }
  const files = names.filter((n) => n.endsWith(".json") && n !== "index.json").sort();
  return Promise.all(files.map((n) => readJson(path.join(contentDir, "gists", n))));
}

/**
 * Writes dist/gists/<slug>/index.html for every shown gist, dist/sitemap.xml and
 * dist/robots.txt. `html` is the built index.html. Returns what it wrote.
 */
export async function writeGistSite({ outDir, contentDir, html, renderGistPage }) {
  const index = await readJson(path.join(contentDir, "index.json"));
  const weekly = await readJsonIf(path.join(contentDir, "weekly", "index.json"), { issues: [] });

  // Items by id, and the item lists the "More from" rows come from.
  const itemsById = {};
  const listOf = new Map();
  for (const ref of index.editions) {
    const edition = await readJson(path.join(contentDir, "editions", ref.date + ".json"));
    listOf.set(listKey({ edition_date: ref.date }), edition.items);
    for (const item of edition.items) itemsById[item.id] = item;
  }
  for (const ref of weekly.issues) {
    const issue = await readJson(path.join(contentDir, "weekly", "issues", ref.slug + ".json"));
    listOf.set(listKey({ issue_slug: ref.slug }), issue.items);
    for (const item of issue.items) itemsById[item.id] = item;
  }

  const gists = shownGists(await loadGists(contentDir), itemsById);
  const suffixes = titleSuffixes(gists);
  // A "More from" row whose gist has no page keeps its source link, so no row links to a 404 (AIB-158v).
  const built = new Set(gists.map((gist) => gist.slug));
  const linkable = (item) => (item.gist && !built.has(item.gist) ? { ...item, gist: undefined } : item);
  for (const gist of gists) {
    if (!SLUG.test(gist.slug ?? "")) throw new Error(`gist slug ${JSON.stringify(gist.slug)} is not a plain slug; refusing to write a page for it`);
    const titleSuffix = suffixes.get(gist.slug);
    // The suffix rides in the embedded data, so the app sets the same title the build wrote.
    const shown = pageData(gist, listOf);
    const data = { ...shown, more: shown.more.map(linkable), ...(titleSuffix ? { titleSuffix } : {}) };
    const markup = renderGistPage(data);
    // The same data goes in the page, so the browser hydrates the markup without a fetch.
    const embedded = `<script type="application/json" id="gist-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
    const page = withHead(html, gistHead(gist, { titleSuffix })).replace('<div id="root"></div>', () => `<div id="root">${markup}</div>${embedded}`);
    const dir = path.join(outDir, "gists", gist.slug);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "index.html"), page);
  }

  const entries = siteEntries({ editions: index.editions, issues: weekly.issues, gists });
  await writeFile(path.join(outDir, "sitemap.xml"), sitemapXml(entries));
  await writeFile(path.join(outDir, "robots.txt"), robotsTxt());
  return { pages: gists.length, sitemap: entries.length };
}
