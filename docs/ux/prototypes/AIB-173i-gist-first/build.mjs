// Bundle App.jsx against the live Ledger sources and inline everything into one
// page, aib-173i-gist-first.html. The feed is a real published edition and its
// gists, read from content/ at build time. Run from the repo root:
//   node docs/ux/prototypes/AIB-173i-gist-first/build.mjs
import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";

const HERE = new URL(".", import.meta.url).pathname;
const ROOT = new URL("../../../../", import.meta.url).pathname;
const DS = ROOT + "packages/design-system";
const EDITION = "2026-12-08";

const js = (await build({
  entryPoints: [HERE + "App.jsx"], bundle: true, format: "iife", write: false, minify: true,
  loader: { ".jsx": "jsx", ".js": "jsx" }, jsx: "transform",
  plugins: [{ name: "globals", setup(b) {
    b.onResolve({ filter: /^@ds\// }, a => ({ path: DS + a.path.slice(3) }));
    b.onResolve({ filter: /^@core\// }, a => ({ path: ROOT + "packages/app-core/src/" + a.path.slice(6) }));
    b.onResolve({ filter: /^react(-dom(\/client)?)?$/ }, a => ({ path: a.path, namespace: "g" }));
    b.onLoad({ filter: /.*/, namespace: "g" }, a => ({ contents: `module.exports = window.${a.path === "react" ? "React" : "ReactDOM"}`, loader: "js" }));
  } }],
})).outputFiles[0].text;

const strip = css => css.replace(/@import[^;]+;/g, "");
const css = [
  strip(await readFile(DS + "/tokens/token.css", "utf8")),
  strip(await readFile(DS + "/components/components.css", "utf8")),
  strip(await readFile(DS + "/styles.css", "utf8")),
  await readFile(HERE + "../_kit/kit.css", "utf8"),
  await readFile(HERE + "proto.css", "utf8"),
].join("\n");

// The kit's shell data (categories, rail links) plus one real edition and its gists.
const kit = await readFile(DS + "/ui_kits/aibytes-app/data.js", "utf8");
const edition = JSON.parse(await readFile(`${ROOT}content/editions/${EDITION}.json`, "utf8"));
edition.items = edition.items.filter(i => !i.hidden);
const gists = {};
for (const item of edition.items) {
  if (!item.gist) continue;
  try { gists[item.id] = JSON.parse(await readFile(`${ROOT}content/gists/${item.gist}.json`, "utf8")); } catch {}
}
const esc = s => s.replace(/<\/script/gi, "<\\/script");

const html = `<!DOCTYPE html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>aiBytes_ gist-first home</title>
<meta name="claude:search" content="A clickable design prototype for the aiBytes_ news app: a desktop home with one column of cards and the selected item's summary open beside it, a phone reader that swipes up one item at a time, and a Chrome extension popup that opens on a new item each time. Lettered design options switch between alternatives, and a Copy screen lists every string for editing.">
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="AIB-173i: a gist-first home for aibytes.io on desktop and phone, and for the Chrome extension popup, on Ledger">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700;800&family=Inter:wght@400;500;600;700&display=swap">
<style>${css}</style>
<div id="root"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js" integrity="sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z" crossorigin="anonymous"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js" integrity="sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1" crossorigin="anonymous"></script>
<script>${esc(kit)}</script>
<script>window.PROTO_EDITION = ${esc(JSON.stringify(edition))}; window.PROTO_GISTS = ${esc(JSON.stringify(gists))};</script>
<script>${esc(js)}</script>
`;
await writeFile(HERE + "aib-173i-gist-first.html", html);
console.log("bytes", html.length, "items", edition.items.length, "gists", Object.keys(gists).length);
