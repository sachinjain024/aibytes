// Writes every icon file the site and the extension ship, from the one source,
// components/brand/brandIcon.js (AIB-173i), so they cannot drift:
//
//   apps/web/public/favicon.svg           the small form (S2), as browsers draw it at 16 and 32
//   apps/web/public/favicon.ico           16 and 32 small, 48 raised, as PNG frames
//   apps/web/public/apple-touch-icon.png  180, raised, inset on an opaque white square
//   packages/design-system/assets/extension/icon-{16,32,48,128}.png
//                                         small under 48, raised from 48, transparent outside
//
//   node packages/design-system/scripts/brand-icons.mjs              # into the repo
//   node packages/design-system/scripts/brand-icons.mjs --out DIR    # DIR/web/ and DIR/extension/
//
// Chrome's toolbar, iOS and the .ico take PNG, so the PNGs are rasterised by
// headless Chrome over the DevTools protocol (Node's own WebSocket): no new
// dependency. CHROME overrides the browser's path. The files are committed;
// rerun this only when brandIcon.js changes.
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { brandIconSvg } from "../components/brand/brandIcon.js";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const { values: args } = parseArgs({ options: { out: { type: "string" } } });
const WEB = args.out ? join(args.out, "web") : join(ROOT, "apps/web/public");
const EXT = args.out ? join(args.out, "extension") : join(ROOT, "packages/design-system/assets/extension");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** The apple-touch icon: the raised icon at 128 inside a 180 white square, centred with its shadow. */
function appleTouchSvg() {
  const inner = brandIconSvg({ size: 128, variant: "raised" }).replace(/^<svg[^>]*>|<\/svg>$/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">`
    + `<rect width="180" height="180" fill="#fff"/><g transform="translate(26 26) scale(4)">${inner}</g></svg>`;
}

/** An .ico holding each PNG as a frame (PNG frames: every browser since IE9). */
function icoFrom(frames) {
  const head = Buffer.alloc(6 + frames.length * 16);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(frames.length, 4);
  let offset = head.length;
  frames.forEach(({ size, png }, i) => {
    const e = 6 + i * 16;
    head[e] = size % 256; head[e + 1] = size % 256; // 0 means 256
    head[e + 2] = 0; head[e + 3] = 0;               // no palette
    head.writeUInt16LE(1, e + 4);                   // colour planes
    head.writeUInt16LE(32, e + 6);                  // bits per pixel
    head.writeUInt32LE(png.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...frames.map((f) => f.png)]);
}

const profile = await mkdtemp(join(tmpdir(), "aibytes-brand-icons-"));
let chrome;
let exited = Promise.resolve();
try {
  // Port 0: Chrome picks a free port and writes it to <profile>/DevToolsActivePort.
  chrome = spawn(CHROME, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--force-device-scale-factor=1", "about:blank",
  ], { stdio: "ignore" });
  // Settles once Chrome is gone: it exited, or it never started (spawn's "error", e.g. ENOENT).
  exited = new Promise((resolve) => { chrome.once("exit", resolve); chrome.once("error", resolve); });
  const raster = await rasteriser(chrome, exited);
  await mkdir(WEB, { recursive: true });
  await mkdir(EXT, { recursive: true });
  const wrote = async (file, data) => { await writeFile(file, data); console.log(`wrote ${file.replace(ROOT, "")} (${data.length} bytes)`); };

  await wrote(join(WEB, "favicon.svg"), brandIconSvg({ size: 32, variant: "small" }) + "\n");
  const frames = [];
  for (const size of [16, 32, 48]) frames.push({ size, png: await raster(brandIconSvg({ size }), size) });
  await wrote(join(WEB, "favicon.ico"), icoFrom(frames));
  await wrote(join(WEB, "apple-touch-icon.png"), await raster(appleTouchSvg(), 180));
  for (const size of [16, 32, 48, 128]) await wrote(join(EXT, `icon-${size}.png`), await raster(brandIconSvg({ size }), size));
  raster.close();
} catch (error) {
  console.error(`brand-icons: ${error.message}`);
  process.exitCode = 1;
} finally {
  // Chrome keeps writing its profile until it exits, so wait before removing it.
  // If it already exited (or never started), `exited` has settled and this does not wait.
  if (chrome && chrome.exitCode === null && chrome.signalCode === null) chrome.kill();
  await exited;
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

/** Attaches to Chrome's first page; returns raster(svg, size) → PNG bytes, transparent where the SVG is. */
async function rasteriser(chrome, exited) {
  const notUp = () => new Error(`Chrome's DevTools endpoint did not come up. Is Chrome at ${CHROME}? Set CHROME.`);
  let gone = false;
  exited.then(() => { gone = true; });
  let ws;
  for (let attempt = 0; attempt < 50 && !ws && !gone; attempt++) {
    try {
      const port = (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0];
      const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = pages.find((p) => p.type === "page");
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
      }
    } catch { ws = undefined; }
    if (!ws) await new Promise((r) => setTimeout(r, 200));
  }
  if (!ws) throw notUp();
  let id = 0;
  const pending = new Map();
  const waiting = new Map(); // event method → resolve
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (msg.method && waiting.has(msg.method)) {
      waiting.get(msg.method)();
      waiting.delete(msg.method);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const next = (method) => new Promise((resolve) => waiting.set(method, resolve));
  await send("Page.enable");
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });

  const raster = async (svg, size) => {
    // The SVG at its exact pixel size in the top-left corner, nothing else on the page.
    const html = `<!doctype html><html><head><style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style></head><body>${svg}</body></html>`;
    const loaded = next("Page.loadEventFired");
    await send("Page.navigate", { url: "data:text/html;base64," + Buffer.from(html).toString("base64") });
    await loaded;
    const { data } = await send("Page.captureScreenshot", {
      format: "png", captureBeyondViewport: false, clip: { x: 0, y: 0, width: size, height: size, scale: 1 },
    });
    return Buffer.from(data, "base64");
  };
  raster.close = () => ws.close();
  return raster;
}
