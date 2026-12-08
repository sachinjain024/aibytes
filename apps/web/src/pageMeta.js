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
  const { title, description, url, robots, image, imageAlt, imageWidth, imageHeight, largeImage, jsonLd, breadcrumbs } = head.image ? head : { ...head, ...DEFAULT_IMAGE };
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
    ...(breadcrumbs?.length ? [`<script type="application/ld+json">${jsonForScript(breadcrumbList(breadcrumbs))}</script>`] : []),
  ].join("\n    ");
  return html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, () => `<meta name="description" content="${escape(description)}" />`)
    .replace("</head>", () => `  ${tags}\n  </head>`);
}

/**
 * The head for /weekly/issue-N, from its weekly/index.json entry. With the
 * issue's items (the build passes them) it also carries the issue's structured
 * data; the app, which only needs the title, leaves them out.
 */
export function weeklyIssueHead(entry, items, hasGist = ANY_GIST) {
  const head = {
    title: `aiBytes_ #${entry.number}: ${entry.title}`,
    description: entry.description || `Issue #${entry.number} of aiBytes_, the week in AI for developers.`,
    url: weeklyUrl(entry.slug),
  };
  if (!items) return head;
  return {
    ...head,
    jsonLd: collectionPage({ url: head.url, name: head.title, description: head.description, datePublished: entry.published_on, mainEntity: itemList(items, hasGist) }),
    breadcrumbs: [HOME_CRUMB, ARCHIVE_CRUMB, { name: `Issue #${entry.number}`, url: head.url }],
  };
}

/** The archive's head with its structured data: every issue, newest first. */
export function weeklyArchiveHead(issues) {
  return {
    ...WEEKLY_ARCHIVE_HEAD,
    jsonLd: collectionPage({
      url: WEEKLY_ARCHIVE_HEAD.url,
      name: WEEKLY_ARCHIVE_HEAD.title,
      description: WEEKLY_ARCHIVE_HEAD.description,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: issues.length,
        itemListElement: issues.map((issue, at) => ({ "@type": "ListItem", position: at + 1, name: `Issue #${issue.number}: ${issue.title}`, url: weeklyUrl(issue.slug) })),
      },
    }),
    breadcrumbs: [HOME_CRUMB, ARCHIVE_CRUMB],
  };
}

// Structured data (AIB-171i, item 4). The site and its publisher are one node
// each, named by @id, so every page can point at them.
const HOME_URL = SITE_ORIGIN + "/";
const ORGANIZATION_ID = HOME_URL + "#organization";
const WEBSITE_ID = HOME_URL + "#website";

/** A BreadcrumbList from [{ name, url }], home first. */
export function breadcrumbList(crumbs) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, at) => ({ "@type": "ListItem", position: at + 1, name: crumb.name, item: crumb.url })),
  };
}

const HOME_CRUMB = { name: "aiBytes_", url: HOME_URL };
const ARCHIVE_CRUMB = { name: "Weekly archive", url: weeklyUrl() };

/** Every gist slug counts as having a page, unless the caller knows better. */
const ANY_GIST = () => true;

/** Where a list entry for an item points: its gist page when it has one, else the item. */
const itemUrl = (item, hasGist) => (item.gist && hasGist(item.gist) ? gistUrl(item.gist) : item.url);

/** An ItemList of the items a reader sees, in rank order. */
function itemList(items, hasGist) {
  const shown = rankedItems(Array.isArray(items) ? items : []).filter(inFeed);
  return {
    "@type": "ItemList",
    numberOfItems: shown.length,
    itemListElement: shown.map((item, at) => ({ "@type": "ListItem", position: at + 1, name: item.title, url: itemUrl(item, hasGist) })),
  };
}

/** A CollectionPage on this site: an edition, an issue or the archive. */
const collectionPage = ({ url, name, description, datePublished, mainEntity }) => ({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": url,
  url,
  name,
  description,
  inLanguage: "en",
  isPartOf: { "@id": WEBSITE_ID },
  publisher: { "@id": ORGANIZATION_ID },
  ...(datePublished ? { datePublished } : {}),
  mainEntity,
});

/** The head for /, which shows the latest edition but is its own address (AIB-171i). */
export const HOME_HEAD = {
  title: "aiBytes_ · Daily AI news, launches and repos for developers",
  description: "The latest in AI for developers: Product Hunt launches, trending GitHub repos, Hacker News threads and AI news, curated into one daily edition.",
  url: HOME_URL,
  jsonLd: {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: HOME_URL,
        name: "aiBytes_",
        description: "The latest in AI for developers, in one daily edition and a weekly newsletter.",
        inLanguage: "en",
        publisher: { "@id": ORGANIZATION_ID },
      },
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: "aiBytes_",
        url: HOME_URL,
        logo: { "@type": "ImageObject", url: SITE_ORIGIN + "/apple-touch-icon.png", width: 180, height: 180 },
        sameAs: ["https://newsletter.aibytes.io", "https://github.com/sachinjain024/aibytes"],
      },
    ],
  },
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

export function editionHead(date, items, hasGist = ANY_GIST) {
  const shown = rankedItems(Array.isArray(items) ? items : []).filter(inFeed);
  const day = longDate(date);
  const top = shown.slice(0, 3).map((item) => String(item.title).trim());
  const rest = shown.length - top.length;
  const lead = top.length ? `${day}: ${top.join("; ")}${rest > 0 ? ` and ${rest} more` : ""}.` : `${day}.`;
  const url = SITE_ORIGIN + editionPath(date);
  const title = editionTitle(date);
  const description = cutAtWord(`${lead} AI launches, repos, threads and news for developers.`);
  return {
    title,
    description,
    url,
    jsonLd: collectionPage({ url, name: title, description, datePublished: date, mainEntity: itemList(items, hasGist) }),
    breadcrumbs: [HOME_CRUMB, { name: day, url }],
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
export function gistHead(gist, { titleSuffix } = {}) {
  const url = gistUrl(gist.slug);
  // A suffix tells apart gists that share a title (gistSite.js titleSuffixes).
  const title = titleSuffix ? `${gist.title} (${titleSuffix}) · aiBytes_` : `${gist.title} · aiBytes_`;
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
      ...(head.image ? { image: head.image } : { image: DEFAULT_IMAGE.image }),
      author: { "@type": "Organization", "@id": ORGANIZATION_ID, name: "aiBytes_", url: HOME_URL },
      publisher: { "@type": "Organization", "@id": ORGANIZATION_ID, name: "aiBytes_", url: HOME_URL, logo: { "@type": "ImageObject", url: SITE_ORIGIN + "/apple-touch-icon.png" } },
    },
    breadcrumbs: [HOME_CRUMB, ...appearanceCrumbs(gist.appearances?.[0]), { name: gist.title, url }],
  };
}

/** The crumbs between home and a gist: the edition, or the archive and the issue, it first appeared in. */
function appearanceCrumbs(first) {
  if (first?.edition_date) return [{ name: longDate(first.edition_date), url: SITE_ORIGIN + editionPath(first.edition_date) }];
  const number = /^issue-(\d+)$/.exec(first?.issue_slug || "");
  if (number) return [ARCHIVE_CRUMB, { name: `Issue #${number[1]}`, url: weeklyUrl(first.issue_slug) }];
  return [];
}
