import { cp, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build as viteBuild, defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { writeGistSite } from "./src/buildGistSite.js";
import { editionHead, HOME_HEAD, ONBOARDING_HEAD, PRIVACY_HEAD, SAVED_HEAD, WEEKLY_ARCHIVE_HEAD, weeklyIssueHead, withHead } from "./src/pageMeta.js";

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
// copy works one directory down. 404.html catches everything else, including
// old /p/<slug> newsletter links, which the app sends on to newsletter.aibytes.io.
function editionPages() {
  return {
    name: "aibytes-edition-pages",
    async writeBundle(options) {
      const html = await readFile(path.join(options.dir, "index.html"), "utf8");
      const index = JSON.parse(await readFile(path.join(CONTENT, "index.json"), "utf8"));
      for (const { date } of index.editions) {
        await mkdir(path.join(options.dir, date), { recursive: true });
        const edition = JSON.parse(await readFile(path.join(CONTENT, "editions", date + ".json"), "utf8"));
        await writeFile(path.join(options.dir, date, "index.html"), withHead(html, editionHead(date, edition.items)));
      }
      await writeFile(path.join(options.dir, "404.html"), html);
      await mkdir(path.join(options.dir, "saved"), { recursive: true });
      await writeFile(path.join(options.dir, "saved", "index.html"), withHead(html, SAVED_HEAD));
      await mkdir(path.join(options.dir, "privacy"), { recursive: true });
      await writeFile(path.join(options.dir, "privacy", "index.html"), withHead(html, PRIVACY_HEAD));
      await mkdir(path.join(options.dir, "extension-onboarding"), { recursive: true });
      await writeFile(path.join(options.dir, "extension-onboarding", "index.html"), withHead(html, ONBOARDING_HEAD));

      await mkdir(path.join(options.dir, "weekly"), { recursive: true });
      await writeFile(path.join(options.dir, "weekly", "index.html"), withHead(html, WEEKLY_ARCHIVE_HEAD));
      for (const entry of await loadWeeklyIssues()) {
        const dir = path.join(options.dir, "weekly", entry.slug);
        await mkdir(dir, { recursive: true });
        await writeFile(path.join(dir, "index.html"), withHead(html, weeklyIssueHead(entry)));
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
        await writeFile(file, withHead(await readFile(file, "utf8"), HOME_HEAD));
      },
    },
  };
}

export default defineConfig({
  base: BASE,
  plugins: [react(), content(), editionPages(), gistPages(), homePage()],
});
