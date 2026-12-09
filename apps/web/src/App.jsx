import React from "react";
import { Card } from "@aibytes/design-system/components/content/Card.jsx";
import { EmptyState } from "@aibytes/design-system/components/content/EmptyState.jsx";
import { EndCard } from "@aibytes/design-system/components/content/EndCard.jsx";
import { CardGrid, RowList, StatusMessage } from "@aibytes/design-system/components/content/Feed.jsx";
import { ListRow } from "@aibytes/design-system/components/content/ListRow.jsx";
import { SaveBanner } from "@aibytes/design-system/components/content/SaveBanner.jsx";
import { SectionHeading } from "@aibytes/design-system/components/content/SectionHeading.jsx";
import { ActiveFilters } from "@aibytes/design-system/components/navigation/ActiveFilters.jsx";
import { AppHeader } from "@aibytes/design-system/components/navigation/AppHeader.jsx";
import { EditionBar } from "@aibytes/design-system/components/navigation/EditionBar.jsx";
import { FilterPanel } from "@aibytes/design-system/components/navigation/FilterPanel.jsx";
import { Sidebar } from "@aibytes/design-system/components/navigation/Sidebar.jsx";
import { Toolbar } from "@aibytes/design-system/components/navigation/Toolbar.jsx";
import { loadEdition, loadGistPage, loadIndex, loadTags, loadWeeklyIndex, loadWeeklyIssue } from "./content.js";
import { filesToLoad, leftOutNote, savedFeed, savedGroups } from "@aibytes/app-core/saved.js";
import { CATEGORIES, countMatches, describeFilters, filtersToSearch, matches, NO_FILTERS, parseFilters, SOURCES } from "./filters.js";
import { inFeed } from "@aibytes/app-core/visibility.js";
import { FOOTER_LINKS, GITHUB_URL, mailto, SUBSCRIBE_HREF } from "./footer.js";
import { longDate, midDate, shortDate } from "@aibytes/app-core/format.js";
import { useChoice, useDismiss, useGridColumns, useMedia, useReactions, useReadHistory, useReturnFocus, useSaves, useTheme } from "./hooks.js";
import { localReadHistory } from "@aibytes/app-core/readHistory.js";
import { useGistHome } from "./useGistHome.js";
import { screenOrder } from "./home.js";
import { HOME_TEXT } from "./siteText.js";
import { GistNav } from "@aibytes/design-system/components/content/GistNav.jsx";
import { shownView } from "./layout.js";
import { groupedItems } from "./order.js";
import { rankedItems } from "@aibytes/app-core/order.js";
import { ORDER, PANEL_WIDTH, readWidth, VIEW, writeWidth } from "./prefs.js";
import { showBanner } from "./banner.js";
import { headerAccount } from "./header.js";
import { mergedLine } from "@aibytes/app-core/merge.js";
import { clearSaves, localSaves, readSaves } from "@aibytes/app-core/saves.js";
import { NewsletterPrompt } from "./NewsletterPrompt.jsx";
import { GistPage } from "./GistPage.jsx";
import { FeedGistPanel } from "./FeedGistPanel.jsx";
import { track } from "./analytics.js";
import { focusMainAfterClose, isOpenCard, keepGist, withoutGist } from "./gistPanel.js";
import { editionTitle, gistHead, HOME_HEAD, ONBOARDING_HEAD, PRIVACY_HEAD, WEEKLY_ARCHIVE_HEAD, weeklyIssueHead } from "./pageMeta.js";
import { failureReport, initialPrompt, promptReducer, shouldOpenPrompt } from "./newsletterPrompt.js";
import { NEWSLETTER_PRIVACY, showSubscribeOptions } from "./subscribeOptions.js";
import { extensionStatus, oneAtATime, reconcile } from "./extensionBridge.js";
import { dismissPromo, EXTENSION_LIVE, isDesktopChromium, promoDismissed, STORE_URL } from "./extension.js";
import { ExtensionPromo } from "@aibytes/design-system/components/extension/ExtensionPromo.jsx";
import { t as extensionCopy } from "./copy/extension.js";
import { ExtensionOnboarding, useOnboarding, useOnboardingEffects } from "./ExtensionOnboarding.jsx";
import { ReaderListContext, usePhoneReader } from "./Reader.jsx";
import { keepReader } from "./reader.js";
import { editionPath, gistParam, gistPath, gistUrl, olderEdition, olderWeeklyIssue, parseRoute, pickEdition, pickWeeklyIssue, savedPath, weeklyPath } from "./route.js";

// The sidebar's links: live ones first, then those not live yet. GitHub is
// left out because the masthead already carries it.
const SIDEBAR_LINKS = [...FOOTER_LINKS.filter((l) => l.href && l.label !== "GitHub"), ...FOOTER_LINKS.filter((l) => !l.href)];

const here = () => ({ pathname: window.location.pathname, search: window.location.search });

// The current path and query, kept in step with back and forward. A new
// edition is a history entry; a filter change replaces the current one, so
// Back leaves the edition rather than unpicking chips one by one. A replace
// keeps the entry's state (it says whether this page view pushed the open gist),
// and `scroll: false` leaves the scroll where it is (opening a panel).
function useLocation() {
  const [location, setLocation] = React.useState(here);
  React.useEffect(() => {
    const onPop = () => setLocation(here());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const navigate = React.useCallback((to, { replace = false, state, scroll = true } = {}) => {
    window.history[replace ? "replaceState" : "pushState"](state === undefined ? (replace ? window.history.state : null) : state, "", to);
    setLocation(here());
    if (!replace && scroll) window.scrollTo(0, 0);
  }, []);
  return [location, navigate];
}

// The reader's account (AIB-75v app-accounts): `user` is undefined while
// Firebase restores the session, null when signed out, and { uid, name,
// photoUrl? } when signed in; `merged` is how many local saves the last
// sign-in added, shown once on /saved; `signInFailed` shows the error line until
// the next try or page.
const AccountContext = React.createContext({
  user: null, extensionSync: null, syncExtension: async () => ({ action: "absent" }), subscribeWith: async () => ({ failed: "unauthenticated" }), merged: 0, signInFailed: false, subscribed: undefined, prompt: null, reactionStore: null,
  signIn() {}, signOut() {}, dismiss() {}, clearMerged() {}, subscribe() {}, closePrompt() {},
});

// Firebase loads just after the first paint (decision 1, revised 9 Nov): every
// page draws as fast as without it, and Sign in, or a returning reader's
// avatar, appears a moment later. One load per session; a failed one (offline)
// is retried by the next Sign in.
let firebase = null;
function loadFirebase() {
  firebase ||= Promise.all([import("./account.js"), import("@aibytes/app-core/accountSaves.js"), import("./subscriber.js"), import("./reactions.js")]).then(
    ([account, store, subscribers, gistReactions]) => ({ ...account, ...store, ...subscribers, reactions: gistReactions.reactions }),
    (error) => { firebase = null; throw error; },
  );
  return firebase;
}

// The extension's sign-in follows the site's (AIB-76n site-extension), one
// reconcile at a time. Without the extension it asks for status and stops.
const reconcileExtension = oneAtATime((user) => reconcile(user));

// After the browser has painted and gone idle, or at most a second later.
function afterPaint(callback) {
  if (typeof requestIdleCallback === "function") {
    const id = requestIdleCallback(callback, { timeout: 1000 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(callback, 1);
  return () => clearTimeout(id);
}

// The saves store follows the user: this browser's while signed out, the
// account's while signed in. Signing in with local saves merges them into the
// account and clears them here only once the merge has committed; a failed
// merge leaves them for the next sign-in.
function useAccount() {
  const [fb, setFb] = React.useState(null);
  const [user, setUser] = React.useState(undefined);
  const [merged, setMerged] = React.useState(0);
  const [failed, setFailed] = React.useState(false);
  const [prompt, setPrompt] = React.useState(null);
  const [subscribed, setSubscribed] = React.useState(undefined);
  // Set when this click's sign-in is a new account. The prompt opens once that
  // reader's email is known. A session restored on load never sets it.
  const [pendingNew, setPendingNew] = React.useState(false);
  // The last reconcile with the extension: { uid, action, ok?, code? } (AIB-76n).
  const [extensionSync, setExtensionSync] = React.useState(null);
  React.useEffect(() => afterPaint(() => loadFirebase().then(setFb, (e) => {
    console.warn("Could not load sign-in:", e);
    setUser(null);
  })), []);
  React.useEffect(() => (fb ? fb.onUser(setUser) : undefined), [fb]);
  const uid = user?.uid;
  // The gist reactions store follows the user too: counts need no sign-in, so it exists
  // once Firebase has loaded and the session is known (a restoring one holds presses).
  const reactionStore = React.useMemo(() => (fb && user !== undefined ? fb.reactions(fb.db, uid) : null), [fb, uid, user === undefined]); // eslint-disable-line react-hooks/exhaustive-deps
  const saves = React.useMemo(
    () => (uid && fb ? fb.accountSaves(fb.db, uid, { onError: (e) => console.warn("Saves:", e.code || e) }) : localSaves()),
    [uid, fb],
  );
  // One merge per sign-in, shared by every run of the effect: StrictMode runs it
  // twice, and a second merge would find nothing left to add and report 0.
  const merging = React.useRef(null);
  React.useEffect(() => {
    if (!uid || !fb) { merging.current = null; return undefined; }
    if (merging.current?.uid !== uid) {
      const local = readSaves();
      const done = !local.length ? Promise.resolve(0) : fb.mergeInto(fb.db, uid, local).then(
        (count) => { clearSaves(); return count; },
        (e) => { console.warn("Merging this browser's saves failed; they stay here for the next sign-in:", e.code || e); return 0; },
      );
      merging.current = { uid, done };
    }
    let live = true;
    merging.current.done.then((count) => { if (live && count) setMerged(count); });
    return () => { live = false; };
  }, [uid, fb]);
  // The extension follows the session: once it has restored, then on every
  // sign-in and sign-out. Only with Firebase loaded: a failed load sets user to
  // null meaning "unknown", which must never sign the extension out.
  const restoring = user === undefined;
  const syncExtension = React.useCallback((forUid) => reconcileExtension(forUid ? { uid: forUid } : null).then((result) => {
    setExtensionSync({ uid: forUid ?? null, ...result });
    return result;
  }), []);
  React.useEffect(() => {
    if (!fb || restoring) return;
    syncExtension(uid);
  }, [fb, uid, restoring, syncExtension]);
  // One read of subscribers/{uid} per signed-in session. Success sets it true
  // without waiting for another read.
  React.useEffect(() => {
    if (!uid || !fb) { setSubscribed(undefined); return undefined; }
    let live = true;
    const apply = (yes) => { if (live) setSubscribed((current) => (current === true ? true : yes)); };
    fb.isSubscribed(fb.db, uid).then(apply, () => apply(false));
    return () => { live = false; };
  }, [uid, fb]);
  React.useEffect(() => {
    if (!pendingNew || !shouldOpenPrompt({ status: "ok", isNew: true }, user?.email)) return;
    setPendingNew(false);
    setPrompt(initialPrompt);
  }, [pendingNew, user]);
  React.useEffect(() => {
    if (prompt?.status !== "thanks") return undefined;
    const id = setInterval(() => setPrompt((state) => promptReducer(state, { type: "tick" })), 1000);
    return () => clearInterval(id);
  }, [prompt?.status]);
  // Stable, so the effects that call them on navigation run on navigation only.
  const dismiss = React.useCallback(() => setFailed(false), []);
  const clearMerged = React.useCallback(() => setMerged(0), []);
  const closePrompt = React.useCallback(() => setPrompt((state) => (state ? promptReducer(state, { type: "close" }) : state)), []);
  const subscribe = React.useCallback(() => {
    if (!fb || !user?.uid) return;
    setPrompt((state) => promptReducer(state, { type: "subscribe" }));
    fb.subscribe(fb.db, user).then((result) => {
      if (result === "ok") setSubscribed(true);
      setPrompt((state) => promptReducer(state, { type: result === "ok" ? "saved" : "failed" }));
      // The failure line is already showing. The report is fire-and-forget,
      // and the Functions client loads only now.
      const report = failureReport(result, window.location.pathname);
      if (report) import("./reportFailure.js").then(({ reportFailure }) => reportFailure(report.code, report.page)).catch(() => {});
    });
  }, [fb, user]);
  // A subscribe from somewhere other than the prompt (the extension's onboarding):
  // resolves to "ok" or { failed }, and reports a failure as the prompt does.
  const subscribeWith = React.useCallback((source, page) => {
    if (!fb || !user?.uid) return Promise.resolve({ failed: "unauthenticated" });
    return fb.subscribe(fb.db, user, { source }).then((result) => {
      if (result === "ok") setSubscribed(true);
      const report = failureReport(result, page);
      if (report) import("./reportFailure.js").then(({ reportFailure }) => reportFailure(report.code, report.page)).catch(() => {});
      return result;
    });
  }, [fb, user]);
  const account = React.useMemo(() => ({
    user,
    extensionSync,
    syncExtension,
    subscribeWith,
    merged,
    signInFailed: failed,
    subscribed,
    prompt,
    reactionStore,
    // Resolves to the sign-in's { status, isNew }. options: { selectAccount }.
    signIn(options) {
      setFailed(false);
      // Loaded already, the popup opens within the click; a load that failed
      // earlier is retried, and the popup may then be blocked, which shows the error.
      const result = fb ? fb.signIn(options) : loadFirebase().then((loaded) => { setFb(loaded); return loaded.signIn(options); }, () => ({ status: "failed", isNew: false }));
      return result.then((r) => {
        setFailed(r.status === "failed");
        if (r.status === "ok" && r.isNew) setPendingNew(true);
        return r;
      });
    },
    signOut() { setMerged(0); setPendingNew(false); setPrompt(null); return fb ? fb.signOut() : Promise.resolve(); },
    dismiss,
    clearMerged,
    subscribe,
    closePrompt,
  }), [fb, user, extensionSync, syncExtension, subscribeWith, merged, failed, subscribed, prompt, reactionStore, dismiss, clearMerged, subscribe, closePrompt]);
  return [saves, account];
}

// The reactions on one gist, for the page and the panel (hooks.js useReactions), with the
// store and the sign-in the account gives. Null until a slug is given.
function useGistReactions(slug) {
  const { reactionStore, user, signIn } = React.useContext(AccountContext);
  return useReactions(slug, { store: reactionStore, user, signIn });
}

// AppHeader's account props for this page: Sign in, the avatar, or neither while restoring.
function useHeaderAccount(navigate) {
  const account = React.useContext(AccountContext);
  return headerAccount(account.user, { signIn: account.signIn, signOut: account.signOut, openSaved: () => navigate(savedPath()) });
}

// true, false, or null while the session restores.
const signedInOf = (user) => (user === undefined ? null : Boolean(user));

// The sticky save banner (C2), straight after the AppHeader on every page: signed out with a save.
function StickyBanner({ saveCount }) {
  const account = React.useContext(AccountContext);
  return showBanner({ signedIn: signedInOf(account.user), saveCount }) ? <SaveBanner sticky onSignIn={account.signIn} /> : null;
}

// "Could not sign in. Try again." under the header, after a sign-in that failed for a reason other than the reader closing the popup.
function SignInFailed() {
  const { signInFailed } = React.useContext(AccountContext);
  return signInFailed ? <StatusMessage role="alert">Could not sign in. Try again.</StatusMessage> : null;
}

// The approved presentation wraps the existing edition, URL filter and
// preference logic, with saves and Google sign-in (AIB-75v).
export function App({ initialGist = null }) {
  // Text fields match :focus-visible even after pointer focus in browsers.
  // Track input modality so rings are reserved for keyboard navigation.
  React.useEffect(() => {
    const root = document.documentElement;
    const pointer = () => { root.dataset.inputModality = "pointer"; };
    const keyboard = event => {
      // Typing into a mouse-focused field must not turn its ring back on.
      const editing = event.target instanceof Element && event.target.matches("input, textarea, select, [contenteditable]");
      const navigation = event.key === "Tab" || (!editing && ["Enter", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "/"].includes(event.key));
      if (navigation && !event.metaKey && !event.ctrlKey && !event.altKey) root.dataset.inputModality = "keyboard";
    };
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("mousedown", pointer, true);
    document.addEventListener("keydown", keyboard, true);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("mousedown", pointer, true);
      document.removeEventListener("keydown", keyboard, true);
      delete root.dataset.inputModality;
    };
  }, []);
  const [location, navigate] = useLocation();
  const route = parseRoute(location.pathname);
  const [theme, toggleTheme] = useTheme();
  React.useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  // One saves store for the session, whichever page is open, swapped on sign-in and sign-out.
  const [saves, account] = useAccount();
  const { dismiss, clearMerged } = account;
  React.useEffect(() => { dismiss(); }, [location.pathname, dismiss]);
  // The merge line shows on /saved until the reader leaves it, then not again.
  const onSaved = route.kind === "saved";
  const wasOnSaved = React.useRef(onSaved);
  React.useEffect(() => {
    if (wasOnSaved.current && !onSaved) clearMerged();
    wasOnSaved.current = onSaved;
  }, [onSaved, clearMerged]);
  return (
    <AccountContext.Provider value={account}>
      {page()}
      {/* The onboarding page asks about the newsletter itself, with its checkbox. */}
      {account.prompt && account.prompt.status !== "closed" && route.kind !== "extension_onboarding" && (
        <NewsletterPrompt state={account.prompt} email={account.user?.email} onSubscribe={account.subscribe} onClose={account.closePrompt} />
      )}
    </AccountContext.Provider>
  );

  function page() {
  // Weekly archive and issue pages share the Ledger shell with the daily
  // edition (AIB-105j). Intro / Official Announcements / Viral on X are omitted
  // from the issue JSON for now.
  if (route.kind === "weekly_index") {
    return <WeeklyArchive saves={saves} theme={theme} onToggleTheme={toggleTheme} navigate={navigate} />;
  }
  if (route.kind === "extension_onboarding") {
    return <OnboardingApp navigate={navigate} theme={theme} onToggleTheme={toggleTheme} />;
  }
  if (route.kind === "privacy") {
    return <PrivacyApp saves={saves} location={location} navigate={navigate} theme={theme} onToggleTheme={toggleTheme} />;
  }
  if (route.kind === "saved") {
    return <SavedApp saves={saves} location={location} navigate={navigate} theme={theme} onToggleTheme={toggleTheme} />;
  }
  if (route.kind === "gist") {
    return <GistApp saves={saves} route={route} location={location} navigate={navigate} theme={theme} onToggleTheme={toggleTheme} initial={initialGist} />;
  }
  if (route.kind === "weekly_issue") {
    return (
      <WeeklyIssueApp
        saves={saves}
        route={route}
        location={location}
        navigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <EditionApp
      saves={saves}
      route={route}
      location={location}
      navigate={navigate}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  );
  }
}

// The Ledger shell a daily edition and a weekly issue share: masthead, category
// sidebar, and the toolbar with search, view, order and filters, all kept in
// the URL and preferences. `all` is the open feed's items, hidden ones
// included, or null while it loads; `children` renders the feed from what the
// filters leave. Every page's Sidebar carries Saved and the stored count.
//
// `page` is "feed" for an edition or weekly issue. "saved" (/saved) and
// "privacy" (/privacy) have no toolbar, filters or tags; a category opens the
// latest edition filtered to it; and the page draws its own visible h1, so
// `heading` is left out. On "saved", Saved is the current entry.
// The install box (AIB-76n site-extension, H3): in the rail, only while the
// flag is on, in a desktop Chromium browser, not dismissed in the last 30
// days, and once the status check has answered "not installed" - nothing
// renders before it answers, so a reader with the extension never sees it
// flash. After "Add to Chrome" the status is checked every 3 s for up to
// 2 minutes, and again whenever the tab becomes visible; once installed it goes.
const PROMO_POLL_MS = 3000;
const PROMO_POLL_FOR_MS = 2 * 60 * 1000;
const PROMO_LABELS = { name: extensionCopy("site.name"), body: extensionCopy("site.h3.body"), cta: extensionCopy("site.cta"), notNow: extensionCopy("site.notnow") };

function useExtensionPromo(live = EXTENSION_LIVE) {
  // Read once, after mount: the prerender has no navigator or storage.
  const [eligible, setEligible] = React.useState(false);
  const [installed, setInstalled] = React.useState(undefined);
  const [dismissed, setDismissed] = React.useState(false);
  const alive = React.useRef(true);
  const poll = React.useRef(null);
  const stopPolling = React.useCallback(() => {
    clearInterval(poll.current);
    poll.current = null;
  }, []);
  const check = React.useCallback(() => extensionStatus().then((status) => {
    if (!alive.current) return;
    setInstalled(status !== null);
    if (status !== null) stopPolling();
  }), [stopPolling]);

  React.useEffect(() => {
    if (!live || !isDesktopChromium() || promoDismissed()) return undefined;
    alive.current = true;
    setEligible(true);
    check();
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive.current = false;
      document.removeEventListener("visibilitychange", onVisible);
      stopPolling();
    };
  }, [live, check, stopPolling]);

  if (!eligible || installed !== false || dismissed) return undefined;
  // The CTA is a plain link to the store in a new tab; its click bubbles here.
  const onClick = (event) => {
    if (!event.target.closest || !event.target.closest("a")) return;
    track("extension-promo-click");
    stopPolling();
    const started = Date.now();
    poll.current = setInterval(() => {
      if (Date.now() - started >= PROMO_POLL_FOR_MS) stopPolling();
      else check();
    }, PROMO_POLL_MS);
  };
  const onDismiss = (event) => {
    // The focused button is about to go: focus the rail's next link, not <body>.
    const box = event?.currentTarget?.closest?.(".extension-promo");
    const next = box?.closest(".sidebar-footer")?.querySelector(".sidebar-links a, .sidebar-links button") || document.getElementById("main");
    if (box && box.contains(document.activeElement)) next?.focus();
    dismissPromo();
    setDismissed(true);
    stopPolling();
    track("extension-promo-dismiss");
  };
  return (
    <div className="extension-promo" onClick={onClick}>
      <ExtensionPromo href={STORE_URL} onDismiss={onDismiss} labels={PROMO_LABELS} />
    </div>
  );
}

// This browser's read items (AIB-173i read-history), one store for the session.
let readStore = null;
const reads = () => (readStore ||= localReadHistory());

// `home` marks the daily edition's gist-first home (spec AIB-173i app-desktop-home):
// framed, and one column of Cards with no List | Grid switch. The stored
// `aibytes-view` is left as it is, for /saved. `fromOf(item)` names the file an
// item lives in, for the save row under a gist the home opened itself.
function FeedShell({ saves: store, page = "feed", home = false, fromOf, theme, onToggleTheme, location, navigate, skipLabel, heading, date, all, children }) {
  const { saves } = useSaves(store);
  const { subscribed } = React.useContext(AccountContext);
  const headerProps = useHeaderAccount(navigate);
  const promo = useExtensionPromo();
  const feedPage = page === "feed";
  const savedPage = page === "saved";
  // The feed and /saved filter their items with the Toolbar; /privacy has none.
  // The Sidebar's categories belong to the feed: elsewhere they open today's
  // edition filtered to one, show no counts, and none is current.
  const filtering = feedPage || savedPage;
  // Defaults: list + grouped (AIB-105j). A stored preference still wins.
  const [view, setView] = useChoice(VIEW, "list");
  const [mode, setMode] = useChoice(ORDER, "grouped");
  const [tags, setTags] = React.useState({ status: "loading", groups: [] });
  const tagGroups = tags.groups;
  const [panel, setPanel] = React.useState(null);
  const [menuRequested, setMenuOpen] = React.useState(false);
  const mobile = useMedia("(max-width: 760px)");
  const menuOpen = mobile && menuRequested;
  React.useEffect(() => { if (!mobile) setMenuOpen(false); }, [mobile]);
  const closePanel = React.useCallback(() => setPanel(null), []);
  const [panelWidth, setPanelWidth] = React.useState(() => readWidth(PANEL_WIDTH) ?? undefined);
  const keepWidth = React.useCallback((px) => { setPanelWidth(px); writeWidth(PANEL_WIDTH, px); }, []);
  const sticky = React.useRef(null);
  const shell = React.useRef(null);
  // At one column grid and list look alike, so Cards show and the toggle hides;
  // the stored view is kept for when there is room again (spec AIB-83x).
  const [mainEl, setMainEl] = React.useState(null);
  const columns = useGridColumns(mainEl);
  const shown = home ? "grid" : shownView(view, columns);
  useDismiss(sticky, panel !== null, closePanel);

  useReturnFocus(panel !== null);
  useReturnFocus(menuOpen);
  // The open drawer is modal: the page behind it neither scrolls nor takes
  // focus or clicks. React 18 has no `inert` prop, so it is set directly.
  React.useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const behind = [document.getElementById("main"), shell.current && shell.current.querySelector(".app-skip")].filter(Boolean);
    behind.forEach((el) => { el.inert = true; });
    return () => {
      document.body.style.overflow = previous;
      behind.forEach((el) => { el.inert = false; });
    };
  }, [menuOpen]);

  React.useEffect(() => {
    // Only the Tags panel and tag URLs need it; if it fails, tags just do not filter.
    if (!filtering) return;
    loadTags()
      .then((data) => setTags({ status: "ready", groups: data.groups }))
      .catch(() => setTags({ status: "failed", groups: [] }));
  }, [filtering]);
  const parsed = parseFilters(location.search, tagGroups);
  // /saved has no category filter, whatever its URL says.
  const filters = feedPage ? parsed : { ...parsed, category: NO_FILTERS.category };

  const visible = all && all.filter(inFeed);
  const categories = CATEGORIES.map((c) => ({ ...c, count: visible && feedPage ? visible.filter((i) => i.category === c.key).length : undefined }));
  const onPanel = (name) => setPanel((open) => (open === name ? null : name));
  // No filter controls until tags.json has settled: rewriting the URL before
  // then would silently drop any t= tags it already carries.
  const filterable = Boolean(visible) && tags.status !== "loading";
  // Order the whole feed, hidden items included, then filter: rank (and the
  // fallback's standing) is over the whole feed, so a filter never reshuffles
  // what it leaves. Both modes use it - Grouped only splits the ranked list by
  // category - so the two never disagree about what is best.
  // /saved passes its items already in order: newest file first, each file ranked on its own.
  const listFor = (f) => all && (savedPage ? all : rankedItems(all)).filter((item) => (savedPage ? !item.hidden : inFeed(item)) && matches(item, f));
  const items = listFor(filters);
  // The gist panel (spec AIB-145y-app-gist-panel; on the daily edition, the
  // gist-first home of AIB-173i): useGistHome.js decides which gist shows.
  const { isRead } = useReadHistory(reads());
  const onRead = React.useCallback((item) => {
    reads().markRead(item);
    track("gist-read", { surface: "desktop" });
  }, []);
  const gist = useGistHome({ home, filtering, mobile, items: screenOrder(items, mode), isRead, location, navigate, fromOf, onRead });
  const panelSlug = gist.visible ? gist.shown.slug : null;
  const gistReactions = useGistReactions(panelSlug);
  const gistState = { slug: panelSlug, opened: gist.mark, open: gist.open };
  // A panel nobody clicked open (a reload, a shared link) has no card to give focus
  // back to, so closing it leaves focus on the main region, not lost on the page.
  const lastSlug = React.useRef(null);
  React.useEffect(() => {
    if (focusMainAfterClose(lastSlug.current, panelSlug, document.activeElement, document.body)) {
      const main = document.getElementById("main");
      if (main) main.focus({ preventScroll: true });
    }
    lastSlug.current = panelSlug;
  }, [panelSlug]);
  // A category or search keeps the open gist while its card is in the new list
  // (on the home, home.js says when); otherwise the new list's default opens.
  const setFilters = (next) => {
    const search = filtersToSearch(next, tagGroups);
    const kept = home ? gist.afterFilter(listFor(next)) : gistParam(location.search);
    navigate(location.pathname + keepReader(location.search, kept ? keepGist("?gist=" + kept, search) : search), { replace: true });
  };
  const setCategory = (key) => setFilters({ ...filters, category: key });
  const setQuery = (query) => setFilters({ ...filters, query });

  return (
    <div className={"app-shell redesign" + (shown === "grid" ? " redesign-grid" : "") + (home ? " is-framed" : "") + (menuOpen ? " mobile-menu-open" : "")} ref={shell} data-theme={theme}>
      <a className="app-skip" href="#main">{skipLabel}</a>
      <AppHeader theme={theme} onToggleTheme={onToggleTheme} menuOpen={menuOpen} onMenu={() => setMenuOpen(o => !o)} githubUrl={GITHUB_URL} {...headerProps} />
      <StickyBanner saveCount={saves.length} />
      <Sidebar categories={categories} count={feedPage ? visible?.length : undefined} active={feedPage ? filters.category : null} open={menuOpen} onClose={() => setMenuOpen(false)}
        links={SIDEBAR_LINKS} subscribeUrl={showSubscribeOptions(subscribed) ? SUBSCRIBE_HREF : undefined}
        onCategory={key => {
          if (!feedPage) navigate("/" + filtersToSearch({ ...NO_FILTERS, category: key }, []));
          else if (filterable) setCategory(key);
          setMenuOpen(false);
        }}
        onSaved={() => { if (!savedPage) navigate(savedPath()); setMenuOpen(false); }} savedCount={saves.length} savedActive={savedPage} promo={promo} />
      <main id="main" className="redesign-main" tabIndex={-1}>
        {/* No visible heading: the toolbar is the first row of the content, and its
            date control already shows the edition or issue. Screen readers still get an h1. */}
        {heading && <h1 className="app-sr">{heading}</h1>}
        <div className="workspace"><section className="feed">
          {filtering && <>
          <div ref={sticky} className="toolbar-slot">
            <Toolbar count={items ? `${items.length} items` : null} query={filters.query} onQuery={setQuery} view={view} onView={columns > 1 && !home ? setView : undefined} mode={mode} onMode={setMode}
              disabled={!filterable} filterCount={filters.tags.length + filters.sources.length} open={panel !== null} onFilters={() => onPanel("filters")}
              date={date} />
            {panel && <FilterPanel groups={tagGroups} filters={filters} onChange={setFilters} sources={SOURCES} /> }
          </div>
          <ActiveFilters filters={filters} onChange={setFilters} />
          </>}
          <div className="app-main" ref={setMainEl}>
            <SignInFailed />
            {/* × leaves the column as it is, with the way back to the gist above it. */}
            {gist.reopenItem && !mobile && (
              <p className="home-reopen">
                <button type="button" className="ldg-btn ldg-btn--secondary" onClick={gist.reopen}>{HOME_TEXT.reopen}</button>
                <span className="home-reopen__title">{gist.reopenItem.title}</span>
              </p>)}
            <GistContext.Provider value={gistState}>
              {children({ items, filters, view: shown, mode, clearQuery: () => setQuery(""), clearFilters: () => setFilters(NO_FILTERS) })}
            </GistContext.Provider>
          </div>
        </section></div>
      </main>
      {panelSlug && (
        <FeedGistPanel slug={panelSlug} opened={gist.mark} store={store} reactions={gistReactions} onClose={gist.close} onMissing={gist.missing}
          width={home ? gist.width(panelWidth) : panelWidth} onWidthChange={keepWidth} autoFocus={gist.autoFocus}
          nav={gist.pos && gist.pos.total ? <GistNav n={gist.pos.n} total={gist.pos.total} onPrev={() => gist.move(-1)} onNext={() => gist.move(1)} /> : undefined}
          copyHref={home && !mobile ? gistUrl(panelSlug) : undefined}
          onNext={gist.pos && gist.pos.n < gist.pos.total ? () => gist.move(1) : undefined} />)}
    </div>
  );
}

// What a feed page tells its cards about the gist panel: the open slug, and how to open one.
const GistContext = React.createContext(null);

// A feed's items as sections. The date (edition bar or hidden h1) is the h1 and
// card titles are h3, so each mode supplies the h2s: one hidden count in Ranked,
// a visible heading per category in Grouped. A category the filters empty has
// no section. Every item carries the save star under its source icon; `from`
// names the file it lives in ({ edition_date } or { issue_slug }), taken from
// the page, never from the item.
function ItemSections({ items, view, mode, saves, from }) {
  const render = (list) => <ItemList items={list} view={view} saves={saves} from={from} />;
  return mode === "grouped"
    ? groupedItems(items).map(({ category, items: group }) => (
      <section className="app-sec" key={category.key} aria-labelledby={category.key}>
        <SectionHeading name={category.label} count={group.length} id={category.key} />
        {render(group)}
      </section>))
    : (
      <section className="app-sec" aria-labelledby="items-heading">
        <h2 className="app-sr" id="items-heading">{items.length} items</h2>
        {render(items)}
      </section>);
}

// Cards or rows, each with its save star. `from` names the file the items live
// in, or is a function of the item when they come from several (/saved).
function ItemList({ items, view, saves: store, from }) {
  const { has, toggle } = useSaves(store);
  // Read items fade, with the tick that marks them unread (AIB-173i read-history).
  const { isRead, markUnread } = useReadHistory(reads());
  const gist = React.useContext(GistContext);
  const phoneList = React.useContext(ReaderListContext);
  const fromOf = typeof from === "function" ? from : () => from;
  // A card with a gist opens the panel; one without behaves as before.
  const props = (item) => ({
    saved: has(item.id), onToggleSave: () => toggle(item, fromOf(item)), starPos: "visual",
    front: item.front_page === true,
    ...(isRead(item) ? { read: true, onMarkUnread: () => markUnread(item) } : {}),
    ...(item.gist && gist ? { gistHref: gistPath(item.gist), onOpenGist: () => gist.open(item, fromOf(item)), open: isOpenCard(gist.opened, gist.slug, item) } : {}),
    // The phone's All items tab: read rows fade and tick, a row opens the reader (AIB-173i).
    ...(phoneList ? phoneList.rowProps(item) : {}),
  });
  return view === "list"
    ? <RowList>{items.map((item) => <ListRow key={item.id} item={item} {...props(item)} />)}</RowList>
    : <CardGrid>{items.map((item) => <Card key={item.id} item={item} {...props(item)} />)}</CardGrid>;
}

// A JSON document's load state: loading, ready with data, or error. `ref` null
// means nothing to load yet; `key` is what makes a new ref a new load.
function useLoaded(load, ref, key) {
  const [state, setState] = React.useState({ status: "loading" });
  React.useEffect(() => {
    if (!ref) return undefined;
    let live = true;
    setState({ status: "loading" });
    load(ref)
      .then((data) => live && setState({ status: "ready", key, data }))
      .catch((error) => live && setState({ status: "error", key, error }));
    return () => {
      live = false;
    };
  }, [key]);
  // A result for an older ref is still loading as far as this one is concerned.
  return state.status !== "loading" && state.key !== key ? { status: "loading" } : state;
}

// The ref for a document that has no ref: the index, which loads once.
const ONCE = {};

function EditionApp({ saves, route, location, navigate, theme, onToggleTheme }) {
  const index = useLoaded(loadIndex, ONCE, "index");
  const editions = index.status === "ready" ? index.data.editions : [];
  const ref = pickEdition(route, editions);
  const edition = useLoaded(loadEdition, ref, ref && ref.date);

  React.useEffect(() => {
    // The built page's title (pageMeta.js), so a crawler that runs the script sees the same one.
    document.title = route.kind === "latest" ? HOME_HEAD.title : ref ? editionTitle(ref.date) : "aiBytes_";
  }, [route.kind, ref && ref.date]);

  const older = ref && olderEdition(editions, ref.date);
  // Paging back or forward keeps the filters, as the edition bar does.
  const goTo = (date) => navigate(editionPath(date) + withoutGist({ pathname: "", search: location.search }));

  // The phone reader (AIB-173i module 5): Reader.jsx and reader.js.
  const phone = usePhoneReader({ saves, route, location, navigate, index, editionRef: ref, edition });
  if (phone.reader) return phone.reader;

  return phone.wrap(
    <FeedShell saves={saves} home fromOf={ref ? () => ({ edition_date: ref.date }) : undefined} theme={theme} onToggleTheme={onToggleTheme} location={location} navigate={navigate}
      skipLabel="Skip to the edition"
      heading={ref ? `aiBytes_ edition, ${new Date(ref.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}` : "aiBytes_"}
      date={ref ? <Bar refAt={ref} editions={editions} search={withoutGist({ pathname: "", search: location.search })} navigate={navigate} /> : null}
      all={edition.status === "ready" ? edition.data.items : null}>
      {(feed) => <EditionFeed saves={saves} route={route} index={index} editionRef={ref} edition={edition} older={older} goTo={goTo} {...feed} />}
    </FeedShell>,
  );
}

// The edition before an empty filtered view, loaded only once a filter comes up
// empty, so the empty state can say how many the day before had. `ref` null
// means not needed; a failed load just leaves the count off.
function usePrevious(ref) {
  const [prev, setPrev] = React.useState(null);
  const date = ref && ref.date;
  React.useEffect(() => {
    if (!ref || (prev && prev.date === date)) return undefined;
    let live = true;
    loadEdition(ref)
      .then((data) => live && setPrev({ date, items: data.items }))
      .catch(() => live && setPrev({ date, items: null }));
    return () => {
      live = false;
    };
  }, [date]);
  return prev && prev.date === date ? prev : null;
}

// The edition bar for `refAt`, in Ledger's default toolbar form: no arrows,
// since the calendar is the way between editions.
function Bar({ refAt, editions, search, navigate }) {
  const [open, setOpen] = React.useState(false);
  const close = React.useCallback(() => setOpen(false), []);
  const wrap = React.useRef(null);
  useDismiss(wrap, open, close);
  useReturnFocus(open);

  const go = (date) => {
    setOpen(false);
    // Filters apply within whichever edition is open, so they travel with it.
    if (date !== refAt.date) navigate(editionPath(date) + search);
  };

  return (
    <div ref={wrap}>
      <EditionBar dateLabel={midDate(refAt.date)}
        onDateClick={() => setOpen((o) => !o)} calendarOpen={open}
        editions={editions.map((ref) => ({ date: ref.date, label: midDate(ref.date), count: ref.total }))}
        currentDate={refAt.date} onSelectEdition={go} />
    </div>
  );
}

function EditionFeed({ saves, route, index, editionRef: ref, edition, older, goTo, items, filters, view, mode, clearQuery, clearFilters }) {
  const prev = usePrevious(items && !items.length ? older : null);
  const message = (text, role) => <StatusMessage role={role}>{text}</StatusMessage>;
  const toLatest = <a href="/">Go to the latest edition</a>;

  if (route.kind === "notfound") return message(<>Nothing lives at this address. {toLatest}.</>);
  if (index.status === "loading") return message("Loading...");
  if (index.status === "error") return message(`Could not load the editions: ${index.error.message}`, "alert");
  if (!ref) {
    if (route.kind === "latest") return message("No editions published yet.");
    return message(<>There is no edition for {longDate(route.date)}. {toLatest}.</>);
  }
  if (edition.status === "error") return message(`Could not load the edition: ${edition.error.message}`, "alert");
  if (!items) return message("Loading the edition...");

  // `items` already skips hidden items: they stay in the file so a hide is
  // reversible, and readers never see them. Empty means a filter emptied it,
  // since editions are never published empty. Paging back is offered only once
  // the older edition is known to have some; otherwise clearing is the way out.
  if (!items.length && filters.query.trim()) return <EmptyState query={filters.query} onClearQuery={clearQuery} />;
  if (!items.length) {
    const what = describeFilters(filters);
    if (older && !prev) return <EmptyState category={what} />;
    const prevCount = prev && prev.items ? countMatches(prev.items, filters) : 0;
    return prevCount
      ? <EmptyState category={what} prevLabel={shortDate(older.date)} prevCount={prevCount} onPrev={() => goTo(older.date)} />
      : <EmptyState category={what} onClear={clearFilters} />;
  }
  return (
    <>
      <ItemSections items={items} view={view} mode={mode} saves={saves} from={{ edition_date: ref.date }} />
      <EndCard dateLabel={shortDate(ref.date)} prevLabel={older ? shortDate(older.date) : undefined} onPrev={() => older && goTo(older.date)} />
    </>
  );
}

// /saved - every saved item, as a category view (spec AIB-75v app-saved-view,
// amended by T16): the Toolbar without a date, the Sidebar's categories and both
// modes over the saves, ordered newest file first and ranked inside each. It
// loads the two indexes, then only the files the saves name; saved.js decides
// the order and what is left out.
function SavedApp({ saves: store, location, navigate, theme, onToggleTheme }) {
  const index = useLoaded(loadIndex, ONCE, "index");
  const weekly = useLoaded(loadWeeklyIndex, ONCE, "weekly");
  const { saves } = useSaves(store);
  const account = React.useContext(AccountContext);
  const merged = mergedLine(account.merged);
  React.useEffect(() => { document.title = "aiBytes_ · Saved"; }, []);

  const settled = index.status !== "loading" && weekly.status !== "loading";
  const failed = [index, weekly].find((state) => state.status === "error");
  const editions = index.status === "ready" ? index.data.editions : [];
  const issues = weekly.status === "ready" ? weekly.data.issues : [];
  const files = useSavedFiles(settled && !failed ? filesToLoad(saves, editions, issues) : []);
  const { groups, leftOut } = savedGroups(saves, { editions, issues, files });
  const feed = savedFeed(groups);
  // Nothing to filter until every file has landed, so the count never counts up.
  const all = settled && !failed && !feed.loading ? feed.items : null;

  return (
    <FeedShell saves={store} page="saved" theme={theme} onToggleTheme={onToggleTheme} location={location} navigate={navigate}
      skipLabel="Skip to your saved items" heading="Saved" date={null} all={all}>
      {({ items, filters, view, mode, clearQuery, clearFilters }) => {
        const message = (text, role) => <StatusMessage role={role}>{text}</StatusMessage>;
        if (failed) return message(`Could not load your saves: ${failed.error.message}`, "alert");
        if (!settled) return message("Loading your saves...");
        if (!saves.length) {
          return message(<span className="ldg-prose">
            <b>No saved items yet.</b> Select the ☆ on any card or row to save it. Saved items from every edition
            collect here, newest edition first.
            {account.user !== undefined && (account.user ? " Your saves sync to your Google account." : " Saves stay in this browser until you sign in with Google.")}
            {" "}<a href="/">← Back to the latest edition</a>
          </span>, "status");
        }
        if (!items) return message("Loading your saves...");
        const note = leftOutNote(leftOut);
        let body = null;
        if (items.length) body = <ItemSections items={items} view={view} mode={mode} saves={store} from={(item) => feed.from.get(item.id)} />;
        else if (feed.items.length && filters.query.trim()) body = <EmptyState query={filters.query} onClearQuery={clearQuery} />;
        else if (feed.items.length) {
          body = message(<span className="ldg-prose">No saved {describeFilters(filters)}. <a href="#clear" onClick={(e) => { e.preventDefault(); clearFilters(); }}>Clear filters.</a></span>);
        }
        return (
          <>
            {merged && <p role="status">{merged}</p>}
            {feed.failed.map((group) => <React.Fragment key={group.key}>
              {message(group.kind === "edition" ? `Could not load the ${group.label} edition.` : `Could not load ${group.label}.`, "alert")}
            </React.Fragment>)}
            {body}
            {note && <p>{note}</p>}
          </>
        );
      }}
    </FeedShell>
  );
}

// /privacy: what saving and signing in keep, and where (AIB-75v T11). Its facts
// were checked against the built site: no cookies of the site's own, fonts served
// by the site itself (AIB-171i), item images from the sites they belong to. Analytics is Umami
// Cloud (AIB-145y T3); its fields were checked against Umami's "Metric
// definitions" and privacy pages on 12 Nov 2026. Change them only with the
// site; Google's sign-in consent screen links here.
const PRIVACY_EMAIL = "contact@aibytes.io";

// /extension-onboarding (AIB-76n site-extension): the header, no sidebar, the
// steps. The extension's status is read once the site's session is known.
function OnboardingApp({ navigate, theme, onToggleTheme }) {
  React.useEffect(() => { document.title = ONBOARDING_HEAD.title; }, []);
  const account = React.useContext(AccountContext);
  const { prompt, closePrompt } = account;
  const headerProps = useHeaderAccount(navigate);
  const [state, dispatch] = useOnboarding(account.user);
  const on = useOnboardingEffects(state, dispatch, account);
  // A new account's newsletter prompt never opens here: the checkbox has asked.
  React.useEffect(() => { if (prompt && prompt.status !== "closed") closePrompt(); }, [prompt, closePrompt]);
  return <ExtensionOnboarding state={state} dispatch={dispatch} on={on} theme={theme} onToggleTheme={onToggleTheme} githubUrl={GITHUB_URL} headerProps={headerProps} />;
}

function PrivacyApp({ saves, location, navigate, theme, onToggleTheme }) {
  React.useEffect(() => { document.title = PRIVACY_HEAD.title; }, []);
  const contact = <a href={mailto(PRIVACY_EMAIL, "Privacy: aiBytes_")}>{PRIVACY_EMAIL}</a>;
  return (
    <FeedShell saves={saves} page="privacy" theme={theme} onToggleTheme={onToggleTheme} location={location} navigate={navigate}
      skipLabel="Skip to the privacy page" date={null} all={null}>
      {() => <article className="app-privacy">
        <h1 className="ldg-section-h">Privacy</h1>
        <p>Last changed 9 December 2026.</p>

        <h2 className="ldg-section-h">Reading</h2>
        <p>aiBytes_ sets no cookies. The site and its fonts are hosted on GitHub Pages, and item images come from
          the sites they belong to, such as GitHub, TechCrunch and Product Hunt. Like any web request, those
          services see your IP address and browser.</p>

        <h2 className="ldg-section-h">Analytics</h2>
        <p>To see which pages are read and where readers come from, aiBytes_ uses <a href="https://umami.is">Umami</a>,
          an analytics service that sets no cookies and stores nothing in your browser. For each page view it records
          the page address and title, the site that linked to it, your browser, operating system, device type, screen
          size and language, and your approximate location (country, region and city). It uses your IP address and
          browser to make an anonymous visitor code, which changes every month, and does not store your IP address
          with the record. It is not told who you are, even when you are signed in, and it is not used for
          advertising.</p>

        <h2 className="ldg-section-h">Saving</h2>
        <p>Items you save without signing in stay in this browser&apos;s local storage. Nothing about them leaves your
          device.</p>

        <h2 className="ldg-section-h">Signing in with Google</h2>
        <p>Signing in uses Firebase Authentication, a Google service, which gives aiBytes_ your name, email address
          and profile photo. The name and photo appear in the header; the email is not used for anything else. None
          of it is sold or shared.</p>
        <p>Your saves are then stored in Google Cloud Firestore under your account, where only you can read them.
          Each save is the item&apos;s id, the edition or weekly issue it came from, and when you saved it. Firebase
          keeps you signed in using this browser&apos;s storage.</p>
        <p>When you react to a gist with an emoji, Firestore holds your Google account id, the gist, the emoji and the
          time, and no one but you can read it. The public counts beside each gist are only numbers.</p>

        <h2 className="ldg-section-h">Deleting</h2>
        <p>Unstar an item to delete its save. To delete your account and all its saves, email {contact}.</p>

        <h2 className="ldg-section-h">The Chrome extension</h2>
        <p>The aiBytes_ extension shows the same daily edition in Chrome. It reads nothing from the pages you visit
          and sends no analytics events. It loads the edition from aibytes.io, and item images from the sites they
          belong to.</p>
        <p>Items you star while signed out stay in the extension&apos;s storage on this device. When you sign in with
          Google on aibytes.io, the extension signs in to the same account: it receives your name, email address and
          profile photo to show in its header, and your saves, including the ones you made before signing in, are
          stored in your account in Cloud Firestore, as on the site. Firebase keeps the extension signed in using the
          extension&apos;s own storage.</p>
        <p>On your device the extension also keeps the last edition it showed, your light or dark theme, whether
          you closed its sign-in banner, which items you have read (each item&apos;s id and gist name, with the time,
          kept for 30 days) and which item the popup last opened on, so each press of its icon opens the next
          unread one. None of that leaves your device, and it needs no extra permission. Removing the extension from Chrome deletes
          everything it keeps there; to delete your saves or your account, see Deleting above.</p>

        <h2 className="ldg-section-h">The newsletter</h2>
        <p>{NEWSLETTER_PRIVACY}</p>

        <h2 className="ldg-section-h">Services that handle your data</h2>
        <p>aiBytes_ relies on these services, each for the part described above. None of them is given more than
          that part needs.</p>
        <ul>
          <li><strong>GitHub</strong> (GitHub Pages): hosts the site, so it sees each request.</li>
          <li><strong>Google Cloud</strong> (Firebase Authentication, Cloud Firestore, Cloud Functions): signs you
            in, stores your saves and newsletter choice, and reports a failed newsletter sign-up.</li>
          <li><strong>Umami</strong>: analytics, as described above.</li>
          <li><strong>Substack</strong>: sends the newsletter, if you subscribe.</li>
          <li><strong>Slack</strong>: receives the alert when a newsletter sign-up fails, with your email, so you
            can be added by hand.</li>
        </ul>

        <h2 className="ldg-section-h">Questions</h2>
        <p>Email {contact}.</p>
      </article>}
    </FeedShell>
  );
}

// Each edition or issue in `toLoad`, fetched once and kept: { [key]: { status, data | error } }.
function useSavedFiles(toLoad) {
  const [files, setFiles] = React.useState({});
  const asked = React.useRef(new Set());
  const keys = toLoad.map((file) => file.key).join(" ");
  React.useEffect(() => {
    for (const file of toLoad) {
      if (asked.current.has(file.key)) continue;
      asked.current.add(file.key);
      const load = file.kind === "edition" ? loadEdition : loadWeeklyIssue;
      load(file.ref)
        .then((data) => setFiles((now) => ({ ...now, [file.key]: { status: "ready", data } })))
        .catch((error) => setFiles((now) => ({ ...now, [file.key]: { status: "error", error } })));
    }
  }, [keys]);
  return files;
}

// A compact Substack subscribe bar at the top of a weekly issue, so a reader
// arriving cold from social can subscribe without finding the sidebar.
function SubscribeBar() {
  const { subscribed } = React.useContext(AccountContext);
  if (!showSubscribeOptions(subscribed)) return null;
  return (
    <aside className="weekly-subscribe" aria-label="Subscribe">
      <p className="weekly-subscribe__text"><b>Get aiBytes_ every Monday.</b> The week in AI for developers, in your inbox.</p>
      <a className="ldg-btn ldg-btn--primary weekly-subscribe__action" href={SUBSCRIBE_HREF} target="_blank">Subscribe</a>
    </aside>
  );
}

// /gists/<slug> (AIB-145y app-gist-pages). A built page arrives with its data
// in #gist-data, so the first client render is the server's markup exactly:
// signed out, nothing saved, the light theme, the local day not yet swapped in.
// Saves, theme and sign-in settle after mount. With no embedded data (the dev
// server, or a client-side visit) the gist is read from content/. A gist with no
// page, hidden or unknown, is the not-found screen.
const NO_SAVES = [];

function GistApp({ saves: store, route, location, navigate, theme, onToggleTheme, initial }) {
  const [state, setState] = React.useState(() => (initial && initial.gist.slug === route.slug ? { status: "ready", ...initial } : { status: "loading" }));
  React.useEffect(() => {
    if (state.status === "ready" && state.gist.slug === route.slug) return undefined;
    let live = true;
    setState({ status: "loading" });
    loadGistPage(route.slug).then(
      (data) => { if (live) setState(data ? { status: "ready", ...data } : { status: "missing" }); },
      () => { if (live) setState({ status: "failed" }); },
    );
    return () => { live = false; };
  }, [route.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  // The server snapshot is empty, so hydration sees no saves and the real ones arrive right after.
  const saves = React.useSyncExternalStore(store.subscribe, store.list, () => NO_SAVES);
  const saved = React.useMemo(() => new Set(saves.map((save) => save.item_id)), [saves]);
  const { subscribed } = React.useContext(AccountContext);
  const headerProps = useHeaderAccount(navigate);
  // The reaction row is drawn after mount only: the server's markup has none.
  const gistReactions = useGistReactions(mounted ? route.slug : null);
  const ready = state.status === "ready" && state.gist.slug === route.slug;
  React.useEffect(() => { if (ready) document.title = gistHead(state.gist, { titleSuffix: state.titleSuffix }).title; }, [ready, state.gist, state.titleSuffix]);

  if (state.status === "missing") {
    return <EditionApp saves={store} route={{ kind: "notfound" }} location={location} navigate={navigate} theme={theme} onToggleTheme={onToggleTheme} />;
  }
  if (!ready) {
    return (
      <div className="app-shell redesign" data-theme={theme}>
        <AppHeader theme={theme} onToggleTheme={onToggleTheme} githubUrl={GITHUB_URL} {...headerProps} />
        <main id="main" className="redesign-main" tabIndex={-1}>
          <div className="gist-page"><StatusMessage role={state.status === "failed" ? "alert" : "status"}>
            {state.status === "failed" ? "Could not load this gist. Try again." : "Loading the gist…"}</StatusMessage></div>
        </main>
      </div>);
  }

  const { gist, more } = state;
  const first = gist.appearances[0];
  const from = first.edition_date ? { edition_date: first.edition_date } : { issue_slug: first.issue_slug };
  const toggle = (id) => store.toggle({ id }, from);
  return (
    <GistPage gist={gist} more={more} theme={mounted ? theme : "light"} shellTheme={mounted ? theme : undefined} onToggleTheme={onToggleTheme} headerProps={mounted ? headerProps : {}}
      banner={<><StickyBanner saveCount={mounted ? saves.length : 0} /><SignInFailed /></>}
      saved={saved} onToggleSave={toggle} reactions={gistReactions} showSubscribe={!mounted || showSubscribeOptions(subscribed)} />);
}

// /weekly - every published issue, newest first. Issue links are plain hrefs:
// each issue is its own built page, with its own title and canonical URL.
function WeeklyArchive({ saves: store, theme, onToggleTheme, navigate }) {
  const headerProps = useHeaderAccount(navigate);
  const { subscribed } = React.useContext(AccountContext);
  const { saves } = useSaves(store);
  const weekly = useLoaded(loadWeeklyIndex, ONCE, "weekly");
  React.useEffect(() => { document.title = WEEKLY_ARCHIVE_HEAD.title; }, []);
  const issues = weekly.status === "ready" ? weekly.data.issues : [];

  let list;
  if (weekly.status === "loading") list = <StatusMessage>Loading...</StatusMessage>;
  else if (weekly.status === "error") list = <StatusMessage role="alert">Could not load the weekly archive: {weekly.error.message}</StatusMessage>;
  else if (!issues.length) list = <StatusMessage>No weekly issues published yet.</StatusMessage>;
  else {
    list = (
      <ol className="weekly-list">
        {issues.map((issue) => (
          <li key={issue.slug}>
            <a className="weekly-issue" href={weeklyPath(issue.slug)}>
              <span className="weekly-issue__meta">
                <span>Issue #{issue.number}</span>
                <time dateTime={issue.published_on}>{midDate(issue.published_on)}</time>
              </span>
              <span className="weekly-issue__title">{issue.title}</span>
              {issue.description && <span className="weekly-issue__desc">{issue.description}</span>}
            </a>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <div className="app-shell redesign" data-theme={theme}>
      <a className="app-skip" href="#main">Skip to the archive</a>
      <AppHeader theme={theme} onToggleTheme={onToggleTheme} githubUrl={GITHUB_URL} {...headerProps} />
      <StickyBanner saveCount={saves.length} />
      <SignInFailed />
      <main id="main" className="redesign-main" tabIndex={-1}>
        <div className="workspace">
          <section className="weekly-archive">
            <header className="weekly-archive__head">
              <p className="weekly-archive__kicker">Weekly</p>
              <h1 className="weekly-archive__title">aiBytes_ archive</h1>
              <p className="weekly-archive__lede ldg-prose">
                Every Monday issue on aibytes.io. {showSubscribeOptions(subscribed) && <><a href={SUBSCRIBE_HREF} target="_blank">Subscribe</a> · </>}<a href="/">Daily edition</a>
              </p>
            </header>
            {list}
          </section>
        </div>
      </main>
    </div>
  );
}

// /weekly/issue-N - the issue's AI News, Products, Repos and HN in the same
// shell as the daily edition. No intro block, Official Announcements or Viral on X.
function WeeklyIssueApp({ saves, route, location, navigate, theme, onToggleTheme }) {
  const weekly = useLoaded(loadWeeklyIndex, ONCE, "weekly");
  const issues = weekly.status === "ready" ? weekly.data.issues : [];
  const ref = pickWeeklyIssue(route, issues);
  const issue = useLoaded(loadWeeklyIssue, ref, ref && ref.slug);

  React.useEffect(() => {
    document.title = ref ? weeklyIssueHead(ref).title : WEEKLY_ARCHIVE_HEAD.title;
  }, [ref && ref.slug]);

  const older = ref && olderWeeklyIssue(issues, ref.slug);
  const goTo = (slug) => navigate(weeklyPath(slug) + withoutGist({ pathname: "", search: location.search }));

  return (
    <FeedShell saves={saves} theme={theme} onToggleTheme={onToggleTheme} location={location} navigate={navigate}
      skipLabel="Skip to the issue"
      heading={ref ? `aiBytes_ weekly issue #${ref.number}: ${ref.title}` : "aiBytes_ weekly"}
      date={ref ? <WeeklyBar refAt={ref} navigate={navigate} /> : null}
      all={issue.status === "ready" ? issue.data.items : null}>
      {({ items, filters, view, mode, clearQuery, clearFilters }) => {
        const message = (text, role) => <StatusMessage role={role}>{text}</StatusMessage>;
        let feed;
        if (weekly.status === "loading") feed = message("Loading...");
        else if (weekly.status === "error") feed = message(`Could not load the weekly archive: ${weekly.error.message}`, "alert");
        else if (!ref) feed = message(<>No weekly issue at this address. <a href={weeklyPath()}>Back to the archive</a>.</>);
        else if (issue.status === "error") feed = message(`Could not load the issue: ${issue.error.message}`, "alert");
        else if (!items) feed = message("Loading the issue...");
        else if (!items.length && filters.query.trim()) feed = <EmptyState query={filters.query} onClearQuery={clearQuery} />;
        else if (!items.length) feed = <EmptyState category={describeFilters(filters)} onClear={clearFilters} />;
        else {
          feed = (
            <>
              <ItemSections items={items} view={view} mode={mode} saves={saves} from={{ issue_slug: ref.slug }} />
              <EndCard dateLabel={`Issue #${ref.number}`} prevLabel={older ? `Issue #${older.number}` : undefined}
                onPrev={() => older && goTo(older.slug)} note="That's the week. Next issue Monday." prevText="Previous issue" />
            </>
          );
        }
        return <><SubscribeBar />{feed}</>;
      }}
    </FeedShell>
  );
}

// The toolbar's date control on an issue. The calendar is a date grid and
// issues are numbered, so the control opens the archive instead.
function WeeklyBar({ refAt, navigate }) {
  return (
    <EditionBar dateLabel={`Issue #${refAt.number}`} onDateClick={() => navigate(weeklyPath())} calendarOpen={false} />
  );
}
