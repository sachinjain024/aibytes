import React from "react";
import { ReaderBar } from "@aibytes/design-system/components/reader/ReaderBar.jsx";
import { ReaderSlide } from "@aibytes/design-system/components/reader/ReaderSlide.jsx";
import { ReaderTabs } from "@aibytes/design-system/components/reader/ReaderTabs.jsx";
import { ReaderEnd } from "@aibytes/design-system/components/reader/ReaderEnd.jsx";
import { StatusMessage } from "@aibytes/design-system/components/content/Feed.jsx";
import { localReadHistory } from "@aibytes/app-core/readHistory.js";
import { midDate, shortDate } from "@aibytes/app-core/format.js";
import { CONTENT_URL } from "./content.js";
import { track } from "./analytics.js";
import { editionHeading } from "./feedSnapshot.js";
import { parseFilters } from "./filters.js";
import { useMedia, useSaves } from "./hooks.js";
import { gistUrl, tabParam } from "./route.js";
import { anchorShift, endCounts, gistWindow, observedCurrent, planAll, planRead, READER_MEDIA, readerSequence, readerTimer, startItem, withItem } from "./reader.js";
import { READER_TEXT } from "./siteText.js";
import "./reader.css";

// The phone reader (AIB-173i app-phone-reader:
// docs/specs/AIB-173i-app-phone-reader.md). At 760px and under a daily edition
// opens here: one item's whole gist per screen in a snap scroller, the next
// one snapping in when its top reaches the top. The decisions (sequence, start,
// URLs) are reader.js's; this wires the scroller, the observer, the URL and the
// dwell timer to them.

// This browser's read history, one store for the page.
let readStore = null;
const readHistory = () => (readStore ||= localReadHistory());

/**
 * The read history as render state: `[store, entries]`, re-rendering on every
 * change here or in another tab. `entries` is a new array on each change, so
 * it is what memos over read state depend on.
 */
export function useReadHistory() {
  const store = readHistory();
  const entries = React.useSyncExternalStore(store.subscribe, store.list, store.list);
  return [store, entries];
}

/**
 * The page's one dwell timer for the phone (reader.js readerTimer). It lives
 * above the reader, so a resize across 760px, which unmounts the reader, is
 * not a move. Hidden time stops it; pagehide closes it, so a default opening
 * is never read by closing the tab; a page restored from the back-forward cache
 * shows its item again. onRead marks the item read and sends `gist-read`.
 */
export function useReaderTimer() {
  const timer = React.useRef(null);
  if (!timer.current) {
    timer.current = readerTimer({
      onRead(item) {
        readHistory().markRead(item);
        track("gist-read", { surface: "phone" });
      },
    });
  }
  React.useEffect(() => {
    const t = timer.current;
    const onVisibility = () => t.hidden(document.visibilityState === "hidden");
    // Never `timer.leave` itself: the event would arrive as its options.
    const onPageHide = () => t.closed();
    const onPageShow = (event) => { if (event.persisted) t.restored(); };
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);
  return timer.current;
}

// The gist files the slides show: only the item on screen and two either side
// (reader.js gistWindow), the window moving with the reader. Each window lands
// in one state update, and a slide whose props did not change does not render
// again. A gist that fails to load leaves its slide on the summary.
const gistFile = (slug) => fetch(new URL(`gists/${slug}.json`, CONTENT_URL))
  .then((res) => (res.ok ? res.json() : null))
  .then((gist) => (gist && gist.slug === slug ? gist : null))
  .catch(() => null);

function useGists(sequence, at) {
  const [gists, setGists] = React.useState({});
  const asked = React.useRef(new Set());
  React.useEffect(() => {
    const slugs = gistWindow(sequence, at).filter((slug) => !asked.current.has(slug));
    if (!slugs.length) return;
    slugs.forEach((slug) => asked.current.add(slug));
    // No cleanup: a window that lands after the reader moved on is still worth keeping.
    Promise.all(slugs.map(gistFile)).then((loaded) => {
      const got = Object.fromEntries(loaded.filter(Boolean).map((gist) => [gist.slug, gist]));
      if (Object.keys(got).length) setGists((all) => ({ ...all, ...got }));
    });
  }, [sequence, at]);
  return gists;
}

// One slide. Memoised, so a gist landing for one slide, or the current item
// changing, does not render the other thirty again.
const Slide = React.memo(function Slide({ item, gist, saved, hint, onSave }) {
  return (
    <div data-slide={item.id} className="phone-reader__slide">
      <ReaderSlide item={item} gist={gist} shareUrl={item.gist ? gistUrl(item.gist) : item.url}
        saved={saved} onToggleSave={() => onSave(item)} hint={hint} labels={READER_TEXT.slide} />
    </div>);
});

const END = "end";
const here = () => ({ pathname: window.location.pathname, search: window.location.search });
// Each slide sits in a display: contents wrapper that carries its id, so the
// Ledger slide stays the scroller's own child for snapping and min-height.
const slideOf = (root, id) => root && root.querySelector(`[data-slide="${CSS.escape(id)}"] > .ldg-reader-slide`);
const MOVED = "aibytes-reader-moved"; // sessionStorage: the reader has moved once, so the hint goes
const movedBefore = () => { try { return sessionStorage.getItem(MOVED) === "1"; } catch { return false; } };
const noteMoved = () => { try { sessionStorage.setItem(MOVED, "1"); } catch { /* the hint just stays */ } };

/**
 * What the All items tab tells its rows (App.jsx ItemList): `rowProps(item)`
 * fades and ticks read rows and makes a row with a gist open the reader on it,
 * in place of the gist dialog. null everywhere else, where rows are as before.
 */
export const ReaderListContext = React.createContext(null);

/**
 * The phone reader's mount point in a daily edition page (EditionApp). At 760px
 * and under, on / or /YYYY-MM-DD:
 *
 * - the Read tab: `reader` is the element to render in place of the feed;
 * - the All items tab (`?tab=all`): `reader` is null, and `wrap(feed)` puts
 *   the page's feed in `ReaderListContext` with the tabs after it.
 *
 * Elsewhere, and for an edition that is missing or failed (whose message the
 * feed shows), `reader` is null and `wrap` returns the feed: the page is unchanged.
 */
export function usePhoneReader({ saves, route, location, navigate, index, editionRef, edition }) {
  const phone = useMedia(READER_MEDIA);
  const timer = useReaderTimer();
  const [reads, readEntries] = useReadHistory();
  const daily = route.kind === "latest" || route.kind === "edition";
  const on = phone && daily;
  const tab = tabParam(location.search);
  const category = parseFilters(location.search, []).category;
  const items = edition.status === "ready" ? edition.data.items : null;
  const sequence = React.useMemo(() => readerSequence(items, category), [items, category]);

  // Back to the reader pops the All items entry this page pushed; once the pop
  // lands, the reader's URL takes All items' filters and the row picked.
  // `returning` is the reader URL to replace with, kept in state so the
  // render shows the loading frame (not a stale reader) until it lands.
  const [returning, setReturning] = React.useState(null);
  React.useLayoutEffect(() => {
    if (!returning || tab !== "read") return;
    setReturning(null);
    navigate(returning, { replace: true, scroll: false });
  }, [returning, tab, navigate]);

  const openAll = React.useCallback(() => {
    timer.leave(); // All items is a move
    const plan = planAll(here());
    navigate(plan.to, { state: plan.state });
  }, [timer, navigate]);
  const openReader = React.useCallback((id) => {
    const plan = planRead(window.history.state, here(), id);
    if (plan.back) {
      setReturning(planRead(null, here(), id).to);
      window.history.back();
    } else navigate(plan.to, { replace: true });
  }, [navigate]);
  const list = React.useMemo(() => ({
    rowProps: (item) => ({
      read: reads.isRead(item),
      onMarkUnread: () => reads.markUnread(item),
      unreadLabel: READER_TEXT.unread,
      ...(item.gist ? { onOpenGist: () => openReader(item.id) } : {}),
    }),
  }), [reads, readEntries, openReader]); // readEntries: new rows' read state after each change

  const off = { reader: null, wrap: (feed) => feed };
  if (!on) return off;
  const failed = index.status === "error" || (index.status === "ready" && !editionRef) || edition.status === "error";
  if (failed) return off;
  const tabs = (current) => (
    <ReaderTabs current={current} labels={READER_TEXT.tabs}
      onRead={() => { if (current !== "read") openReader(null); }}
      onAll={() => { if (current !== "all") openAll(); }} />);
  if (tab === "all") {
    return {
      reader: null,
      wrap: (feed) => (
        <ReaderListContext.Provider value={list}>
          {feed}
          <FixedTabs>{tabs("all")}</FixedTabs>
        </ReaderListContext.Provider>),
    };
  }
  if (!items || returning) return { ...off, reader: <ReaderFrame message="Loading the edition...">{tabs("read")}</ReaderFrame> };
  const date = editionRef.date;
  return {
    ...off,
    reader: (
      <PhoneReader key={date + " " + category} sequence={sequence} date={date} saves={saves}
        location={location} navigate={navigate} timer={timer} heading={editionHeading(date)}
        end={({ toTop }) => (
          <ReaderEnd date={shortDate(date)} {...endCounts(sequence, reads.isRead)} labels={READER_TEXT.end}
            onList={openAll} onTop={toTop} />)}>
        {tabs("read")}
      </PhoneReader>),
  };
}

/**
 * The tabs fixed under the All items feed, and the room the page keeps for
 * them. Their height, which grows with the device's text size and includes the
 * safe area, is measured into --phone-tabs-h for reader.css.
 */
function FixedTabs({ children }) {
  const bar = React.useRef(null);
  React.useLayoutEffect(() => {
    const el = bar.current;
    const root = document.documentElement;
    const measure = () => root.style.setProperty("--phone-tabs-h", el.offsetHeight + "px");
    measure();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    // border-box: offsetHeight includes the safe-area padding, which the
    // default content box would not report changes to.
    if (observer) observer.observe(el, { box: "border-box" });
    return () => {
      if (observer) observer.disconnect();
      root.style.removeProperty("--phone-tabs-h");
    };
  }, []);
  return (
    <>
      <div className="phone-tabs-space" aria-hidden="true" />
      <div className="phone-tabs" ref={bar}>{children}</div>
    </>);
}

/** The reader's frame with a line in place of the slides: while the edition loads. */
export function ReaderFrame({ message, children }) {
  return (
    <div className="ldg-reader-app phone-reader">
      <ReaderBar n={0} total={0} onPrev={() => {}} onNext={() => {}} pos="" {...READER_TEXT.bar} />
      <main id="main" className="ldg-reader" tabIndex={-1}><StatusMessage>{message}</StatusMessage></main>
      {children}
    </div>);
}

/**
 * The reader over `sequence` (reader.js readerSequence) of the edition of
 * `date`. `timer` is useReaderTimer's; `end({ toTop })` renders the end
 * screen; `children` renders below the scroller: the tabs.
 */
export function PhoneReader({ sequence, date, saves: store, location, navigate, timer, end, heading, children }) {
  const [reads] = useReadHistory();
  const { has, toggle } = useSaves(store);
  // Where it starts, worked out once: the URL (a link, a row in All items), or the next unread.
  const [start] = React.useState(() => startItem(sequence, { search: location.search, isRead: reads.isRead }));
  const [current, setCurrent] = React.useState(start ? start.id : null);
  const [hint] = React.useState(() => !movedBefore());
  const scroller = React.useRef(null);
  const at = current === END ? sequence.length : sequence.findIndex((item) => item.id === current);
  const gists = useGists(sequence, at);

  // The snapshot's guard (reader.css) lifts once the reader is on screen.
  React.useEffect(() => {
    const root = document.documentElement;
    root.classList.add("is-reading");
    return () => root.classList.remove("is-reading");
  }, []);

  // Land on the start item before the first paint, without animating, and put
  // it on the timer: a link or a row counts, a default start does not.
  React.useLayoutEffect(() => {
    if (!start) return;
    const el = slideOf(scroller.current, start.id);
    if (el) scroller.current.scrollTo({ top: el.offsetTop, behavior: "instant" });
    timer.open(sequence.find((item) => item.id === start.id), { counts: start.counts });
    // Once, on mount: the start is worked out once, and the reader moving on is
    // the observer's job, so this must not run again when its inputs change.
  }, []);

  // What the listeners below need from the latest render, without re-subscribing.
  const latest = React.useRef({ location, current });
  latest.current = { location, current };
  const indexOf = React.useCallback((id) => (id === END ? sequence.length : sequence.findIndex((item) => item.id === id)), [sequence]);

  // The reader's own first touch, wheel, key, focus or button press. Until then the
  // start slide is pinned (reader.js observedCurrent): gists loading above it
  // can neither move it off screen nor make another item current.
  const interacted = React.useRef(false);
  const interact = React.useCallback(() => { interacted.current = true; }, []);
  React.useEffect(() => {
    const root = scroller.current;
    if (!root) return undefined;
    const events = ["touchstart", "wheel", "pointerdown", "keydown", "focusin"];
    events.forEach((name) => root.addEventListener(name, interact, { passive: true }));
    return () => events.forEach((name) => root.removeEventListener(name, interact));
  }, [interact]);
  const pinStart = React.useCallback(() => {
    const el = slideOf(scroller.current, latest.current.current);
    if (el) scroller.current.scrollTo({ top: el.offsetTop, behavior: "instant" });
  }, []);

  // Keep the current slide where it is when slides change size (a gist
  // replacing a summary): pinned exactly before the first interaction, and
  // after it moved by the growth above it (reader.js anchorShift). The browser's
  // own anchoring is off (reader.css): iOS Safari has none, and Chrome's would
  // add to ours.
  React.useEffect(() => {
    const root = scroller.current;
    if (!root || typeof ResizeObserver !== "function") return undefined;
    const heights = new Map();
    const observer = new ResizeObserver((entries) => {
      const changes = [];
      for (const entry of entries) {
        const el = entry.target;
        const height = el.offsetHeight;
        if (heights.has(el) && heights.get(el) !== height) {
          changes.push({ index: indexOf(el.parentElement.getAttribute("data-slide")), delta: height - heights.get(el) });
        }
        heights.set(el, height);
      }
      if (!changes.length) return;
      if (!interacted.current) { pinStart(); return; }
      const shift = anchorShift(changes, indexOf(latest.current.current));
      if (shift) root.scrollBy({ top: shift, behavior: "instant" });
    });
    root.querySelectorAll("[data-slide] > .ldg-reader-slide").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [indexOf, pinStart]);

  // Which slide is current: the one across the line 40% down the scroller, so
  // a slide is current once it fills 60% of the screen (the spec's threshold
  // 0.6, measured against the screen, not the slide: a long gist is many
  // screens tall and never 60% visible). Before the first interaction a slide
  // reaching the line is drift, not a move: the start is pinned back.
  React.useEffect(() => {
    const root = scroller.current;
    if (!root) return undefined;
    const observer = new IntersectionObserver((entries) => {
      const hit = entries.filter((entry) => entry.isIntersecting).pop();
      if (!hit) return;
      const seen = hit.target.closest("[data-slide]").getAttribute("data-slide");
      const id = observedCurrent({ current: latest.current.current, interacted: interacted.current }, seen);
      if (id === null) {
        if (seen !== latest.current.current) pinStart();
        return;
      }
      latest.current.current = id;
      setCurrent(id);
      noteMoved();
      if (id === END) { timer.leave(); return; }
      timer.open(sequence.find((item) => item.id === id), { counts: true });
      navigate(withItem(latest.current.location, id), { replace: true, scroll: false });
    }, { root, rootMargin: "-40% 0px -59% 0px", threshold: 0 });
    root.querySelectorAll("[data-slide] > .ldg-reader-slide").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sequence, timer, navigate, pinStart]);

  const scrollTo = (index) => {
    interact();
    const id = index >= sequence.length ? END : sequence[index] && sequence[index].id;
    const el = id && slideOf(scroller.current, id);
    // Smooth unless the reader asked for reduced motion (Ledger's .ldg-reader).
    if (el) scroller.current.scrollTo({ top: el.offsetTop });
  };
  const onSave = React.useCallback((item) => toggle(item, { edition_date: date }), [toggle, date]);

  if (!sequence.length || !start) return <ReaderFrame message="No items to read.">{children}</ReaderFrame>;

  const atEnd = current === END;
  return (
    <div className="ldg-reader-app phone-reader">
      <ReaderBar n={atEnd ? sequence.length : at + 1} total={sequence.length} {...READER_TEXT.bar}
        pos={atEnd ? midDate(date) : undefined}
        canPrev={at > 0} canNext={!atEnd}
        onPrev={() => scrollTo(at - 1)} onNext={() => scrollTo(at + 1)} />
      <main id="main" className="ldg-reader" ref={scroller} tabIndex={-1}>
        <h1 className="app-sr">{heading}</h1>
        {sequence.map((item) => (
          <Slide key={item.id} item={item} gist={item.gist ? gists[item.gist] : undefined}
            saved={has(item.id)} hint={hint && item.id === start.id} onSave={onSave} />))}
        <div data-slide={END} className="phone-reader__slide">
          {end({ toTop: () => scrollTo(0) })}
        </div>
      </main>
      {children}
    </div>);
}
