// The popup (spec AIB-76n extension-popup): Today, Saved and a gist; signed in
// (extension-auth), the header shows the avatar and the stars are the account's.
// Today: the cached edition paints on the first render, then the fetched one
// replaces it; its states are loading and failed with nothing cached, failed
// with a cache (the cached list under a note), and refused (an unknown
// schema_version: no rows). Saved: /saved's list, loaded the way /saved loads
// it, in sections newest first. Stars appear once chrome.storage.local has
// been read, which happens after the first render so it never delays the
// cache paint. The popup never navigates itself: every web link opens in a
// new tab.
//
// Gist-first (AIB-173i extension-gist-first): once today's edition (the cache
// first), the read store and the cursor are in, the popup opens on the next
// unread item with a gist (next.js) and writes the cursor at once. Its bar has
// All items, "3 of 33", and up and down through today's items with a gist; a
// row with a gist opens in the same bar, or with "← Saved" from Saved. With
// every item read it opens on the list with the done state. A newer edition
// replacing the cache re-chooses, unless the reader has already moved.
import React from "react";
import { PopupHeader } from "@aibytes/design-system/components/extension/PopupHeader.jsx";
import { PopupFooter } from "@aibytes/design-system/components/extension/PopupFooter.jsx";
import { ListRow } from "@aibytes/design-system/components/content/ListRow.jsx";
import { RowList } from "@aibytes/design-system/components/content/Feed.jsx";
import { SectionHeading } from "@aibytes/design-system/components/content/SectionHeading.jsx";
import { Button } from "@aibytes/design-system/components/forms/Button.jsx";
import { withRef } from "@aibytes/design-system/components/content/withRef.js";
import { shortDate } from "@aibytes/app-core/format.js";
import { leftOutNote, savedGroups } from "@aibytes/app-core/saved.js";
import { localReadHistory } from "@aibytes/app-core/readHistory.js";
import { Refused, loadGist, loadSaved, loadToday, readCache, todayItems, writeCache } from "../content.js";
import { gistUrl, savedUrl, tabHref, todayUrl } from "../links.js";
import { t } from "../copy.js";
import { GistPanel } from "./GistPanel.jsx";
import { chooseItem, gistItems } from "./next.js";
import { popupReader } from "./reading.js";
import { openingStep, viewAfterSavedPress } from "./opening.js";
import { readTheme, writeTheme } from "./theme.js";
import { readDismissed, showSaveBanner, writeDismissed } from "./banner.js";
import { SaveBanner } from "@aibytes/design-system/components/content/SaveBanner.jsx";

const NONE = [];
const noSubscribe = () => () => {};

// The saves store once openSaves() resolves, and its list, kept in step.
function useSaves(openSaves) {
  const [store, setStore] = React.useState(null);
  React.useEffect(() => {
    let live = true;
    openSaves?.().then((s) => { if (live) setStore(s); }, (error) => console.warn("Saves unavailable:", error));
    return () => { live = false; };
  }, [openSaves]);
  const saves = React.useSyncExternalStore(store ? store.subscribe : noSubscribe, store ? store.list : () => NONE);
  return { store, saves };
}

// A storage that keeps nothing past this popup: the read store's stand-in when
// chrome.storage.local cannot be read.
function memoryStorage() {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => { map.set(k, String(v)); }, removeItem: (k) => { map.delete(k); } };
}

// The read store once openRead() resolves (one in memory if it fails or is not
// given), kept in step so a mark re-renders.
function useReadHistory(openRead) {
  const [store, setStore] = React.useState(() => (openRead ? null : localReadHistory(memoryStorage(), null)));
  React.useEffect(() => {
    if (!openRead) return undefined;
    let live = true;
    openRead().then(
      (s) => { if (live) setStore(s); },
      (error) => {
        console.warn("Read history unavailable:", error);
        if (live) setStore(localReadHistory(memoryStorage(), null));
      },
    );
    return () => { live = false; };
  }, [openRead]);
  const entries = React.useSyncExternalStore(store ? store.subscribe : noSubscribe, store ? store.list : () => NONE);
  return { store, entries };
}

// What a row needs from the popup: the site, the store, and opening a gist.
const RowContext = React.createContext(null);

// A row with its star once the store is there, and its gist if it has one.
// `from` names the item's file. In Today (`marks`), a read row is faded and
// ticked, and its tick marks it unread.
function Row({ item, from, marks = false }) {
  const { site, store, saves, openGist, reads } = React.useContext(RowContext);
  const saved = saves.some((s) => s.item_id === item.id);
  const gist = item.gist ? { gistHref: gistUrl(site, item.gist), onOpenGist: () => openGist(item, from) } : {};
  const read = marks && reads ? { read: reads.isRead(item), onMarkUnread: () => reads.markUnread(item), unreadLabel: t("web.unmark") } : {};
  return <ListRow item={item} front={item.front_page === true} stacked starPos="visual" saved={saved}
    onToggleSave={store ? () => store.toggle(item, from) : undefined} {...gist} {...read} />;
}

const Message = ({ role = "status", title, className = "", children }) => (
  <div className={"ldg-popup__empty " + className} role={role}>
    {title && <p className="ldg-popup__empty-title">{title}</p>}
    {children}
  </div>
);

/**
 * storage: the popup's localStorage (or null); fetch: window.fetch; site: the
 * aibytes.io origin; openSaves: resolves to the saves store; openRead:
 * resolves to the read store; loadLast(): resolves to the cursor or null;
 * saveLast({ date, item_id }); openTab(url): chrome.tabs.create; onSignIn:
 * opens onboarding; user: the signed-in reader or null (useAccount);
 * onSignOut: the avatar menu's Sign out; onFirstRender(ms, fromCache).
 */
export function Popup({ storage, fetch, site, openSaves, openRead, loadLast, saveLast, openTab, onSignIn, user, onSignOut, onFirstRender }) {
  // Light unless the reader chose dark (popup.html starts light, so there is no flash).
  const [theme, setTheme] = React.useState(() => readTheme(storage));
  React.useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const toggleTheme = () => setTheme((now) => {
    const next = now === "dark" ? "light" : "dark";
    writeTheme(storage, next);
    return next;
  });
  const [bannerDismissed, setBannerDismissed] = React.useState(() => readDismissed(storage));
  const dismissBanner = () => { writeDismissed(storage); setBannerDismissed(true); };
  const base = React.useMemo(() => new URL("/content/", site), [site]);
  const [today, setToday] = React.useState(() => {
    const cached = readCache(storage);
    return { edition: cached, status: "loading", fromCache: Boolean(cached) };
  });
  const [attempt, setAttempt] = React.useState(0);
  const [view, setView] = React.useState("today");
  // { item, from, mode, gist }: mode "all" for today's edition (the All items
  // bar), "saved" for one opened from Saved (← Saved); gist null while it loads.
  const [open, setOpen] = React.useState(null);
  const { store, saves } = useSaves(openSaves);
  const { store: reads, entries } = useReadHistory(openRead);
  // The dwell timer (reading.js): a gist on screen for 3 visible seconds is read.
  const readsRef = React.useRef(null);
  readsRef.current = reads;
  const [reader] = React.useState(() => popupReader({ onRead: (item) => readsRef.current?.markRead(item) }));
  // The cursor: undefined until it has been read, then the record or null.
  const [last, setLast] = React.useState(undefined);
  // The edition date the opening choice was made for; whether the reader has
  // moved since (then a newer edition does not re-choose).
  const [decided, setDecided] = React.useState(null);
  const acted = React.useRef(false);
  const request = React.useRef(0);
  const scroller = React.useRef(null);
  const scrollTop = React.useRef({ today: 0, saved: 0 });

  React.useLayoutEffect(() => { onFirstRender?.(performance.now(), today.fromCache); }, []);

  React.useEffect(() => {
    let live = true;
    Promise.resolve(loadLast ? loadLast() : null).then(
      (value) => { if (live) setLast(value ?? null); },
      () => { if (live) setLast(null); },
    );
    return () => { live = false; };
  }, [loadLast]);

  React.useEffect(() => {
    let live = true;
    loadToday({ fetch, base }).then(
      (edition) => {
        if (!live) return;
        writeCache(storage, edition);
        setToday({ edition, status: "ok", fromCache: false });
      },
      (error) => {
        if (live) setToday((s) => ({ ...s, status: error instanceof Refused ? "refused" : "error" }));
      },
    );
    return () => { live = false; };
  }, [attempt, fetch, base, storage]);

  // Show an item's gist: the bars at once, the body once its file has loaded.
  // From today's edition ("all") it becomes the cursor straight away. A
  // missing, broken or unknown file returns to the list, then calls onFail.
  const showGist = React.useCallback((item, from, mode, onFail) => {
    const id = ++request.current;
    setOpen({ item, from, mode, gist: null });
    if (mode === "all") saveLast?.({ date: from.edition_date, item_id: item.id });
    loadGist({ fetch, base, slug: item.gist }).then(
      (gist) => { if (request.current === id) setOpen((o) => (o && o.item.id === item.id ? { ...o, gist } : o)); },
      (error) => {
        if (request.current !== id) return;
        console.warn(`Gist ${item.gist} unavailable:`, error);
        setOpen(null);
        onFail?.();
      },
    );
  }, [fetch, base, saveLast]);
  const closeGist = React.useCallback(() => { request.current += 1; setOpen(null); }, []);

  // A row's gist: from Today in the All items bar, from Saved with ← Saved. If
  // its file fails, the item's source opens in a tab, as its title link would.
  const openGist = React.useCallback((item, from) => {
    acted.current = true;
    scrollTop.current[view] = scroller.current?.scrollTop ?? 0;
    showGist(item, from, view === "saved" ? "saved" : "all", () => openTab(withRef(item.url)));
  }, [showGist, openTab, view]);

  // The timer runs while a loaded gist is on screen; a move or All items
  // leaves it. Time stops while the popup is hidden.
  const onScreen = open && open.gist ? open.item : null;
  React.useEffect(() => {
    if (onScreen) reader.show(onScreen);
    else reader.leave();
  }, [onScreen, reader]);
  React.useEffect(() => {
    const onVisibility = () => (document.visibilityState === "hidden" ? reader.hide() : reader.resume());
    document.addEventListener("visibilitychange", onVisibility);
    // On unmount the 3s timeout goes too; nothing is marked.
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      reader.dispose();
    };
  }, [reader]);

  // Back to a list: as it was, scrolled where it was.
  React.useLayoutEffect(() => {
    if (!open && scroller.current) scroller.current.scrollTop = scrollTop.current[view];
  }, [open, view]);

  // Every web link opens in a tab; the popup itself never navigates.
  const onLink = (event) => {
    const href = tabHref(event);
    if (!href) return;
    event.preventDefault();
    openTab(href);
  };

  const retry = () => { setToday((s) => ({ ...s, status: "loading" })); setAttempt((n) => n + 1); };
  const shown = today.status === "refused" ? null : today.edition;
  const items = React.useMemo(() => (shown ? todayItems(shown) : []), [shown]);
  const withGist = React.useMemo(() => gistItems(items), [items]);
  const day = shown && shortDate(shown.date);
  const onSaved = view === "saved";
  // `entries` changes on every mark, so the rows redraw their read state.
  const rows = React.useMemo(() => ({ site, store, saves, openGist, reads, entries }), [site, store, saves, openGist, reads, entries]);

  // The opening choice (G1), once the edition, the read store and the cursor
  // are in; again for a newer edition if the reader has not moved; never once
  // the reader has acted (opening.js).
  React.useEffect(() => {
    const step = openingStep({ shownDate: shown?.date ?? null, ready: Boolean(reads) && last !== undefined, decided, acted: acted.current });
    if (step !== "choose") return;
    setDecided(shown.date);
    const item = chooseItem({ items, isRead: reads.isRead, last, date: shown.date });
    if (item) showGist(item, { edition_date: shown.date }, "all");
    else closeGist();
  }, [shown, reads, last, decided, items, showGist, closeGist]);
  // Until then the gist's place stays empty, so the list does not flash.
  const choosing = Boolean(shown) && decided === null && !acted.current;

  // The header's Saved button: over a gist, always to Saved; over a list, the other list.
  const toggleView = () => {
    acted.current = true;
    if (open) closeGist();
    else scrollTop.current[view] = scroller.current?.scrollTop ?? 0;
    setView(viewAfterSavedPress({ open: Boolean(open), view }));
  };
  // Up and down, through today's items with a gist.
  const at = open && open.mode === "all" ? withGist.findIndex((i) => i.id === open.item.id) : -1;
  const move = (to) => { acted.current = true; showGist(withGist[to], { edition_date: shown.date }, "all"); };
  const toAll = () => { acted.current = true; closeGist(); setView("today"); };
  const unread = reads ? withGist.filter((i) => !reads.isRead(i)).length : withGist.length;
  const done = Boolean(reads) && withGist.length > 0 && unread === 0;

  return (
    <div className="ldg-popup" onClick={onLink} onAuxClick={onLink}>
      {/* Neither Sign in nor the avatar while the session restores (user undefined). */}
      <PopupHeader theme={theme} onToggleTheme={toggleTheme}
        onSignIn={user === undefined ? undefined : onSignIn}
        user={user ?? null} onSignOut={onSignOut}
        savedCount={saves.length} savedActive={onSaved && !open}
        onToggleSaved={store ? toggleView : undefined}
        labels={{ signIn: t("pop.signin"), saved: t("pop.savedbtn"), toDark: t("pop.theme.dark"), toLight: t("pop.theme.light") }} />
      {open ? (
        <GistPanel slug={open.item.gist} gist={open.gist} site={site}
          saved={saves.some((s) => s.item_id === open.item.id)}
          onToggleSave={() => store?.toggle(open.item, open.from)}
          {...(open.mode === "all"
            ? { onAll: toAll, ...(at === -1 ? {} : { pos: { n: at + 1, total: withGist.length }, onPrev: () => move(at - 1), onNext: () => move(at + 1) }) }
            : { onBack: closeGist })} />
      ) : choosing && (
        <div className="ldg-popup__scroll" aria-busy="true" />
      )}
      {/* The list stays mounted under a gist, so going back finds it as it was. */}
      <div style={{ display: open || choosing ? "none" : "contents" }}>
        {showSaveBanner({ user, saveCount: saves.length, dismissed: bannerDismissed }) && (
          <SaveBanner onSignIn={onSignIn} onDismiss={dismissBanner}
            copy={{ before: t("pop.banner.before"), link: t("pop.banner.link"), after: t("pop.banner.after") }} />
        )}
        <div className="ldg-popup__scroll" ref={scroller}>
          <RowContext.Provider value={rows}>
            {onSaved ? (
              <Saved fetch={fetch} base={base} saves={saves} />
            ) : today.status === "refused" ? (
              <Message role="alert" title={t("pop.refused")} />
            ) : shown ? (
              <>
                {today.status === "error" && <p className="ldg-popup__end" role="status">{t("pop.stale", { date: day })}</p>}
                {done && (
                  <Message className="ldg-popup__done" title={t("pop.done", { date: day })}><p>{t("pop.done.body")}</p></Message>
                )}
                {withGist.length > 0 && <p className="ldg-popup__listhead">{t("pop.list.head", { count: unread })}</p>}
                <RowList>{items.map((item) => <Row key={item.id} item={item} from={{ edition_date: shown.date }} marks />)}</RowList>
                <p className="ldg-popup__end">{t("pop.end", { date: day })}</p>
              </>
            ) : today.status === "error" ? (
              <Message role="alert" title={t("pop.error")}>
                <p><Button variant="secondary" onClick={retry}>{t("pop.retry")}</Button></p>
              </Message>
            ) : (
              <div className="ldg-popup__empty" role="status" aria-busy="true"><p>{t("pop.loading")}</p></div>
            )}
          </RowContext.Provider>
        </div>
        {(shown || onSaved) && (
          <PopupFooter meta={shown ? t("pop.foot.meta", { date: day, count: items.length }) : ""}>
            <a className="ldg-popup-link" href={onSaved ? savedUrl(site) : todayUrl(site, shown.date)} target="_blank" rel="noreferrer">{t("pop.site")}</a>
          </PopupFooter>
        )}
      </div>
    </div>
  );
}

// The files a set of saves names, as a stable key: a new star from a file
// already loaded asks for nothing.
const fileKeys = (saves) => [...new Set(saves.map((s) => (s.edition_date ? "e:" + s.edition_date : "i:" + s.issue_slug)))].sort().join(" ");

// Saved, as /saved: sections newest first, ranked inside, the left-out note
// above them. The last load stays on screen while a new one runs.
function Saved({ fetch, base, saves }) {
  const [loaded, setLoaded] = React.useState({ status: "loading" });
  const keys = fileKeys(saves);
  React.useEffect(() => {
    if (!keys) return undefined;
    let live = true;
    loadSaved({ fetch, base, saves }).then(
      (data) => { if (live) setLoaded({ status: "ready", ...data }); },
      (error) => { if (live) setLoaded({ status: error instanceof Refused ? "refused" : "error" }); },
    );
    return () => { live = false; };
    // Reload when the files change, not on every star: `saves` is read fresh above.
  }, [keys, fetch, base]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!saves.length) return <Message title={t("pop.empty.title")}><p>{t("pop.empty.body")}</p></Message>;
  if (loaded.status === "refused") return <Message role="alert" title={t("pop.refused")} />;
  if (loaded.status === "error") return <Message role="alert" title={t("pop.saved.error")} />;
  if (loaded.status === "loading") return <div className="ldg-popup__empty" role="status" aria-busy="true"><p>{t("pop.saved.loading")}</p></div>;

  const { groups, leftOut } = savedGroups(saves, loaded);
  const note = leftOutNote(leftOut);
  return (
    <>
      {note && <p className="ldg-popup__end">{note}</p>}
      {groups.map((group) => (
        <section key={group.key} aria-label={group.label}>
          {group.status === "error" ? (
            <p className="ldg-popup__end" role="alert">{t(group.kind === "edition" ? "pop.saved.edition.error" : "pop.saved.issue.error", { label: group.label })}</p>
          ) : group.status === "ready" && (
            <>
              <SectionHeading name={group.label} count={group.items.length} />
              <RowList>{group.items.map((item) => <Row key={item.id} item={item} from={group.from} />)}</RowList>
            </>
          )}
        </section>
      ))}
    </>
  );
}
