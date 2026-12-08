// What a built home, edition or weekly page holds inside #root before any script
// runs (AIB-171i, item 3): its heading, its items in reading order, and links on
// to the gists and the previous edition or issue, so a crawler that does not run
// JavaScript still finds the page's content and the site's links. Ledger's
// weekly-archive classes style it, so a reader without the script gets a
// readable page.
//
// It is a snapshot, not a server render: main.jsx mounts the app with
// createRoot, which replaces it. The JSON the app would fetch first is embedded
// beside it (preloadScript), and content.js reads that before it fetches, so
// the swap is not followed by a loading state.
//
// Pure string work, so `node --test` covers it; vite.config.js writes the pages.
import { midDate } from "@aibytes/app-core/format.js";
import { rankedItems } from "@aibytes/app-core/order.js";
import { inFeed } from "@aibytes/app-core/visibility.js";
import { CATEGORIES, SOURCES } from "./filters.js";
import { editionPath, gistPath, weeklyPath } from "./route.js";

export const PRELOAD_ID = "content-preload";

const escape = (text) => String(text ?? "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const SOURCE_LABEL = Object.fromEntries(SOURCES.map((s) => [s.key, s.label]));
const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.label]));

/** "Monday, December 7, 2026" for "2026-12-07", in any time zone. */
export const fullDate = (date) => new Date(date + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/** The edition page's H1, the same text the app gives its own heading (App.jsx EditionApp). */
export const editionHeading = (date) => `aiBytes_ edition, ${fullDate(date)}`;

/** A weekly issue page's H1, the same text as the app's (App.jsx WeeklyIssueApp). */
export const weeklyHeading = (issue) => `aiBytes_ weekly issue #${issue.number}: ${issue.title}`;

/** The items a reader sees, in rank order: hidden and X rows left out, as the feed does. */
export const visibleItems = (items) => rankedItems(Array.isArray(items) ? items : []).filter(inFeed);

/** Every gist slug counts as having a page, unless the caller knows better. */
const ANY_GIST = () => true;

/**
 * One item as a row. The row links to the item's gist page on this site when it
 * has one, which is the link worth a crawler's time, else to the item itself.
 * `hasGist(slug)` says whether a gist has a page, so no row links to a 404.
 */
function itemRow(item, hasGist) {
  const meta = [CATEGORY_LABEL[item.category], SOURCE_LABEL[item.source]].filter(Boolean);
  const gist = item.gist && hasGist(item.gist) ? item.gist : null;
  const href = gist ? gistPath(gist) : item.url;
  const external = !gist;
  return `<li><a class="weekly-issue" href="${escape(href)}"${external ? ' target="_blank" rel="noopener"' : ""}>`
    + `<span class="weekly-issue__meta">${meta.map((m) => `<span>${escape(m)}</span>`).join("")}</span>`
    + `<span class="weekly-issue__title">${escape(item.title)}</span>`
    + (item.summary ? `<span class="weekly-issue__desc">${escape(item.summary)}</span>` : "")
    + `</a></li>`;
}

const page = ({ kicker, heading, lede, list, nav }) =>
  `<main id="main" class="redesign-main" data-snapshot=""><div class="workspace"><section class="weekly-archive">`
  + `<header class="weekly-archive__head"><p class="weekly-archive__kicker">${escape(kicker)}</p>`
  + `<h1 class="weekly-archive__title">${escape(heading)}</h1>`
  + (lede ? `<p class="weekly-archive__lede ldg-prose">${lede}</p>` : "")
  + `</header>${list}`
  + (nav.length ? `<nav class="weekly-archive__lede ldg-prose" aria-label="More">${nav.join(" · ")}</nav>` : "")
  + `</section></div></main>`;

const link = (href, text) => `<a href="${escape(href)}">${escape(text)}</a>`;

/** An edition page (and the home page, which shows the latest edition). `older` is the edition before it, if any. */
export function editionSnapshot({ date, items, older, hasGist = ANY_GIST }) {
  const shown = visibleItems(items);
  return page({
    kicker: "Daily edition",
    heading: editionHeading(date),
    lede: `${shown.length} AI launches, repos, threads and news stories for developers, picked for ${escape(midDate(date))}.`,
    list: `<ol class="weekly-list">${shown.map((item) => itemRow(item, hasGist)).join("")}</ol>`,
    nav: [
      ...(older ? [link(editionPath(older.date), `← ${midDate(older.date)}`)] : []),
      link(weeklyPath(), "Weekly archive"),
    ],
  });
}

/** A weekly issue page. `older` is the issue before it, if any. */
export function weeklyIssueSnapshot({ issue, older, hasGist = ANY_GIST }) {
  const shown = visibleItems(issue.items);
  return page({
    kicker: `Weekly · ${midDate(issue.published_on)}`,
    heading: weeklyHeading(issue),
    lede: issue.description ? escape(issue.description) : "",
    list: `<ol class="weekly-list">${shown.map((item) => itemRow(item, hasGist)).join("")}</ol>`,
    nav: [
      ...(older ? [link(weeklyPath(older.slug), `← Issue #${older.number}`)] : []),
      link(weeklyPath(), "Weekly archive"),
      link("/", "Daily edition"),
    ],
  });
}

/** The weekly archive: every issue, newest first, as the app lists them. */
export function weeklyArchiveSnapshot({ issues }) {
  const rows = issues.map((issue) => `<li><a class="weekly-issue" href="${escape(weeklyPath(issue.slug))}">`
    + `<span class="weekly-issue__meta"><span>Issue #${escape(issue.number)}</span><time datetime="${escape(issue.published_on)}">${escape(midDate(issue.published_on))}</time></span>`
    + `<span class="weekly-issue__title">${escape(issue.title)}</span>`
    + (issue.description ? `<span class="weekly-issue__desc">${escape(issue.description)}</span>` : "")
    + `</a></li>`).join("");
  return page({
    kicker: "Weekly",
    heading: "aiBytes_ archive",
    lede: `Every Monday issue on aibytes.io. ${link("/", "Daily edition")}`,
    list: `<ol class="weekly-list">${rows}</ol>`,
    nav: [],
  });
}

/**
 * The JSON the page's app would fetch first, keyed by its path under content/
 * ("index.json", "editions/2026-12-07.json"). Every "<" is written as \u003c,
 * so nothing in it can close the script.
 */
export function preloadScript(files) {
  return `<script type="application/json" id="${PRELOAD_ID}">${JSON.stringify(files).replace(/</g, "\\u003c")}</script>`;
}

/** `html` (a built page) with `markup` inside its empty #root and the preload after it. */
export function withSnapshot(html, markup, files) {
  if (!html.includes('<div id="root"></div>')) throw new Error("withSnapshot: the page has no empty #root");
  return html.replace('<div id="root"></div>', () => `<div id="root">${markup}</div>${files ? preloadScript(files) : ""}`);
}
