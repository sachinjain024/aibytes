// Bundle App.jsx with the review kit and the Ledger tokens, and inline
// everything into one page, aib-173i-brand-icon.html. Run from the repo root:
//   node docs/ux/prototypes/AIB-173i-brand-icon/build.mjs
import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";

const HERE = new URL(".", import.meta.url).pathname;
const ROOT = new URL("../../../../", import.meta.url).pathname;
const DS = ROOT + "packages/design-system";

const js = (await build({
  entryPoints: [HERE + "App.jsx"], bundle: true, format: "iife", write: false, minify: true,
  loader: { ".jsx": "jsx", ".js": "jsx" }, jsx: "transform",
  plugins: [{ name: "globals", setup(b) {
    b.onResolve({ filter: /^@ds\// }, a => ({ path: DS + a.path.slice(3) }));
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
const esc = s => s.replace(/<\/script/gi, "<\\/script");

const html = `<!DOCTYPE html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>aiBytes_ brand icon, small sizes</title>
<meta name="description" content="AIB-173i: three small-size versions of the raised aiBytes_ icon at 16, 32, 48, 128 and 180px, in a browser tab, the Chrome toolbar and a phone home screen, light and dark">
<link rel="icon" type="image/svg+xml" href="data:,">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700;800&family=Inter:wght@400;500;600;700&display=swap">
<style>${css}</style>
<div id="root"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js" integrity="sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z" crossorigin="anonymous"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js" integrity="sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1" crossorigin="anonymous"></script>
<script>${esc(js)}</script>
`;
await writeFile(HERE + "aib-173i-brand-icon.html", html);
console.log("bytes", html.length);
