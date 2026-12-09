import React from "react";
import { ReaderBar } from "@aibytes/design-system/components/reader/ReaderBar.jsx";
import { ReaderSlide } from "@aibytes/design-system/components/reader/ReaderSlide.jsx";
import { StatusMessage } from "@aibytes/design-system/components/content/Feed.jsx";
import { localReadHistory } from "@aibytes/app-core/readHistory.js";
import { midDate } from "@aibytes/app-core/format.js";
import { CONTENT_URL } from "./content.js";
import { track } from "./analytics.js";
import { editionHeading } from "./feedSnapshot.js";
import { parseFilters } from "./filters.js";
import { useMedia, useSaves } from "./hooks.js";
import { gistUrl } from "./route.js";
import { READER_MEDIA, readerSequence, readerTimer, startItem, withItem } from "./reader.js";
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

/** The read history as render state: re-renders on every change, here or in another tab. */
export function useReadHistory() {
  const store = readHistory();
  React.useSyncExternalStore(store.subscribe, store.list, store.list);
  return store;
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

// The gist files the slides show, loaded around the item on screen first, then
// the rest, a few at a time, so the scroller's heights settle early. A gist
// that fails to load leaves its slide on the summary.
const gistFile = (slug) => fetch(new URL(`gists/${slug}.json`, CONTENT_URL))
  .then((res) => (res.ok ? res.json() : null))
  .catch(() => null);

function useGists(sequence, at) {
  const [gists, setGists] = React.useState({});
  const asked = React.useRef(new Set());
  const load = React.useCallback((slugs) => Promise.all(slugs.filter((slug) => !asked.current.has(slug)).map((slug) => {
    asked.current.add(slug);
    return gistFile(slug).then((gist) => {
      if (gist && gist.slug === slug) setGists((all) => ({ ...all, [slug]: gist }));
    });
  })), []);
  React.useEffect(() => {
    if (at < 0) return undefined;
    const near = sequence.slice(Math.max(0, at - 1), at + 3).map((item) => item.gist).filter(Boolean);
    let live = true;
    load(near).then(async () => {
      const rest = sequence.map((item) => item.gist).filter(Boolean);
      for (let i = 0; live && i < rest.length; i += 4) await load(rest.slice(i, i + 4));
    });
    return () => { live = false; };
  }, [sequence, at, load]);
  return gists;
}

const END = "end";
// Each slide sits in a display: contents wrapper that carries its id, so the
// Ledger slide stays the scroller's own child for snapping and min-height.
const slideOf = (root, id) => root && root.querySelector(`[data-slide="${CSS.escape(id)}"] > .ldg-reader-slide`);
const MOVED = "aibytes-reader-moved"; // sessionStorage: the reader has moved once, so the hint goes
const movedBefore = () => { try { return sessionStorage.getItem(MOVED) === "1"; } catch { return false; } };
const noteMoved = () => { try { sessionStorage.setItem(MOVED, "1"); } catch { /* the hint just stays */ } };

/**
 * The phone reader's mount point in a daily edition page (EditionApp). At 760px
 * and under, on / or /YYYY-MM-DD, the page is the reader. Returns `{ reader }`:
 * the element to render in place of the feed, or null to render the feed as
 * before (desktop, and on the phone an edition that is missing or failed, whose
 * message the feed shows).
 */
export function usePhoneReader({ saves, route, location, navigate, index, editionRef, edition }) {
  const phone = useMedia(READER_MEDIA);
  const timer = useReaderTimer();
  const daily = route.kind === "latest" || route.kind === "edition";
  const on = phone && daily;
  const category = parseFilters(location.search, []).category;
  const items = edition.status === "ready" ? edition.data.items : null;
  const sequence = React.useMemo(() => readerSequence(items, category), [items, category]);

  if (!on) return { reader: null };
  const failed = index.status === "error" || (index.status === "ready" && !editionRef) || edition.status === "error";
  if (failed) return { reader: null };
  if (!items) return { reader: <ReaderFrame message="Loading the edition..." /> };
  return {
    reader: (
      <PhoneReader key={editionRef.date + " " + category} sequence={sequence} date={editionRef.date} saves={saves}
        location={location} navigate={navigate} timer={timer} heading={editionHeading(editionRef.date)}
        end={() => null} />),
  };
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
 * The reader over `sequence` (reader.js readerSequence). `chosen` is a row
 * picked in All items, `from` names the edition for saves, `timer` is
 * useReaderTimer's. `onAll` opens the All items tab. `children` renders
 * below the scroller: the tabs.
 */
export function PhoneReader({ sequence, date, saves: store, location, navigate, timer, chosen = null, end, heading, children }) {
  const reads = useReadHistory();
  const { has, toggle } = useSaves(store);
  // Where it starts, worked out once: the URL, a chosen row, or the next unread.
  const [start] = React.useState(() => startItem(sequence, { search: location.search, isRead: reads.isRead, chosen }));
  const [current, setCurrent] = React.useState(start ? start.id : null);
  const [hint] = React.useState(() => !movedBefore());
  const scroller = React.useRef(null);
  const at = current === END ? sequence.length : sequence.findIndex((item) => item.id === current);
  const gists = useGists(sequence, at);
  const from = { edition_date: date };

  // The snapshot's guard (reader.css) lifts once the reader is on screen.
  React.useEffect(() => {
    const root = document.documentElement;
    root.classList.add("is-reading");
    return () => root.classList.remove("is-reading");
  }, []);

  // Land on the start item before the first paint, without animating, and put
  // it on the timer: a chosen row or a link counts, a default start does not.
  React.useLayoutEffect(() => {
    if (!start) return;
    const el = slideOf(scroller.current, start.id);
    if (el) scroller.current.scrollTo({ top: el.offsetTop, behavior: "instant" });
    timer.open(sequence.find((item) => item.id === start.id), { counts: start.counts });
    if (chosen === start.id) navigate(withItem(location, start.id), { replace: true, scroll: false });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Which slide is current: the one across the line 40% down the scroller, so
  // a slide is current once it fills 60% of the screen (the spec's threshold
  // 0.6, measured against the screen, not the slide: a long gist is many
  // screens tall and never 60% visible).
  const latest = React.useRef({ location, current });
  latest.current = { location, current };
  React.useEffect(() => {
    const root = scroller.current;
    if (!root) return undefined;
    const observer = new IntersectionObserver((entries) => {
      const hit = entries.filter((entry) => entry.isIntersecting).pop();
      if (!hit) return;
      const id = hit.target.closest("[data-slide]").getAttribute("data-slide");
      if (id === latest.current.current) return;
      setCurrent(id);
      noteMoved();
      if (id === END) { timer.leave(); return; }
      timer.open(sequence.find((item) => item.id === id), { counts: true });
      navigate(withItem(latest.current.location, id), { replace: true, scroll: false });
    }, { root, rootMargin: "-40% 0px -59% 0px", threshold: 0 });
    root.querySelectorAll("[data-slide] > .ldg-reader-slide").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sequence, timer, navigate]);

  const scrollTo = (index) => {
    const id = index >= sequence.length ? END : sequence[index] && sequence[index].id;
    const el = id && slideOf(scroller.current, id);
    // Smooth unless the reader asked for reduced motion (Ledger's .ldg-reader).
    if (el) scroller.current.scrollTo({ top: el.offsetTop });
  };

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
          <div key={item.id} data-slide={item.id} className="phone-reader__slide">
            <ReaderSlide item={item} gist={item.gist ? gists[item.gist] : undefined}
              shareUrl={item.gist ? gistUrl(item.gist) : item.url}
              saved={has(item.id)} onToggleSave={() => toggle(item, from)}
              hint={hint && item.id === start.id} labels={READER_TEXT.slide} />
          </div>))}
        <div data-slide={END} className="phone-reader__slide">
          {end({ toTop: () => scrollTo(0) })}
        </div>
      </main>
      {children}
    </div>);
}
