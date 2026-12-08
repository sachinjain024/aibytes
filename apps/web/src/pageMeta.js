// A built page's <head>: its own title, description, canonical URL and Open
// Graph tags, so a weekly issue is indexable and shares with a real preview
// before any script runs. Pure string work, so `node --test` can check it;
// vite.config.js applies it when it writes each page.
import { rankedItems } from "@aibytes/app-core/order.js";
import { inFeed } from "@aibytes/app-core/visibility.js";
import { editionPath, gistUrl, onboardingPath, privacyPath, savedPath, SITE_ORIGIN, weeklyUrl } from "./route.js";

const escape = (text) => String(text)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// JSON for a <script type="application/ld+json"> block: every "<" is written as
// \u003c, so neither "</script" nor "<!--" can appear inside it.
const jsonForScript = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

/** The share image for a page without a large one of its own (AIB-171i); its source is apps/web/brand/og-image.html. */
export const DEFAULT_IMAGE = {
  image: SITE_ORIGIN + "/og-image.png",
  imageAlt: "aiBytes_: the latest in AI for developers, in one daily edition.",
  imageWidth: 1200,
  imageHeight: 630,
  largeImage: true,
};

/**
 * `html` with its <title> and description replaced and canonical + OG tags added,
 * and a robots tag and a JSON-LD block if given. The og:image is the head's own,
 * else DEFAULT_IMAGE.
 */
export function withHead(html, head) {
  const { title, description, url, robots, image, imageAlt, imageWidth, imageHeight, largeImage, jsonLd } = head.image ? head : { ...head, ...DEFAULT_IMAGE };
  const tags = [
    ...(robots ? [`<meta name="robots" content="${escape(robots)}" />`] : []),
    `<link rel="canonical" href="${escape(url)}" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:site_name" content="aiBytes_" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:url" content="${escape(url)}" />`,
    ...(image ? [`<meta property="og:image" content="${escape(image)}" />`] : []),
    ...(image && imageWidth && imageHeight ? [`<meta property="og:image:width" content="${imageWidth}" />`, `<meta property="og:image:height" content="${imageHeight}" />`] : []),
    ...(image && imageAlt ? [`<meta property="og:image:alt" content="${escape(imageAlt)}" />`] : []),
    `<meta name="twitter:card" content="${image && largeImage ? "summary_large_image" : "summary"}" />`,
    ...(jsonLd ? [`<script type="application/ld+json">${jsonForScript(jsonLd)}</script>`] : []),
  ].join("\n    ");
  return html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, () => `<meta name="description" content="${escape(description)}" />`)
    .replace("</head>", () => `  ${tags}\n  </head>`);
}

/** The head for /weekly/issue-N, from its weekly/index.json entry. */
export function weeklyIssueHead(entry) {
  return {
    title: `aiBytes_ #${entry.number}: ${entry.title}`,
    description: entry.description || `Issue #${entry.number} of aiBytes_, the week in AI for developers.`,
    url: weeklyUrl(entry.slug),
  };
}

/** The head for /, which shows the latest edition but is its own address (AIB-171i). */
export const HOME_HEAD = {
  title: "aiBytes_ · Daily AI news, launches and repos for developers",
  description: "The latest in AI for developers: Product Hunt launches, trending GitHub repos, Hacker News threads and AI news, curated into one daily edition.",
  url: SITE_ORIGIN + "/",
};

/** "Dec 7, 2026" for "2026-12-07", the same in every time zone. */
const longDate = (date) => new Date(date + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/**
 * The head for /YYYY-MM-DD/, from that edition's items: a title naming the day
 * and a description naming its top items, so no two edition pages look alike
 * to a search engine (AIB-171i).
 */
/** An edition page's title; the app sets the same one when it moves between days. */
export const editionTitle = (date) => `AI for developers, ${longDate(date)} · aiBytes_`;

export function editionHead(date, items) {
  const shown = rankedItems(Array.isArray(items) ? items : []).filter(inFeed);
  const day = longDate(date);
  const top = shown.slice(0, 3).map((item) => String(item.title).trim());
  const rest = shown.length - top.length;
  const lead = top.length ? `${day}: ${top.join("; ")}${rest > 0 ? ` and ${rest} more` : ""}.` : `${day}.`;
  return {
    title: editionTitle(date),
    description: cutAtWord(`${lead} AI launches, repos, threads and news for developers.`),
    url: SITE_ORIGIN + editionPath(date),
  };
}

/** The head for the /weekly archive. */
export const WEEKLY_ARCHIVE_HEAD = {
  title: "aiBytes_ · Weekly archive",
  description: "Every aiBytes_ weekly issue: the week's AI news, launches, repos and Hacker News threads for developers.",
  url: weeklyUrl(),
};

/** The head for /saved: personal, so nothing for a search engine to index. */
export const SAVED_HEAD = {
  title: "aiBytes_ · Saved",
  description: "Your saved aiBytes_ items, from every edition and weekly issue.",
  url: SITE_ORIGIN + savedPath(),
  robots: "noindex",
};

/** The head for /privacy: public, and the URL Google's sign-in consent screen links to. */
export const PRIVACY_HEAD = {
  title: "aiBytes_ · Privacy",
  description: "What aiBytes_ keeps when you save items or sign in with Google, where it is kept, and how to delete it.",
  url: SITE_ORIGIN + privacyPath(),
};

/** The head for /extension-onboarding (AIB-76n): opened by the extension on install, so noindex. */
export const ONBOARDING_HEAD = {
  title: "aiBytes_ · Chrome extension",
  description: "Set up the aiBytes_ Chrome extension: pin it to your toolbar, then sign in to sync your stars.",
  url: SITE_ORIGIN + onboardingPath(),
  robots: "noindex",
};

const DESCRIPTION_MAX = 155;

/** Text cut at a word boundary to at most DESCRIPTION_MAX characters, with an ellipsis when cut. */
function cutAtWord(text) {
  const clean = String(text).replace(/\s+/g, " ").trim();
  if (clean.length <= DESCRIPTION_MAX) return clean;
  const cut = clean.slice(0, DESCRIPTION_MAX);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.\-–—]+$/, "") + "…";
}

/**
 * The head for /gists/<slug> (spec AIB-145y-app-gist-pages). Only a `full` gist
 * is indexed and carries structured data; a `brief` or `preview` one is noindex
 * but keeps its canonical address and share tags.
 */
export function gistHead(gist) {
  const url = gistUrl(gist.slug);
  const title = `${gist.title} · aiBytes_`;
  const description = cutAtWord(gist.lede ?? `${gist.preview?.author_name} on X: ${gist.preview?.text}`);
  const head = { title, description, url };
  // The share preview: a figure first (AIB-167e), else the item's thumbnail, both
  // shown large. A logo or avatar (often 80px) made a poor preview, so a gist
  // without a picture of its own takes the site's card (withHead's default, AIB-171i).
  if (gist.figure?.url && gist.kind !== "x_post") {
    Object.assign(head, { image: gist.figure.url, imageAlt: gist.figure.alt, largeImage: true });
  } else if (gist.image?.url && gist.image.type === "thumbnail") {
    Object.assign(head, { image: gist.image.url, largeImage: true });
  }
  if (gist.depth !== "full") return { ...head, robots: "noindex" };
  return {
    ...head,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: gist.title,
      description,
      datePublished: gist.created_at,
      dateModified: gist.updated_at,
      mainEntityOfPage: url,
      isBasedOn: gist.source_url,
      author: { "@type": "Organization", name: "aiBytes_", url: SITE_ORIGIN },
      publisher: { "@type": "Organization", name: "aiBytes_", url: SITE_ORIGIN },
    },
  };
}
