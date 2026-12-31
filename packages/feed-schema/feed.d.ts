/**
 * The aiBytes_ content contract - types for consumers.
 *
 * The producer is the curate step in this repo, run daily by GitHub Actions. The
 * output is committed and served as static JSON from GitHub Pages, at aibytes.io:
 *
 *   https://aibytes.io/content/index.json
 *   https://aibytes.io/content/editions/2026-08-27.json
 *   https://aibytes.io/content/tags.json
 *   https://aibytes.io/content/weekly/index.json
 *
 * Consumers are the web app, the Chrome extension, and the weekly newsletter
 * skill. They import this from the workspace. Keep it in step with the
 * `*.schema.json` files next to it, which are the contract of record.
 *
 * A shipped Chrome extension cannot be hotfixed, so treat every field as
 * append-only: add, never rename or remove. Anything breaking bumps
 * `schema_version`, and a consumer that does not know a version must refuse it
 * rather than guess.
 */

/** Bumped only for a breaking change. Refuse a version you do not know. */
export type SchemaVersion = 1;

/** Exactly one per item: the primary filter chip and the section heading. */
export type Category = "launches" | "repos" | "news" | "hn";

/** The fetcher that produced the item; matches a source module's NAME. */
export type Source = "producthunt" | "hackernews" | "techcrunch" | "github";

/**
 * How the 40px card image is treated. `none` means the source mark fills the
 * slot instead, which is the Hacker News case.
 */
export type ImageType = "logo" | "avatar" | "thumbnail" | "none";

/** No image; the source mark fills the slot. */
export interface NoImage {
  type: "none";
  url?: never;
}

/** A real image: rounded for a logo, a circle for an avatar, cropped square for a thumbnail. */
export interface SourceImage {
  type: Exclude<ImageType, "none">;
  url: string;
}

export type ItemImage = NoImage | SourceImage;

/**
 * Present only when the source reports something, and rendered in this order:
 * upvotes or points, stars gained, comments.
 */
export interface Signals {
  /** Product Hunt votes. */
  upvotes?: number;
  /** Hacker News points. */
  points?: number;
  /** Comments on the source page. */
  comments?: number;
  /** GitHub total stars. */
  stars?: number;
  /** GitHub stars gained over the window. */
  stars_gained?: number;
  /** GitHub forks. */
  forks?: number;
}

/** Small per-source extras for the card's meta row. */
export interface ItemMeta {
  /** GitHub repo language; shown as a dot plus name. */
  language?: string | null;
  /** HN submitter or article byline. */
  author?: string | null;
  /** TechCrunch reading time, as the source phrases it. */
  reading_time?: string | null;
}

export interface EditionItem {
  /**
   * `<source-prefix>-<slug>-<edition date>`, e.g. "ph-chatcut-2026-08-27".
   * Unique within the edition and globally, which is what makes a save
   * (item_id + edition_date) resolvable.
   */
  id: string;
  /** Links to `url`. */
  title: string;
  /** One line, at most 200 chars. */
  summary: string;
  /** Where the title links: the product site, the article, the repo. */
  url: string;
  source: Source;
  /**
   * The source page the source name links to: the PH page, the HN thread, the
   * GitHub repo. Equal to `url` where the source is the destination.
   */
  source_url: string;
  category: Category;
  /** Zero to four display names, drawn only from `tags.json`. */
  tags: string[];
  image: ItemImage;
  signals?: Signals;
  meta?: ItemMeta;
  /** Absent for GitHub trending, which has no publish date. */
  published_at?: string;
  /** Hidden items are skipped by the site and the newsletter, and excluded from `counts`. */
  hidden: boolean;
  /**
   * Place in the edition's one reading order across every source, 1 first.
   * All or none per edition: absent on editions written before it existed,
   * otherwise exactly 1..N over every item, hidden ones included. Sort
   * ascending; the visible ranks need not be contiguous. Independent of the
   * order of `items`, which stays grouped by category.
   */
  rank?: number;
  /**
   * AIB-145y: the slug of this item's gist, at aibytes.io/gists/<slug>. Absent
   * before gists launched and when gist writing failed for this item; the card
   * then opens the source as before.
   */
  gist?: string;
  /** AIB-145y: Hacker News only. Seen on the front page; absent otherwise, never false. */
  front_page?: true;
}

/**
 * Visible items per category - hidden items are not counted. All four keys are
 * always present, even at zero.
 */
export type EditionCounts = Record<Category, number>;

/** Weekly issue files may also tally starrable X posts (AIB-145y T36). */
export type WeeklyCounts = EditionCounts & { x?: number };

/** Weekly items may be `x`; edition items may not. */
export type WeeklySource = Source | "x";
export type WeeklyCategory = Category | "x";

export interface WeeklyItem extends Omit<EditionItem, "source" | "category"> {
  source: WeeklySource;
  category: WeeklyCategory;
}

/** One day: `content/editions/YYYY-MM-DD.json`. */
export interface Edition {
  schema_version: SchemaVersion;
  /** The edition date, and the file's name. */
  date: string;
  /** UTC timestamp of the curate run. */
  generated_at: string;
  counts: EditionCounts;
  /**
   * Written in category order then by rank within the category. Re-sort for
   * your own views rather than relying on it.
   */
  items: EditionItem[];
}

export interface EditionRef {
  date: string;
  /** Relative to `index.json`; resolve it against the index URL. */
  path: string;
  /** Visible items - the sum of the edition's counts. */
  total: number;
  /** The edition's own `generated_at`, copied here for "updated 4h ago". */
  generated_at: string;
}

/** `content/index.json` - what drives the edition bar and the calendar popover. */
export interface EditionIndex {
  schema_version: SchemaVersion;
  /** The curate run that last changed which editions exist; a hide does not touch it. */
  generated_at: string;
  /** Newest first, strictly descending. `editions[0]` is what `/` resolves to. */
  editions: EditionRef[];
}

export interface Tag {
  /** The display name, and the exact string an item carries in `tags`. */
  name: string;
  /** The URL form, as in `?t=agents,open-source`. */
  slug: string;
}

export interface TagGroup {
  /** Group heading in the filter dropdown. */
  name: string;
  tags: Tag[];
}

/** `content/tags.json` - the fixed vocabulary, hand-maintained. */
export interface TagList {
  schema_version: SchemaVersion;
  /** In the order the dropdown shows them. */
  groups: TagGroup[];
}

export interface HiddenEntry {
  id: string;
  /** Matches the id's date suffix. */
  edition_date: string;
  hidden_at: string;
  reason?: string;
}

/**
 * `content/hidden.json` - what is currently hidden, newest first. It tracks the
 * flag rather than accumulating history: an unhide removes the entry.
 */
export interface HiddenLog {
  schema_version: SchemaVersion;
  hidden: HiddenEntry[];
}

export interface ManualEntry {
  id: string;
  /** Matches the id's date suffix. */
  edition_date: string;
  added_at: string;
  /** The item as published. Its rank is in the edition, and moves. */
  item: Omit<EditionItem, "rank">;
}

/**
 * `content/manual.json` - items the publisher added by hand (AIB-168j), newest
 * first. For the pipeline, not for readers: the edition carries the items.
 * Optional, so a tree without it is valid.
 */
export interface ManualLog {
  schema_version: SchemaVersion;
  manual: ManualEntry[];
}

/** One published weekly issue in `content/weekly/index.json` (AIB-105j). */
export interface WeeklyIssueRef {
  /** The issue number, 1 up. */
  number: number;
  /** Always `issue-{number}`; the page lives at `https://aibytes.io/weekly/{slug}`. */
  slug: string;
  title: string;
  /** May be empty. */
  description: string;
  /** The Monday send date, YYYY-MM-DD. */
  published_on: string;
  /** Repo-relative path of the issue's newsletter HTML, the source of `path`. */
  source: string;
  /** Relative to `content/`: `weekly/issues/{slug}.json`. */
  path: string;
}

/** `content/weekly/index.json` - the archive at `/weekly`, newest first. */
export interface WeeklyIndex {
  schema_version: SchemaVersion;
  /** Strictly descending by `number`. */
  issues: WeeklyIssueRef[];
}

/**
 * `content/weekly/issues/issue-N.json` - one weekly issue as an edition-shaped
 * feed: AI News, Products, Repos and HN. Official Announcements and Viral on X
 * are carried from Issue 19 as `source: "x"` items when those rows have a gist
 * href. Items follow `WeeklyItem`, except that `id` ends `-issue-{number}`
 * instead of an edition date, and `rank` is the issue's reading order.
 */
export interface WeeklyIssue {
  schema_version: SchemaVersion;
  number: number;
  slug: string;
  title: string;
  description: string;
  published_on: string;
  /** UTC timestamp of the last build that changed the issue. */
  generated_at: string;
  counts: WeeklyCounts;
  items: WeeklyItem[];
}

// ---------------------------------------------------------------------------
// Gists (AIB-145y): content/gists/<slug>.json, shown at aibytes.io/gists/<slug>
// and in the side panel. docs/specs/AIB-145y-gist-contract.md is the source;
// gist.schema.json is the contract of record and gist_contract.py its checks.
// Caps below are restated as comments only; their single definition is in
// gist_contract.py.

/** Picks the sections and stats a gist may carry. Separate from `Source`: X posts have no fetcher. */
export type GistKind = "news" | "hn" | "repo" | "launch" | "x_post";

/**
 * `full` is written from the source and indexed by search engines. `brief`
 * (the source could not be read) and `preview` (an X post) are published with
 * `noindex` and left out of the sitemap.
 */
export type GistDepth = "full" | "brief" | "preview";

/** 3 to 5 points, each at most 200 chars. Every kind but x_post; required on a full gist. */
export interface KeyPointsSection { key: "key_points"; points: string[] }
/** news only. At most 320 chars. */
export interface WhyItMattersSection { key: "why_it_matters"; text: string }
/** launch only, when the source says. At most 240 chars. */
export interface WhoItsForSection { key: "who_its_for"; text: string }
/** launch only, when the source says. At most 240 chars. */
export interface PricingSection { key: "pricing"; text: string }
/** repo only: one install or run line, at most 200 chars, from the README. */
export interface TryItSection { key: "try_it"; command: string }

export type DiscussionStance = "agreed" | "disputed" | "counterpoint" | "theme";
/** hn only: 3 to 5 themes of the thread, each linked to the comment it rests on. */
export interface DiscussionSection {
  key: "discussion";
  points: { stance: DiscussionStance; text: string; url: string }[];
}
/** repo only: 2 to 5 themes from the most-discussed open issues. */
export interface WhatsOpenSection {
  key: "whats_open";
  points: { text: string; url?: string }[];
}

/** Rendered in this order, each key at most once. Sections with nothing behind them are left out. */
export type GistSection =
  | KeyPointsSection
  | WhyItMattersSection
  | WhoItsForSection
  | PricingSection
  | TryItSection
  | DiscussionSection
  | WhatsOpenSection;

/**
 * Typed per kind; every key optional within its kind; `news` has none. Ages
 * ("19h", "3 years") are worked out against `stats_as_of` when shown.
 */
export interface HnStats { points?: number; comments?: number; submitted_by?: string; posted_at?: string }
export interface RepoStats {
  stars?: number;
  stars_gained?: number;
  forks?: number;
  language?: string;
  /** An SPDX id, or "Other". */
  license?: string;
  /** YYYY-MM-DD. */
  created_on?: string;
  contributors?: number;
  open_issues?: number;
  last_release?: { tag: string; published_on: string };
}
export interface LaunchStats { upvotes?: number; comments?: number }
export interface XPostStats { likes?: number; reposts?: number; replies?: number; views?: number }
export type GistStats = HnStats | RepoStats | LaunchStats | XPostStats;

/**
 * `destination`: the thing itself. `discussion`: the page about it (HN
 * thread, Product Hunt launch). `source`: anything else the gist drew on.
 * The closing buttons are the destination link, then the discussion link.
 * Stored clean: `ref=aiBytes_` is appended when a link is rendered.
 */
export type GistLinkRole = "destination" | "discussion" | "source";
export interface GistLink { role: GistLinkRole; title: string; url: string }

/** A daily item or a weekly issue item that carried this source. Oldest first. */
export type GistAppearance =
  | { item_id: string; edition_date: string; issue_slug?: never }
  | { item_id: string; issue_slug: string; edition_date?: never };

/** An X post, copied from the saved Grok snapshot, never written by Claude. */
export interface XPreview {
  /** `announcement`: an Official Announcement in the newsletter; `insight`: Viral on X. */
  bucket: "announcement" | "insight";
  author_name: string;
  author_handle: string;
  /** YYYY-MM-DD. */
  posted_on: string;
  /** At most 4,000 chars. */
  text: string;
  media: "none" | "image" | "video" | "gif" | "link";
}

/** An image shown full width under the lede. Opt-in and set by hand (AIB-167e). */
export interface GistFigure {
  url: string;
  /** 1 to 200 chars. */
  alt: string;
}

/** One gist: `content/gists/<slug>.json`. */
export interface Gist {
  schema_version: SchemaVersion;
  /** The file name and the URL. Never changes once published. */
  slug: string;
  kind: GistKind;
  /** Absent on an x_post, and only there. */
  source?: Source;
  /** Absent on an x_post, and only there. */
  category?: Category;
  /** At most 200 chars. Never rewritten. */
  title: string;
  url: string;
  source_url: string;
  tags: string[];
  image: ItemImage;
  depth: GistDepth;
  /** 40 to 320 chars; the page's meta description. Required except on a preview. */
  lede?: string;
  sections: GistSection[];
  stats?: GistStats;
  /** When `stats` was read, UTC. Present exactly when `stats` is. */
  stats_as_of?: string;
  /** Hacker News only: seen on the front page. Never false. */
  front_page?: true;
  /** x_post only, and required there. */
  preview?: XPreview;
  /** Never on an x_post. Absent on almost every gist. */
  figure?: GistFigure;
  /**
   * Launch gists only: Product Hunt's id for the launch, digits. Launches of
   * one product share a `source_url`; this tells them apart (AIB-180j).
   */
  launch_id?: string;
  /** 1 to 8. */
  links: GistLink[];
  /** At least one. The gist is shown while any of these items is visible. */
  appearances: GistAppearance[];
  created_at: string;
  updated_at: string;
}

/** One entry in `content/gists/index.json`. */
export interface GistIndexEntry {
  slug: string;
  /** The gist's `source_url` normalised, plus `#launch_id` for a launch; see the contract spec. */
  source_key: string;
  /** Relative to `content/`: `gists/{slug}.json`. */
  path: string;
  created_at: string;
}

/**
 * `content/gists/index.json` - every gist, sorted by slug. Read by the daily
 * run and the build; the app never loads it, since an item carries its slug.
 */
export interface GistIndex {
  schema_version: SchemaVersion;
  /** The last run that added a gist. */
  generated_at: string;
  gists: GistIndexEntry[];
}
