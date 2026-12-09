// The gist panel's state on a feed page (spec AIB-145y-app-gist-panel), and on
// the daily edition the gist-first home (spec AIB-173i app-desktop-home): which
// gist shows, the card it belongs to, opening from a card, moving with j / k or
// the panel's arrows, closing, and what a category or search keeps. The rules
// are home.js's; this hook holds the page-view state and talks to the URL.
//
// `home` is true on the daily edition only. Elsewhere (a weekly issue, /saved)
// the URL alone says which gist is open, as before. `items` is the visible list
// in screen order, or null while it loads; `fromOf(item)` names the file an item
// lives in, for the save row. A read is the page's dwell timer's (hooks.js pageDwell).
import React from "react";
import { track } from "./analytics.js";
import { planOpen, withGist, withoutGist } from "./gistPanel.js";
import { closeLink, dwellGate, gistAfterFilter, moveKey, panelWidth, position, selectedItem, shownGist, stepItem, syncDwell, wireDwell } from "./home.js";
import { gistParam, itemParam } from "./route.js";
import { release } from "./dwell.js";
import { pageDwell } from "./hooks.js";
import { READER_MEDIA } from "./reader.js";

const dialogOpen = () => Boolean(document.querySelector('[aria-modal="true"], dialog[open]'));
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useGistHome({ home, filtering, mobile, items, isRead, location, navigate, fromOf }) {
  const urlSlug = filtering ? gistParam(location.search) : null;
  const urlItem = home ? itemParam(location.search) : null;
  // Set by ×, for this page view: no default opens until something opens a gist again.
  const [closed, setClosed] = React.useState(false);
  // The card that opened (or was moved to) the gist: which card carries the marker.
  const [opened, setOpened] = React.useState(null);
  // The item the default opening shows, so it stays put while it is in the list.
  const pinned = React.useRef(null);
  const shown = home
    ? shownGist({ urlSlug, urlItem, closed, items, isRead, current: pinned.current })
    : (urlSlug ? { slug: urlSlug, byDefault: false } : null);
  const selected = home ? selectedItem(items, shown, opened) : null;
  // On the home the marker and the save row follow the selected card; elsewhere the clicked one.
  const mark = selected ? { slug: shown.slug, id: selected.id, from: fromOf ? fromOf(selected) : undefined } : opened;
  // The default opening and ?item= are desktop only here: on a phone the page is
  // as before (a ?gist= link opens the sheet), and ?item= is the phone reader's.
  const visible = Boolean(shown) && !(mobile && (shown.byDefault || !urlSlug));
  // The slug the URL holds for the panel (?gist=, or the item ?item= names): a click replaces it.
  const linked = shown && !shown.byDefault ? shown.slug : null;

  // The 3-second rule (read-history): one dwell timer per page view, timing the
  // home's selected item only while its gist is on screen, at desktop width
  // (syncDwell in home.js). `counts: false` when the home opened it by itself.
  // A different item (a move, a click, a category or search that drops it)
  // leaves the last one, and × leaves it. Crossing 760px pauses and resumes; a
  // phone is never shown the default. Closing the page, or going to another
  // page of the site, is a close. The timer is the page's one (hooks.js
  // pageDwell), shared with the phone reader: when the reader takes over at
  // 760px this page goes, and the item is handed over, not left.
  const timer = React.useRef(null);
  const gate = React.useRef(null);
  if (!timer.current) {
    timer.current = pageDwell().surface("desktop");
    gate.current = dwellGate(timer.current);
  }
  const timed = React.useRef(null);
  React.useEffect(() => {
    if (!home) return undefined;
    const unwire = wireDwell(timer.current, { gate: gate.current });
    return () => {
      unwire();
      // At phone width the reader is taking over: hand the item over. Otherwise a close.
      release(timer.current, { crossing: window.matchMedia(READER_MEDIA).matches });
      timed.current = null;
    };
  }, [home]);
  const reading = home && shown && selected ? selected : null;
  const counts = Boolean(shown) && !shown.byDefault;
  React.useEffect(() => {
    if (!home) return;
    timed.current = syncDwell(timer.current, gate.current, timed.current, { desktop: !mobile, item: reading, counts });
  }, [home, mobile, reading && reading.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // The item "Show gist" brings back: the last one shown, while it is still in the list.
  const last = React.useRef(null);

  // Whether the reader has opened or moved a gist in this page view. On the
  // home, a panel that is there on load (the default, or a link) leaves focus
  // where it is; one the reader opens takes it. Other pages keep AIB-145y's rule.
  const [acted, setActed] = React.useState(false);

  const open = (item, from) => {
    const plan = planOpen({ slug: linked, opened: mark }, item, from, location);
    if (!plan) return;
    setActed(true);
    setClosed(false);
    setOpened(plan.opened);
    if (plan.event) track("gist-panel-open", plan.event);
    if (plan.nav) navigate(plan.nav.to, { replace: plan.nav.replace, state: plan.nav.state, scroll: false });
  };

  // A move writes ?gist= with replace: no history entry per item, and a reload lands on it.
  const scrollTo = React.useRef(null);
  const move = (dir) => {
    const target = stepItem(items, selected ? selected.id : null, dir);
    if (!target) return;
    setClosed(false);
    setOpened({ slug: target.gist, id: target.id, from: fromOf ? fromOf(target) : undefined });
    scrollTo.current = target.id;
    navigate(withGist(location, target.gist), { replace: true, scroll: false });
  };

  // "Show gist" after ×: the last item shown, else the list's default, opened as a
  // link (?gist=, replaced) with focus, as a click would but with no event.
  const reopenItem = home && !shown && Array.isArray(items)
    ? (last.current && items.find((item) => item.id === last.current.id && item.gist)) || selectedItem(items, shownGist({ urlSlug: null, urlItem: null, closed: false, items, isRead }), null)
    : null;
  const reopen = () => {
    if (!reopenItem) return;
    setActed(true);
    setClosed(false);
    setOpened({ slug: reopenItem.gist, id: reopenItem.id, from: fromOf ? fromOf(reopenItem) : undefined });
    navigate(withGist(location, reopenItem.gist), { replace: true, scroll: false });
  };

  // × and Escape. GistPanel calls the latest render's `close`, so `linked` and
  // `location` are the page as it is at the press (closeLink in home.js).
  const close = () => {
    setClosed(true);
    const plan = closeLink({ linked, historyState: window.history.state, location });
    if (!plan) return;
    if (plan.back) window.history.back();
    else navigate(plan.to, { replace: true });
  };

  // A gist with no file: drop it from the URL, or leave a default opening closed.
  const missing = () => {
    if (linked) navigate(withoutGist(location), { replace: true });
    else setClosed(true);
  };

  // j and k, while the home's panel shows on desktop.
  const moveRef = React.useRef(move);
  // Refs the next render or a listener reads, written after the commit, not during render.
  React.useLayoutEffect(() => {
    pinned.current = shown && shown.byDefault ? shown.id : null;
    if (reading) last.current = reading;
    moveRef.current = move;
  });
  const keys = home && !mobile && visible;
  React.useEffect(() => {
    if (!keys) return undefined;
    const onKey = (event) => {
      const dir = moveKey(event, { dialogOpen: dialogOpen() });
      if (!dir) return;
      event.preventDefault();
      moveRef.current(dir === "next" ? 1 : -1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [keys]);

  // After a move, the selected card comes into view.
  const selectedId = selected ? selected.id : null;
  React.useEffect(() => {
    if (!selectedId || scrollTo.current !== selectedId) return;
    scrollTo.current = null;
    const card = document.querySelector(".app-main .story--open");
    if (!card) return;
    // Clear of the sticky toolbar (one or two rows) as well as the masthead.
    const slot = document.querySelector(".toolbar-slot");
    const style = slot && getComputedStyle(slot);
    if (style && style.position === "sticky") card.style.scrollMarginTop = `${(parseFloat(style.top) || 0) + slot.offsetHeight + 12}px`;
    card.scrollIntoView({ block: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
  }, [selectedId]);

  // From the phone to desktop: the item the reader was on (?item=) opens as ?gist=, replaced.
  // Not a move: the item and its time on screen carry over.
  const wasMobile = React.useRef(mobile);
  React.useEffect(() => {
    const crossed = wasMobile.current && !mobile;
    wasMobile.current = mobile;
    if (!crossed || !home || urlSlug || !urlItem || !shown || shown.byDefault) return;
    if (selected) setOpened({ slug: shown.slug, id: selected.id, from: fromOf ? fromOf(selected) : undefined });
    navigate(withGist(location, shown.slug), { replace: true, scroll: false });
  }, [mobile]); // eslint-disable-line react-hooks/exhaustive-deps

  // The window's width, for the panel's default width on the home.
  const [viewport, setViewport] = React.useState(() => window.innerWidth);
  React.useEffect(() => {
    if (!home) return undefined;
    const read = () => setViewport(window.innerWidth);
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [home]);

  return {
    shown,
    visible,
    /** The panel's width on the home: the reader's stored width, else what the rail and a 760px column leave. */
    width: (stored) => panelWidth(viewport, stored),
    /** For GistPanel, which reads it when the panel mounts. */
    autoFocus: !home || acted,
    selected,
    mark,
    // GistNav's "{n} of {total}", over the items with a gist in the visible list:
    // desktop only (a phone's ?gist= sheet is as before), and none when the open
    // gist has no card in the list.
    pos: home && !mobile && items ? position(items, selectedId) : null,
    open,
    move,
    close,
    /** The item "Show gist" reopens, or null when there is nothing to show (or the panel is open). */
    reopenItem,
    reopen,
    missing,
    /** The ?gist= to keep when a category or search makes the list `nextItems`. */
    afterFilter: (nextItems) => gistAfterFilter({ shown, selectedId: selectedId, nextItems }),
  };
}
