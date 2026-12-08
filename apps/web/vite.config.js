import { cp, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build as viteBuild, defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { writeGistSite } from "./src/buildGistSite.js";
import { editionSnapshot, weeklyArchiveSnapshot, weeklyIssueSnapshot, withSnapshot } from "./src/feedSnapshot.js";
import { editionHead, HOME_HEAD, ONBOARDING_HEAD, PRIVACY_HEAD, SAVED_HEAD, weeklyArchiveHead, weeklyIssueHead, withHead } from "./src/pageMeta.js";

const here = path.dirname(fileURLToPath(import.meta.url));
// AIBYTES_CONTENT points the build at another content tree (the build test uses a fixture).
const CONTENT = process.env.AIBYTES_CONTENT ? path.resolve(process.env.AIBYTES_CONTENT) : path.resolve(here, "../../content");
const SCHEMAS = path.resolve(here, "../../packages/feed-schema");
const WEEKLY_INDEX = path.join(CONTENT, "weekly", "index.json");

// The app is served from the root of aibytes.io, a custom domain on GitHub
// Pages, so nothing needs a path prefix. A deploy without that domain set
// would break every URL: the build assumes "/".
const BASE = "/";

// The edition JSON is not an app asset - curate writes it and the runner
// pushes it - so it is served from the repo's content/ rather than copied into
// public/. Dev reads it live; the build copies it to dist/content/, which is
// the URL the shipped extension reads. The schemas go alongside it, so each
// one is served at the URL its $id names.
// JSON only: content/ also holds a README for repo readers, not for the site.
function isPublished(src) {
  const name = path.basename(src);
  return !name.startsWith(".") && (!path.extname(name) || name.endsWith(".json"));
}

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
// A content file the build can do without (a fixture may not have tags.json): undefined when missing.
const readJsonIf = async (file) => { try { return await readJson(file); } catch (err) { if (err.code === "ENOENT") return undefined; throw err; } };

// The JSON the home page and an edition page embed for their first render (feedSnapshot.js).
async function editionPreload(index, date) {
  return { "index.json": index, "tags.json": await readJsonIf(path.join(CONTENT, "tags.json")), [`editions/${date}.json`]: await readJson(path.join(CONTENT, "editions", date + ".json")) };
}

// Which gists have a file, so a snapshot links only to gist pages that exist.
async function gistFiles() {
  let names = [];
  try { names = await readdir(path.join(CONTENT, "gists")); } catch (err) { if (err.code !== "ENOENT") throw err; }
  const slugs = new Set(names.filter((n) => n.endsWith(".json") && n !== "index.json").map((n) => n.slice(0, -5)));
  return (slug) => slugs.has(slug);
}

// The home page: the latest edition's snapshot, as / shows it.
async function homeSnapshot(html) {
  const index = await readJson(path.join(CONTENT, "index.json"));
  const latest = index.editions[0];
  if (!latest) return html;
  const files = await editionPreload(index, latest.date);
  const snapshot = editionSnapshot({ date: latest.date, items: files[`editions/${latest.date}.json`].items, older: index.editions[1], hasGist: await gistFiles() });
  return withSnapshot(html, snapshot, files);
}

async function loadWeeklyIssues() {
  try {
    if (!(await stat(WEEKLY_INDEX)).isFile()) return [];
  } catch {
    return [];
  }
  const index = JSON.parse(await readFile(WEEKLY_INDEX, "utf8"));
  return Array.isArray(index.issues) ? index.issues : [];
}

function content() {
  return {
    name: "aibytes-content",
    configureServer(server) {
      server.middlewares.use(BASE + "content/", async (req, res, next) => {
        const rel = decodeURIComponent((req.url || "").split("?")[0]);
        const file = path.resolve(CONTENT, "." + rel);
        if (!file.startsWith(CONTENT + path.sep) || !file.endsWith(".json")) return next();
        try {
          if (!(await stat(file)).isFile()) return next();
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          // As GitHub Pages serves /content/, so a dev build of the extension
          // reads it the way the store build reads aibytes.io (AIB-76n).
          res.setHeader("Access-Control-Allow-Origin", "*");
          res.end(await readFile(file));
        } catch {
          next();
        }
      });
    },
    async writeBundle(options) {
      const out = path.join(options.dir, "content");
      await cp(CONTENT, out, { recursive: true, filter: isPublished });
      for (const name of await readdir(SCHEMAS)) {
        if (name.endsWith(".schema.json")) await cp(path.join(SCHEMAS, name), path.join(out, name));
      }
    },
  };
}

// One real page per edition and weekly issue, so /2026-10-07 and
// /weekly/issue-16 are 200s on GitHub Pages rather than a 404 that happens to
// render. Each is index.html: the app reads the path from the URL. /saved is
// one too, noindex since it is the reader's own, and so is /privacy; so is
// /extension-onboarding (AIB-76n), noindex since only the extension opens it. Edition and weekly pages
// also get their own title, description, canonical URL and OG tags, since they
// are meant to be indexed and shared. Assets are absolute (/assets/...), so the
// copy works one directory down. Edition, weekly and home pages also carry a
// snapshot of their content in #root and the JSON for their first render
// (feedSnapshot.js, AIB-171i). 404.html catches everything else, including
// old /p/<slug> newsletter links, which the app sends on to newsletter.aibytes.io.
function editionPages() {
  return {
    name: "aibytes-edition-pages",
    async writeBundle(options) {
      const html = await readFile(path.join(options.dir, "index.html"), "utf8");
      const index = JSON.parse(await readFile(path.join(CONTENT, "index.json"), "utf8"));
      const hasGist = await gistFiles();
      for (const [at, { date }] of index.editions.entries()) {
        await mkdir(path.join(options.dir, date), { recursive: true });
        const files = await editionPreload(index, date);
        const items = files[`editions/${date}.json`].items;
        const snapshot = editionSnapshot({ date, items, older: index.editions[at + 1], hasGist });
        await writeFile(path.join(options.dir, date, "index.html"), withSnapshot(withHead(html, editionHead(date, items, hasGist)), snapshot, files));
      }
      await writeFile(path.join(options.dir, "404.html"), html);
      await mkdir(path.join(options.dir, "saved"), { recursive: true });
      await writeFile(path.join(options.dir, "saved", "index.html"), withHead(html, SAVED_HEAD));
      await mkdir(path.join(options.dir, "privacy"), { recursive: true });
      await writeFile(path.join(options.dir, "privacy", "index.html"), withHead(html, PRIVACY_HEAD));
      await mkdir(path.join(options.dir, "extension-onboarding"), { recursive: true });
      await writeFile(path.join(options.dir, "extension-onboarding", "index.html"), withHead(html, ONBOARDING_HEAD));

      await mkdir(path.join(options.dir, "weekly"), { recursive: true });
      const weeklyIndex = (await readJsonIf(WEEKLY_INDEX)) ?? { issues: [] };
      const issues = await loadWeeklyIssues();
      await writeFile(path.join(options.dir, "weekly", "index.html"),
        withSnapshot(withHead(html, weeklyArchiveHead(issues)), weeklyArchiveSnapshot({ issues }), { "weekly/index.json": weeklyIndex }));
      for (const [at, entry] of issues.entries()) {
        const dir = path.join(options.dir, "weekly", entry.slug);
        await mkdir(dir, { recursive: true });
        const issue = await readJson(path.join(CONTENT, entry.path));
        const files = { "weekly/index.json": weeklyIndex, "tags.json": await readJsonIf(path.join(CONTENT, "tags.json")), [entry.path]: issue };
        const snapshot = weeklyIssueSnapshot({ issue: { ...entry, ...issue }, older: issues[at + 1], hasGist });
        await writeFile(path.join(dir, "index.html"), withSnapshot(withHead(html, weeklyIssueHead(entry, issue.items, hasGist)), snapshot, files));
      }
    },
  };
}

// One real page per shown gist, with GistPage's markup inside #root and its own
// head, then sitemap.xml and robots.txt. The page is rendered by a small
// server-mode build of src/gistPageServer.jsx, run first into the build cache
// and imported; no extra dependency. Runs after editionPages has the shell.
function gistPages() {
  return {
    name: "aibytes-gist-pages",
    enforce: "post",
    async writeBundle(options) {
      const cache = path.join(here, "node_modules", ".cache", "aibytes-gist-ssr");
      await viteBuild({
        configFile: false, root: here, logLevel: "error", plugins: [react()],
        ssr: { noExternal: ["@aibytes/design-system"] },
        build: { ssr: path.join(here, "src/gistPageServer.jsx"), outDir: cache, emptyOutDir: true, minify: false },
      });
      const { renderGistPage } = await import(pathToFileURL(path.join(cache, "gistPageServer.js")).href + "?t=" + Date.now());
      const html = await readFile(path.join(options.dir, "index.html"), "utf8");
      const started = Date.now();
      const done = await writeGistSite({ outDir: options.dir, contentDir: CONTENT, html, renderGistPage });
      console.log(`gist pages: ${done.pages} pages, ${done.sitemap} sitemap addresses, ${Date.now() - started} ms`);
    },
  };
}

// The home page's own head, written last: editionPages and gistPages read
// dist/index.html as the bare shell, so it must stay bare until both are done.
// writeBundle hooks run in parallel; `sequential` makes this one wait for the
// others, and `order: "post"` puts it after them.
function homePage() {
  return {
    name: "aibytes-home-page",
    writeBundle: {
      sequential: true,
      order: "post",
      async handler(options) {
        const file = path.join(options.dir, "index.html");
        await writeFile(file, await homeSnapshot(withHead(await readFile(file, "utf8"), HOME_HEAD)));
      },
    },
  };
}

// Ledger's styles.css opens with a Google Fonts @import. The site serves the same
// fonts itself (main.jsx imports them from @fontsource), so that line goes and
// no request leaves for fonts (AIB-171i), as the extension already does.
export const GOOGLE_FONTS_IMPORT = /@import\s+url\(\s*["']?https:\/\/fonts\.googleapis\.com\/[^)]*\)\s*;?/g;
function selfHostedFonts() {
  return {
    name: "aibytes-self-hosted-fonts",
    enforce: "pre",
    transform(code, id) {
      if (!id.split("?")[0].endsWith(".css")) return null;
      const stripped = code.replace(GOOGLE_FONTS_IMPORT, "");
      return stripped === code ? null : { code: stripped, map: null };
    },
  };
}

// The Latin files of the fonts every page paints with first, preloaded so they
// arrive with the CSS rather than after it: text does not reflow when they swap
// in (AIB-171i). Other weights and subsets load on demand by unicode-range.
export const PRELOAD_FONTS = [/^inter-latin-400-normal-[\w-]+\.woff2$/, /^inter-latin-600-normal-[\w-]+\.woff2$/, /^bricolage-grotesque-latin-800-normal-[\w-]+\.woff2$/];
function preloadFonts() {
  return {
    name: "aibytes-preload-fonts",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const files = Object.keys(ctx.bundle).filter((name) => PRELOAD_FONTS.some((re) => re.test(path.basename(name))));
        return {
          html,
          tags: files.map((file) => ({ tag: "link", attrs: { rel: "preload", as: "font", type: "font/woff2", href: BASE + file, crossorigin: "" }, injectTo: "head" })),
        };
      },
    },
  };
}

export default defineConfig({
  base: BASE,
  plugins: [selfHostedFonts(), preloadFonts(), react(), content(), editionPages(), gistPages(), homePage()],
});
