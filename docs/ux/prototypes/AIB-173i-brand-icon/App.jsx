// AIB-173i prototype, brand-icon step 1 (docs/specs/AIB-173i-brand-icon.md):
// the small-size version of the raised icon. Three candidates, S1 S2 S3, each
// at 16, 32, 48, 128 and 180px, as real-size SVG, as the true pixels a 1x
// screen gets (canvas), zoomed, and in place: a browser tab (favicon), the
// Chrome toolbar (extension icon) and a phone home screen (apple-touch icon),
// light and dark side by side. The icon uses the store icon's fixed colours
// in both themes, as a logo does, not theme tokens. The raised drawing is the
// one the gist-first prototype uses (AIB-173i-gist-first/App.jsx, ExtIcon).
// Mock browser and phone chrome are prototype-local (proto.css).
import React from "react";
import { createRoot } from "react-dom/client";
import { ReviewPanel, letterFor } from "../_kit/ReviewPanel.jsx";
import { CopyScreen } from "../_kit/CopyScreen.jsx";
import { COPY, t } from "./copy.js";

const BLUE = "#285ed1", ORANGE = "#ff7a00", WHITE = "#fff";
const BOLT = "M18.2 3 7 18.4h7.6L12.8 29 25 13.2h-7.9z"; // apps/web/public/favicon.svg's bolt, in a 32 box
const SIZES = [16, 32, 48, 128, 180];
const SMALL_BELOW = 48; // the spec: under 48px is the small variant

const OPTIONS = {
  small: {
    label: "The icon under 48px (favicon, toolbar)",
    choices: { 1: "S1 · Full raised icon", 2: "S2 · Tile and shadow, no outline", 3: "S3 · Flat tile, 1px orange edge" },
    notes: {
      1: "S1: the raised icon at every size, white outline and orange shadow included. One drawing everywhere; at 16px the outline is under a pixel wide and goes soft.",
      2: "S2: under 48px the white outline goes; the blue tile sits straight on its orange shadow, which stays a whole 2px at 16. Still reads as raised, with a larger bolt.",
      3: "S3: under 48px the shadow and outline go: the flat blue tile filling the square, edged with one pixel of orange. Crispest and largest bolt; the raised look only appears from 48px up.",
    },
  },
};
// Choices the publisher has confirmed: shown as "A2 ✓" and fixed. A2 (S2) confirmed 9 Dec 2026.
const DECIDED = { small: "2" };
const DEFAULTS = { small: "1", ...DECIDED };
const GROUPS = { compare: ["small"], place: ["small"], copy: Object.keys(OPTIONS) };
const NAMES = { 1: "S1", 2: "S2", 3: "S3" };

// The hash sets the starting state: #view=place&small=2&theme=dark&panel=0
const HASH = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const DRAFTS_KEY = "aib-173i-brand-icon-copy-drafts";

// ---------- the icon ----------

/** The SVG markup for choice `s` drawn for `size` px. 48px and up is always the raised icon. */
export function iconSvg(s, size) {
  const v = size < SMALL_BELOW ? s : "1";
  let body;
  if (v === "1") {
    // The raised icon: orange shadow 4 down and right, white tile, blue inset 1.5 inside it.
    body = `<rect x="6" y="6" width="24" height="24" rx="7" fill="${ORANGE}"/>`
      + `<rect x="2" y="2" width="24" height="24" rx="7" fill="${WHITE}"/>`
      + `<rect x="3.5" y="3.5" width="21" height="21" rx="5.5" fill="${BLUE}"/>`
      + `<path transform="translate(3.5 3.5) scale(.656)" d="${BOLT}" fill="${WHITE}"/>`;
  } else if (v === "2") {
    // No outline: a 28 tile on its shadow, offset 4 (2px at 16, 4px at 32), on whole pixels.
    body = `<rect x="4" y="4" width="28" height="28" rx="7" fill="${ORANGE}"/>`
      + `<rect width="28" height="28" rx="7" fill="${BLUE}"/>`
      + `<path transform="scale(.875)" d="${BOLT}" fill="${WHITE}"/>`;
  } else {
    // The flat tile (today's favicon) with an orange edge one device pixel wide at this size.
    const w = 32 / size;
    body = `<rect width="32" height="32" rx="7" fill="${BLUE}"/>`
      + `<rect x="${w / 2}" y="${w / 2}" width="${32 - w}" height="${32 - w}" rx="${7 - w / 2}" fill="none" stroke="${ORANGE}" stroke-width="${w}"/>`
      + `<path d="${BOLT}" fill="${WHITE}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">${body}</svg>`;
}

/** The apple-touch icon, 180: an opaque white square (iOS fills transparency black) with the raised icon inset. */
function touchSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180"><rect width="180" height="180" fill="${WHITE}"/>`
    + `<g transform="translate(26 26) scale(4)">${iconSvg("1", 128).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g></svg>`;
}

const url = svg => "data:image/svg+xml," + encodeURIComponent(svg);

/** The icon as an <img>, so the browser rasterises the SVG at this CSS size, as it does a favicon. */
function Icon({ s, size, show = size, touch = false, alt = "" }) {
  return <img className="bi-img" src={url(touch ? touchSvg() : iconSvg(s, size))} width={show} height={show} alt={alt} draggable="false" />;
}

/**
 * The true pixels: the SVG drawn onto a canvas of `size` device pixels, then shown
 * either at 1 device pixel each (`zoom` 0) or blown up `zoom` times, with no smoothing.
 */
function Pixels({ s, size, zoom = 0, touch = false }) {
  const ref = React.useRef(null);
  const dpr = window.devicePixelRatio || 1;
  React.useEffect(() => {
    const c = ref.current, img = new Image();
    img.onload = () => { const g = c.getContext("2d"); g.clearRect(0, 0, size, size); g.drawImage(img, 0, 0, size, size); };
    img.src = url(touch ? touchSvg() : iconSvg(s, size));
  }, [s, size, touch]);
  const css = zoom ? size * zoom : size / dpr;
  return <canvas ref={ref} width={size} height={size} className={zoom ? "bi-zoom" : "bi-px"} style={{ width: css, height: css }} aria-hidden="true" />;
}

// ---------- compare: every candidate at every size ----------

const SIZE_USE = {
  16: "Tab favicon, 1x toolbar",
  32: "Retina tab and toolbar",
  48: "chrome://extensions",
  128: "Install, Web Store",
  180: "Phone home screen",
};

function SizeStrip({ s, tone }) {
  return (
    <div className={"bi-strip bi-tone-" + tone}>
      {SIZES.map(n => (
        <figure key={n} className="bi-cell">
          <div className="bi-cell-art">{n === 180 ? <Icon s={s} size={180} touch /> : <Icon s={s} size={n} />}</div>
          <figcaption><b>{n}px</b><span className="bi-variant">{n < SMALL_BELOW && s !== "1" ? "small" : "raised"}</span></figcaption>
        </figure>
      ))}
    </div>
  );
}

function ZoomStrip({ s, tone }) {
  return (
    <div className={"bi-zoomstrip bi-tone-" + tone}>
      {[16, 32].map(n => (
        <figure key={n} className="bi-zcell">
          <Pixels s={s} size={n} zoom={128 / n} />
          <figcaption>
            <span className="bi-true"><Pixels s={s} size={n} /></span>
            {n}px, each pixel ×{128 / n}. Left: the true {n} pixels a 1x screen gets.
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Compare({ opts, setOpt }) {
  return (
    <main className="bi-page">
      <header className="bi-head">
        <h1>The raised icon, small</h1>
        <p>Three ways to draw the aiBytes_ icon at 16 and 32px, where the white outline and orange shadow can blur. From 48px up every candidate is the full raised icon. Real size first, then the actual pixels, zoomed. Choose one in the panel, or click a row.</p>
      </header>
      {Object.entries(OPTIONS.small.choices).map(([n, label]) => (
        <section key={n} className={"bi-cand" + (opts.small === n ? " is-sel" : "")} aria-labelledby={"cand-" + n}>
          <button className="bi-cand-pick" aria-pressed={opts.small === n} onClick={() => setOpt("small", n)} id={"cand-" + n}>
            <span className="bi-cand-name">A{n}</span> {label}
          </button>
          <p className="bi-cand-note">{OPTIONS.small.notes[n]}</p>
          <div className="bi-pair">
            <SizeStrip s={n} tone="light" />
            <SizeStrip s={n} tone="dark" />
          </div>
          <div className="bi-pair">
            <ZoomStrip s={n} tone="light" />
            <ZoomStrip s={n} tone="dark" />
          </div>
        </section>
      ))}
      <dl className="bi-uses">
        {SIZES.map(n => <div key={n}><dt>{n}px</dt><dd>{SIZE_USE[n]}</dd></div>)}
      </dl>
    </main>
  );
}

// ---------- in place: tab, toolbar, home screen ----------

function BrowserTab({ s }) {
  return (
    <div className="mock-browser">
      <div className="mock-tabs">
        <div className="mock-tab is-active">
          <Icon s={s} size={16} />
          <span className="mock-tab-title">{t("tab.title")}</span>
          <span className="mock-x" aria-hidden="true">×</span>
        </div>
        <div className="mock-tab">
          <span className="mock-fav mock-fav--hn" aria-hidden="true">Y</span>
          <span className="mock-tab-title">Hacker News</span>
          <span className="mock-x" aria-hidden="true">×</span>
        </div>
        <div className="mock-tab">
          <span className="mock-fav mock-fav--gh" aria-hidden="true" />
          <span className="mock-tab-title">GitHub · Trending</span>
          <span className="mock-x" aria-hidden="true">×</span>
        </div>
        <span className="mock-plus" aria-hidden="true">+</span>
      </div>
      <div className="mock-bar">
        <span className="mock-nav" aria-hidden="true">←  →  ↻</span>
        <div className="mock-omni">aibytes.io</div>
      </div>
    </div>
  );
}

function Toolbar({ s }) {
  return (
    <div className="mock-browser">
      <div className="mock-bar">
        <span className="mock-nav" aria-hidden="true">←  →  ↻</span>
        <div className="mock-omni">news.ycombinator.com</div>
        <span className="mock-ext mock-ext--other" aria-hidden="true" />
        <span className="mock-ext is-hover" title={t("ext.title")}><Icon s={s} size={16} /></span>
        <span className="mock-ext mock-ext--puzzle" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16"><path d="M6 2.5a1.5 1.5 0 0 1 3 0V4h3v3h-1.5a1.5 1.5 0 0 0 0 3H12v3H9v-1.5a1.5 1.5 0 0 0-3 0V13H3v-3h1.5a1.5 1.5 0 0 0 0-3H3V4h3z" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/></svg>
        </span>
        <span className="mock-avatar" aria-hidden="true">D</span>
      </div>
      <div className="mock-tip">{t("ext.title")}</div>
    </div>
  );
}

const APPS = ["#34c759", "#ff9f0a", "#5e5ce6", "#ff375f", "#64d2ff", "#30d158", "#bf5af2"];

function HomeScreen({ s }) {
  return (
    <div className="mock-phone">
      <div className="mock-status"><span>9:41</span><span aria-hidden="true">▮▮▮ ◔</span></div>
      <div className="mock-grid">
        {APPS.slice(0, 5).map((c, i) => <span key={i} className="mock-app"><span className="mock-app-icon" style={{ background: c }} /><span className="mock-app-label">App</span></span>)}
        <span className="mock-app">
          <span className="mock-app-icon mock-app-icon--ours"><Icon s={s} size={180} show={60} touch /></span>
          <span className="mock-app-label">{t("home.label")}</span>
        </span>
        {APPS.slice(5).map((c, i) => <span key={i} className="mock-app"><span className="mock-app-icon" style={{ background: c }} /><span className="mock-app-label">App</span></span>)}
      </div>
    </div>
  );
}

function Place({ opts }) {
  const s = opts.small;
  return (
    <main className="bi-page">
      <header className="bi-head">
        <h1>{NAMES[s]} in place</h1>
        <p>{OPTIONS.small.notes[s]} The tab and the toolbar draw the icon at 16 CSS px (32 device px on a retina screen); the home screen shows the 180px apple-touch icon at 60px, under the iPhone's rounded mask.</p>
      </header>
      <div className="bi-place">
        {["light", "dark"].map(tone => (
          <div key={tone} className={"bi-col mock-" + tone}>
            <h2>{tone === "light" ? "Light" : "Dark"}</h2>
            <h3>Browser tab, the favicon</h3>
            <BrowserTab s={s} />
            <h3>Chrome toolbar, the extension icon</h3>
            <Toolbar s={s} />
            <h3>Phone home screen, the apple-touch icon</h3>
            <HomeScreen s={s} />
          </div>
        ))}
      </div>
    </main>
  );
}

// ---------- the prototype ----------

function Proto() {
  const [opts, setOpts] = React.useState(() => ({ ...DEFAULTS, ...Object.fromEntries(Object.keys(OPTIONS).filter(k => HASH[k] in OPTIONS[k].choices).map(k => [k, HASH[k]])), ...DECIDED }));
  const setOpt = (k, v) => setOpts(o => ({ ...o, [k]: v }));
  const [view, setView] = React.useState(HASH.view || "compare");
  const [theme, setTheme] = React.useState(() => HASH.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  const [drafts, setDraftsState] = React.useState(() => { try { return JSON.parse(localStorage.getItem(DRAFTS_KEY)) || {}; } catch { return {}; } });
  const setDrafts = d => { setDraftsState(d); try { localStorage.setItem(DRAFTS_KEY, JSON.stringify(d)); } catch {} };
  COPY.setDrafts(drafts);
  React.useEffect(() => { document.documentElement.setAttribute("data-theme", theme); }, [theme]);
  // The tab's own favicon follows the selected choice, so the real tab is a fourth check.
  React.useEffect(() => {
    let link = document.querySelector("link[rel=icon]");
    if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.appendChild(link); }
    link.type = "image/svg+xml"; link.href = url(iconSvg(opts.small, 32));
  }, [opts.small]);

  return (
    <div className="proto-root" data-theme={theme}>
      {view === "compare" && <Compare opts={opts} setOpt={setOpt} />}
      {view === "place" && <Place opts={opts} />}
      {view === "copy" && <CopyScreen title="AIB-173i brand icon" rows={COPY.rows} drafts={drafts} setDrafts={setDrafts} opts={opts} letterOf={letterFor(OPTIONS)} />}
      <ReviewPanel title="AIB-173i icon" options={OPTIONS} groups={GROUPS} decided={DECIDED} opts={opts} setOpt={setOpt}
        views={[["compare", "Sizes"], ["place", "In place"], ["copy", "Copy"]]} view={view} go={setView}
        startOpen={HASH.panel !== "0" && innerWidth > 900}>
        <div className="kit-foot">
          <span>Page theme</span>
          <button className="ldg-btn ldg-btn--ghost" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? "Dark" : "Light"}</button>
        </div>
      </ReviewPanel>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<Proto />);
