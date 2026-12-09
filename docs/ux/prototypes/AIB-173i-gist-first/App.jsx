// AIB-173i prototype: a gist-first home. On a wide screen the feed is one
// column of cards with the first item's gist open beside it; on a phone the
// home is the gist itself, one item per screen, swiped up; the Chrome
// extension's popup opens on a gist and shows another item on every open.
// Read items fade, everywhere. Built on the live Ledger components (Card,
// ListRow, GistPanel, GistView, AppHeader, Sidebar, Toolbar, the popup parts)
// over a real published edition (2026-12-08) and its gists, inlined at build.
// The browser chrome, the phone and popup frames, the reader slides and the
// review panel are prototype-local (proto.css).
import React from "react";
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import { AppHeader } from "@ds/components/navigation/AppHeader.jsx";
import { Sidebar } from "@ds/components/navigation/Sidebar.jsx";
import { Toolbar } from "@ds/components/navigation/Toolbar.jsx";
import { EditionBar } from "@ds/components/navigation/EditionBar.jsx";
import { CardGrid, RowList } from "@ds/components/content/Feed.jsx";
import { Card } from "@ds/components/content/Card.jsx";
import { ListRow } from "@ds/components/content/ListRow.jsx";
import { GistPanel } from "@ds/components/content/GistPanel.jsx";
import { GistView } from "@ds/components/content/GistView.jsx";
import { SaveStar } from "@ds/components/content/SaveStar.jsx";
import { ItemImage } from "@ds/components/content/ItemImage.jsx";
import { Wordmark } from "@ds/components/brand/Wordmark.jsx";
import { PopupHeader } from "@ds/components/extension/PopupHeader.jsx";
import { PopupFooter } from "@ds/components/extension/PopupFooter.jsx";
import { PopupActionBar } from "@ds/components/extension/PopupActionBar.jsx";
import { Icon } from "@ds/components/navigation/icons.jsx";
import { SOURCE_NAMES, Signals } from "@ds/components/content/signals.jsx";
import { rankedItems } from "@core/order.js";
import { ReviewPanel, letterFor } from "../_kit/ReviewPanel.jsx";
import { CopyScreen } from "../_kit/CopyScreen.jsx";
import { COPY, t } from "./copy.js";

const D = window.LEDGER_DATA;
const ED = window.PROTO_EDITION;
const GISTS = window.PROTO_GISTS;
const ITEMS = rankedItems(ED.items);
const IDX = Object.fromEntries(ITEMS.map((i, n) => [i.id, n]));
const day = new Date(ED.date + "T12:00:00Z");
const DATE = {
  mid: day.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }),
  short: day.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
};
const USER = { name: "Demo Reader" };

const OPTIONS = {
  sel: {
    label: "Desktop: the selected card",
    choices: { 1: "Tinted, full border", 2: "Accent edge (today)", 3: "Border and a pointer" },
    notes: {
      1: "The selected card fills with the accent tint inside a full accent border. Reads as selected at a glance, with no bar down one side.",
      2: "What an open card shows today: an accent border and a 3px accent edge down its left side.",
      3: "An accent border and a small notch on the right edge, pointing at the gist it opened. Ties the card to the panel.",
    },
  },
  rail: {
    label: "Desktop: the sidebar against the feed",
    choices: { 1: "Recessed rail", 2: "Header and rail as one frame", 3: "Raised rail" },
    notes: {
      1: "The rail sits on a darker tone than the feed, with a firm divider. The feed stays as it is.",
      2: "Header and rail share the darker tone and frame the feed, which sits on its own sheet with a rounded top-left corner, like a desktop app's window.",
      3: "The rail moves onto the card surface (white in light), with a firm divider; the feed stays on the paper tone.",
    },
  },
  read: {
    label: "Read items",
    choices: { 1: "Faded", 2: "Dimmed title and a Read mark", 3: "Faded, with a tick to undo" },
    notes: {
      1: "A read card drops to about 55% opacity and comes back on hover or when selected. Quietest; its summary falls below AA contrast while faded.",
      2: "A read card keeps full contrast: its title turns secondary grey and a small Read mark sits at the bottom right. Easier to read again; less of a fade.",
      3: "A read card fades as in C1, and a small circled tick sits at its bottom right at full strength. Hover or focus it and it says Mark as unread; press it and the card comes back.",
    },
  },
  close: {
    label: "Desktop: after the gist is closed",
    choices: { 1: "One column stays", 2: "Back to the reader's layout" },
    notes: {
      1: "The single column widens to a comfortable reading width and stays centred. Show gist brings the panel back.",
      2: "Closing the panel returns the feed to the grid or list the reader chose last time; the panel opens again on a card click.",
    },
  },
  mcard: {
    label: "Phone: one item on screen",
    choices: { 1: "Short card, full gist on demand", 2: "The whole gist" },
    notes: {
      1: "Each screen fits without scrolling: source, title, lede and the first key points. Read the full gist slides the rest up as a sheet. Swiping stays clean.",
      2: "Each item is its full gist. Scroll to read it; the next item snaps in when its top reaches the screen. More reading, less certain swiping.",
    },
  },
  mlist: {
    label: "Phone: getting to the list",
    choices: { 1: "All items button", 2: "Read | All items tabs" },
    notes: {
      1: "A button at the top right opens the list; ← Reader comes back. The reader gets the whole screen.",
      2: "Two tabs fixed at the bottom, always visible. Easier to discover; costs 56px of every screen.",
    },
  },
  pnext: {
    label: "Popup: which item each open shows",
    choices: { 1: "The next unread, by rank", 2: "Any unread from the top ten" },
    notes: {
      1: "Each open shows the strongest item the reader hasn't seen yet, in the edition's order. Predictable: the popup works down the edition.",
      2: "Each open picks an unseen item from the ten strongest left, at random. Feels fresher; the order is lost.",
    },
  },
  pdepth: {
    label: "Popup: the gist",
    choices: { 1: "Short, full gist on demand", 2: "The whole gist" },
    notes: {
      1: "The lede and the key points fill the popup; Read the full gist shows the rest in place.",
      2: "The full gist scrolls, as the popup's gist view does today (AIB-76n D2).",
    },
  },
};

// Choices the publisher has confirmed: shown as "A1 ✓" and fixed. A3 B2 C3 D1
// confirmed 9 Dec 2026 (C3 was added at the publisher's request: both the fade and a tick).
// E2 F2 G1 H2 confirmed the same day.
const DECIDED = { sel: "3", rail: "2", read: "3", close: "1", mcard: "2", mlist: "2", pnext: "1", pdepth: "2" };
const DEFAULTS = { ...Object.fromEntries(Object.keys(OPTIONS).map(k => [k, "1"])), ...DECIDED };
const GROUPS = { desktop: ["sel", "rail", "read", "close"], phone: ["mcard", "mlist", "read"], popup: ["pnext", "pdepth", "read"], copy: Object.keys(OPTIONS) };

// The hash sets the starting state: #view=phone&theme=dark&mcard=2&panel=0&fresh=1
// (fresh=1 starts with nothing read; readn=4 starts with the first four read; screen=list)
const HASH = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
const DRAFTS_KEY = "aib-173i-copy-drafts";
const READ_KEY = "aib-173i-read";

// ---------- shared ----------

const keyPoints = gist => (gist && gist.sections.find(s => s.key === "key_points")?.points) || [];
const firstUnread = (read, from = 0) => {
  for (let n = 0; n < ITEMS.length; n++) { const i = ITEMS[(from + n) % ITEMS.length]; if (!read[i.id]) return IDX[i.id]; }
  return -1;
};

/** Every outward link is "#" in the prototype; this says where it would go instead. */
function useNote() {
  const [note, setNote] = React.useState(null);
  React.useEffect(() => { if (!note) return; const id = setTimeout(() => setNote(null), 2600); return () => clearTimeout(id); }, [note]);
  const capture = e => {
    const a = e.target.closest("a[target=_blank], a[data-out]");
    if (!a) return;
    e.preventDefault();
    let host = "";
    try { host = new URL(a.href).host; } catch {}
    setNote("Opens " + (host || "the source") + " in a new tab.");
  };
  return [note, setNote, capture];
}
const Note = ({ note }) => note ? <p className="proto-note" role="status">{note}</p> : null;

/** A phone or a popup is its own narrow document, so Ledger's narrow-viewport
 *  rules apply inside it. The page's styles are copied into an iframe and the
 *  view is portalled into its body. */
function Frame({ theme, className, title, children }) {
  const ref = React.useRef(null);
  const [body, setBody] = React.useState(null);
  React.useEffect(() => {
    const doc = ref.current.contentDocument;
    doc.open(); doc.write("<!doctype html><html><head><meta charset=\"utf-8\"></head><body class=\"proto-framebody\"></body></html>"); doc.close();
    document.querySelectorAll("style, link[rel=stylesheet]").forEach(n => doc.head.appendChild(n.cloneNode(true)));
    setBody(doc.body);
  }, []);
  React.useEffect(() => { if (body) body.parentElement.setAttribute("data-theme", theme); }, [body, theme]);
  return <iframe ref={ref} className={className} title={title}>{body && createPortal(children, body)}</iframe>;
}

function Tick() {
  return <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 5.2l2 2L8 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function Chevron({ dir = "down" }) {
  const d = { down: "M4 6l4 4 4-4", up: "M4 10l4-4 4 4", left: "M10 4L6 8l4 4", right: "M6 4l4 4-4 4" }[dir];
  return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function Cross() {
  return <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>;
}

/** How a read item says so: C2 a plain Read mark; C3 a circled tick that undoes it. */
function ReadMark({ opts, id, markUnread }) {
  if (opts.read === "2") return <span className="proto-readmark"><Tick /> {t("web.read")}</span>;
  if (opts.read !== "3") return null;
  const label = t("web.unmark");
  return (
    <button type="button" className="proto-readtick" aria-label={label} data-tip={label} onClick={e => { e.stopPropagation(); markUnread(id); }}>
      <svg width="8" height="8" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 5.3l2 2L8 3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
  );
}

/** Share (the device's share sheet, where the browser has one) and Copy link,
 *  both to the gist's page on aibytes.io. */
const gistUrl = item => GISTS[item.id] ? `https://aibytes.io/gists/${GISTS[item.id].slug}/` : item.url;
function ShareIcon() {
  return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 10V2.5M5 5.2 8 2.2l3 3M3.5 8.5v4.2c0 .5.4.8.8.8h7.4c.4 0 .8-.3.8-.8V8.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function ShareButtons({ item, setNote, share = true }) {
  const copy = () => {
    try { navigator.clipboard.writeText(gistUrl(item)).catch(() => {}); } catch {}
    setNote(t("share.copied"));
  };
  return (
    <span className="proto-share">
      {share && <button type="button" className="ldg-iconbtn" aria-label={t("share.share")} data-tip={t("share.share")} onClick={() => setNote("Opens the device's share sheet: Messages, Mail, WhatsApp, Copy.")}><ShareIcon /></button>}
      <button type="button" className="ldg-iconbtn" aria-label={t("share.copy")} data-tip={t("share.copy")} onClick={copy}><Icon name="link" width="16" height="16" /></button>
    </span>
  );
}

/** Previous and Next in the gist panel's bar, before its close button. The
 *  real GistPanel has no slot for this; the build adds one (an optional prop). */
function PanelNav({ sel, total, select }) {
  const [box, setBox] = React.useState(null);
  React.useLayoutEffect(() => {
    const bar = document.querySelector(".gist-panel-bar");
    if (!bar) return;
    const el = document.createElement("div");
    el.className = "proto-panelnav";
    bar.insertBefore(el, bar.lastElementChild);
    setBox(el);
    return () => el.remove();
  }, []);
  if (!box) return null;
  return createPortal(
    <>
      <span className="proto-panelnav-pos">{t("web.pos", { n: sel + 1, total })}</span>
      <button type="button" className="ldg-iconbtn" aria-label={t("web.prev")} data-tip={t("web.prev") + " (k)"} disabled={sel === 0} onClick={() => select(sel - 1)}><Chevron dir="up" /></button>
      <button type="button" className="ldg-iconbtn" aria-label={t("web.next.label")} data-tip={t("web.next.label") + " (j)"} disabled={sel === total - 1} onClick={() => select(sel + 1)}><Chevron dir="down" /></button>
    </>, box);
}

/** The panel's opening width: wider than Ledger's 460 default, and on a big
 *  screen whatever the 760px column leaves, up to the 760px ceiling. */
const panelStart = () => Math.max(560, Math.min(760, innerWidth - 250 - 760 - 48));

// ---------- desktop ----------

function Desktop({ opts, theme, setTheme, read, markRead, markUnread, saves, toggleSave, user, setUser }) {
  const [cat, setCat] = React.useState("all");
  const [selId, setSelId] = React.useState(() => ITEMS[Math.max(0, HASH.fresh === "1" ? 0 : firstUnread(read))].id);
  const [panel, setPanel] = React.useState(HASH.closed !== "1");
  const [mode, setMode] = React.useState("ranked");
  const [width, setWidth] = React.useState(panelStart);
  const [note, setNote, capture] = useNote();
  const list = cat === "all" ? ITEMS : ITEMS.filter(i => i.category === cat);
  const sel = Math.max(0, list.findIndex(i => i.id === selId));
  const item = list[sel];
  const gist = GISTS[item.id];
  const unread = list.filter(i => !read[i.id]).length;

  // Leaving an item marks it read; so does the reader opening it by hand.
  const select = n => {
    if (n < 0 || n >= list.length) return;
    if (list[n].id !== selId) markRead(selId);
    setSelId(list[n].id);
    setPanel(true);
    requestAnimationFrame(() => document.querySelector(`[data-item="${list[n].id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };
  // A category keeps the open gist when its item is in it; otherwise the panel
  // moves to that category's first unread item (its first item when all are read).
  // A closed panel stays closed.
  const onCategory = key => {
    const next = key === "all" ? ITEMS : ITEMS.filter(i => i.category === key);
    setCat(key);
    if (!next.some(i => i.id === selId)) {
      if (panel) markRead(selId);
      setSelId((next.find(i => !read[i.id] && GISTS[i.id]) || next[0]).id);
    }
    document.querySelector(".redesign-main")?.scrollIntoView({ block: "start" });
  };
  React.useEffect(() => {
    const onKey = e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input, textarea, [contenteditable]")) return;
      if (e.key === "j") { e.preventDefault(); select(sel + 1); }
      if (e.key === "k") { e.preventDefault(); select(sel - 1); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  // The frame paints behind the fixed rail: measure where its right edge is.
  const shell = React.useRef(null);
  React.useLayoutEffect(() => {
    const set = () => { const s = shell.current?.querySelector(".sidebar"); if (s) shell.current.style.setProperty("--proto-rail-w", Math.round(s.getBoundingClientRect().right) + "px"); };
    set(); addEventListener("resize", set);
    return () => removeEventListener("resize", set);
  }, []);

  const categories = D.categories.map(c => ({ ...c, count: ITEMS.filter(i => i.category === c.key).length }));
  const card = (i, n) => {
    const isSel = n === sel;
    const props = { item: i, saved: saves.includes(i.id), onToggleSave: () => toggleSave(i.id), starPos: "visual" };
    if (GISTS[i.id]) Object.assign(props, { gistHref: "#gist", onOpenGist: () => select(n), open: panel && isSel });
    return (
      <div key={i.id} data-item={i.id} className={"proto-item" + (read[i.id] ? " is-read" : "") + (panel && isSel ? " is-sel" : "")}>
        <Card {...props} />
        {read[i.id] && <ReadMark opts={opts} id={i.id} markUnread={markUnread} />}
      </div>
    );
  };
  const actions = (
    <div className="proto-panel-acts">
      <SaveStar saved={saves.includes(item.id)} onToggle={() => toggleSave(item.id)} />
      <span>{t(saves.includes(item.id) ? "web.saved" : "web.save")}</span>
      <ShareButtons item={item} setNote={setNote} share={false} />
      {sel < list.length - 1 && <button className="ldg-btn ldg-btn--secondary proto-next" onClick={() => select(sel + 1)}>{t("web.next")} <kbd>j</kbd></button>}
    </div>
  );

  return (
    <div ref={shell} className={`app-shell redesign redesign-grid proto-web proto-onecol proto-sel-${opts.sel} proto-rail-${opts.rail} proto-read-${opts.read}` + (panel ? " proto-panel-open" : "")}
      data-theme={theme} onClickCapture={capture}>
      <AppHeader theme={theme} onToggleTheme={() => setTheme(x => x === "light" ? "dark" : "light")} githubUrl={D.githubUrl}
        onSignIn={() => setUser(USER)} user={user || undefined} onSignOut={() => setUser(null)} />
      <Sidebar categories={categories} count={ITEMS.length} active={cat} onCategory={onCategory} links={D.links} subscribeUrl={D.subscribeUrl} onSaved={() => {}} savedCount={saves.length} />
      <main id="main" className="redesign-main" tabIndex={-1}>
        <div className="workspace"><section className="feed">
          <h1 className="app-sr">aiBytes_ edition, {DATE.mid}</h1>
          <div className="toolbar-slot">
            <Toolbar count={`${t("web.count", { count: list.length })} · ${t("web.unread", { count: unread })}`} query="" onQuery={() => {}} mode={mode} onMode={setMode}
              date={<EditionBar dateLabel={DATE.mid} />} />
          </div>
          <div className="app-main">
            {!panel && GISTS[item.id] && (
              <p className="proto-reopen"><button className="ldg-btn ldg-btn--secondary" onClick={() => setPanel(true)}>{t("web.reopen")}</button> <span>{item.title}</span></p>
            )}
            <CardGrid>{list.map(card)}</CardGrid>
            <p className="proto-end">{t("web.end", { date: DATE.short })}</p>
            <p className="proto-keys">{t("web.keys")}</p>
          </div>
        </section></div>
      </main>
      {panel && gist && (
        <GistPanel gist={gist} pageHref={"#gist"} width={width} onWidthChange={setWidth} openerKey={item.id} onClose={() => { markRead(item.id); setPanel(false); }}>
          <PanelNav sel={sel} total={list.length} select={select} />
          <GistView gist={gist} as="panel" actions={actions} />
        </GistPanel>
      )}
      <Note note={note} />
    </div>
  );
}

// ---------- phone ----------

function Slide({ item, n, opts, saves, toggleSave, onMore, first, setNote }) {
  const gist = GISTS[item.id];
  const pts = keyPoints(gist).slice(0, 3);
  const save = (
    <span className="m-save">
      <SaveStar saved={saves.includes(item.id)} onToggle={() => toggleSave(item.id)} />
      <span>{t(saves.includes(item.id) ? "m.saved" : "m.save")}</span>
    </span>
  );
  const source = <a className="m-out" href={item.url} target="_blank" rel="noreferrer">{t("m.source", { source: SOURCE_NAMES[item.source] })} <Icon name="arrow" width="14" height="14" /></a>;
  if (opts.mcard === "2") {
    return (
      <article className="m-slide m-slide--full" data-n={n} aria-label={item.title}>
        <div className="m-full ldg-prose">{gist ? <GistView gist={gist} as="panel" /> : <Short item={item} pts={[]} />}</div>
        <div className="m-acts">{save}<ShareButtons item={item} setNote={setNote} />{source}</div>
      </article>
    );
  }
  return (
    <article className="m-slide" data-n={n} aria-label={item.title}>
      <Short item={item} pts={pts} lede={gist?.lede} />
      <div className="m-acts">
        {save}
        <ShareButtons item={item} setNote={setNote} />
        {gist && <button className="ldg-btn ldg-btn--secondary m-more" onClick={() => onMore(item.id)}>{t("m.more")}</button>}
        {source}
      </div>
      {first && <p className="m-hint" aria-hidden="true"><Chevron dir="up" /> {t("m.swipe")}</p>}
    </article>
  );
}

function Short({ item, pts, lede }) {
  return (
    <div className="m-short">
      <div className="m-src"><ItemImage item={item} size={28} className="source-icon" /><span className="m-srcname">{SOURCE_NAMES[item.source]}</span><Signals signals={item.signals} /></div>
      <h2 className="m-title">{item.title}</h2>
      <p className="m-lede">{lede || item.summary}</p>
      {pts.length > 0 && <ul className="m-pts">{pts.map((p, k) => <li key={k}>{p}</li>)}</ul>}
    </div>
  );
}

function Phone({ opts, theme, read, markRead, markUnread, saves, toggleSave }) {
  const [screen, setScreen] = React.useState(HASH.screen || "reader");
  const [cur, setCur] = React.useState(() => Math.max(0, HASH.fresh === "1" ? 0 : firstUnread(read)));
  const [sheet, setSheet] = React.useState(null);
  const [note, setNote, capture] = useNote();
  const scroller = React.useRef(null);
  const curRef = React.useRef(cur);
  const total = ITEMS.length;
  const readCount = ITEMS.filter(i => read[i.id]).length;

  // Start on the first unread item; jump there again when the list sends the reader back.
  const jump = n => requestAnimationFrame(() => {
    const el = scroller.current?.querySelector(`[data-n="${n}"]`);
    if (el) scroller.current.scrollTop = el.offsetTop;
  });
  React.useEffect(() => { if (screen === "reader") jump(curRef.current); }, [screen, opts.mcard]);
  const onScroll = () => {
    const box = scroller.current;
    const slides = box.querySelectorAll("[data-n]");
    let best = 0, dist = Infinity;
    slides.forEach(s => { const d = Math.abs(s.offsetTop - box.scrollTop); if (d < dist) { dist = d; best = +s.dataset.n; } });
    if (best !== curRef.current) { if (best > curRef.current) markRead(ITEMS[curRef.current].id); curRef.current = best; setCur(best); }
  };
  const go = n => { curRef.current = n; setCur(n); setScreen("reader"); };

  const tabs = opts.mlist === "2" && (
    <nav className="m-tabs" aria-label="Views">
      <button aria-pressed={screen === "reader"} onClick={() => setScreen("reader")}>{t("m.tab.read")}</button>
      <button aria-pressed={screen === "list"} onClick={() => setScreen("list")}>{t("m.tab.all")}</button>
    </nav>
  );

  if (screen === "list") {
    return (
      <div className={`m-app proto-read-${opts.read}` + (opts.mlist === "2" ? " m-app--tabs" : "")} onClickCapture={capture}>
        <header className="m-bar">
          {opts.mlist === "1" ? <button className="m-barbtn" onClick={() => setScreen("reader")}>{t("m.list.back")}</button> : <Wordmark variant="compact" />}
          <span className="m-pos">{DATE.mid} · {t("m.list.unread", { count: total - readCount })}</span>
        </header>
        <div className="m-scroll">
          <RowList>{ITEMS.map((i, n) => (
            <div key={i.id} className={"proto-item" + (read[i.id] ? " is-read" : "")}>
              <ListRow item={i} saved={saves.includes(i.id)} onToggleSave={() => toggleSave(i.id)} starPos="visual"
                gistHref="#gist" onOpenGist={() => go(n)} />
              {read[i.id] && <ReadMark opts={opts} id={i.id} markUnread={markUnread} />}
            </div>))}</RowList>
        </div>
        {tabs}
        <Note note={note} />
      </div>
    );
  }

  const sheetGist = sheet && GISTS[sheet];
  return (
    <div className={"m-app" + (opts.mlist === "2" ? " m-app--tabs" : "")} onClickCapture={capture}>
      <header className="m-bar">
        <Wordmark variant="compact" />
        <span className="m-pos">{cur < total ? t("m.count", { n: cur + 1, total }) : DATE.mid}</span>
        <span className="m-nav">
          <button type="button" className="ldg-iconbtn" aria-label={t("m.prev")} disabled={cur === 0} onClick={() => { const n = cur - 1; curRef.current = n; setCur(n); jump(n); }}><Chevron dir="up" /></button>
          <button type="button" className="ldg-iconbtn" aria-label={t("m.next")} disabled={cur >= total} onClick={() => { markRead(ITEMS[cur].id); const n = cur + 1; curRef.current = n; setCur(n); jump(n); }}><Chevron dir="down" /></button>
        </span>
        {opts.mlist === "1" && <button className="m-barbtn" onClick={() => setScreen("list")}><Icon name="list" width="16" height="16" /> {t("m.all")}</button>}
      </header>
      <div className="m-progress" aria-hidden="true"><span style={{ width: `${Math.min(100, (cur + 1) / total * 100)}%` }} /></div>
      <div className={"m-reader" + (opts.mcard === "2" ? " m-reader--full" : "")} ref={scroller} onScroll={onScroll}>
        {ITEMS.map((i, n) => <Slide key={i.id} item={i} n={n} opts={opts} saves={saves} toggleSave={toggleSave} onMore={setSheet} first={n === 0 && readCount === 0} setNote={setNote} />)}
        <section className="m-slide m-slide--end" data-n={total}>
          <h2>{t("m.end.title", { date: DATE.short })}</h2>
          <p>{t("m.end.body", { read: readCount, total })}</p>
          <button className="ldg-btn ldg-btn--primary" onClick={() => setScreen("list")}>{t("m.end.list")}</button>
          <button className="ldg-btn ldg-btn--ghost" onClick={() => { go(0); jump(0); }}>{t("m.end.top")}</button>
        </section>
      </div>
      {sheetGist && (
        <div className="m-sheet" role="dialog" aria-modal="true" aria-label={sheetGist.title}>
          <div className="m-sheet-bar"><button className="m-barbtn" onClick={() => setSheet(null)}><Chevron dir="down" /> {t("m.less")}</button></div>
          <div className="m-sheet-body ldg-prose"><GistView gist={sheetGist} as="panel" /></div>
        </div>
      )}
      {tabs}
      <Note note={note} />
    </div>
  );
}

// ---------- the extension popup ----------

function ExtIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="6" y="6" width="24" height="24" rx="7" fill="#ff7a00" /><rect x="2" y="2" width="24" height="24" rx="7" fill="#fff" />
      <rect x="3.5" y="3.5" width="21" height="21" rx="5.5" fill="#285ed1" /><path transform="translate(3.5 3.5) scale(.656)" d="M18.2 3 7 18.4h7.6L12.8 29 25 13.2h-7.9z" fill="#fff" />
    </svg>
  );
}

function Popup({ opts, theme, setTheme, startAt, read, markRead, markUnread, saves, toggleSave, user, setUser }) {
  const [at, setAt] = React.useState(startAt);
  const [list, setList] = React.useState(startAt < 0);
  const [more, setMore] = React.useState(false);
  const [note, setNote, capture] = useNote();
  const scroll = React.useRef(null);
  const item = at >= 0 ? ITEMS[at] : null;
  const gist = item && GISTS[item.id];
  const unread = ITEMS.filter(i => !read[i.id]).length;
  const show = n => { if (item) markRead(item.id); setAt(n); setList(false); setMore(false); if (scroll.current) scroll.current.scrollTop = 0; };
  const site = <a className="ldg-popup-link" href="https://aibytes.io/" target="_blank" rel="noreferrer">{t("pop.site")}</a>;

  const header = (
    <PopupHeader date={DATE.mid} theme={theme} onToggleTheme={() => setTheme(x => x === "light" ? "dark" : "light")} savedCount={saves.length} onToggleSaved={() => {}}
      user={user} onSignIn={() => setUser(USER)} onSignOut={() => setUser(null)} labels={{ saved: t("pop.savedbtn"), signIn: t("pop.signin") }} />
  );

  if (!list && item) {
    return (
      <div className="ldg-popup proto-popup" onClickCapture={capture}>
        {header}
        <div className="pp-bar">
          <button className="pp-next pp-all" onClick={() => { markRead(item.id); setList(true); }}><Icon name="list" width="16" height="16" /> {t("pop.all")}</button>
          <span className="pp-pos">{t("pop.pos", { n: at + 1, total: ITEMS.length })}</span>
          <button className="pp-icon" aria-label={t("pop.prev")} data-tip={t("pop.prev")} disabled={at === 0} onClick={() => show(at - 1)}><Chevron dir="up" /></button>
          <button className="pp-icon" aria-label={t("pop.nextlabel")} data-tip={t("pop.nextlabel")} disabled={at === ITEMS.length - 1} onClick={() => show(at + 1)}><Chevron dir="down" /></button>
        </div>
        <div className="ldg-popup__scroll ldg-popup__gist ldg-prose" ref={scroll}>
          {opts.pdepth === "2" || more || !gist ? (gist ? <GistView gist={gist} as="panel" /> : <Short item={item} pts={[]} />) : (
            <>
              <Short item={item} pts={keyPoints(gist).slice(0, 3)} lede={gist.lede} />
              <button className="ldg-btn ldg-btn--secondary pp-more" onClick={() => setMore(true)}>{t("pop.more")}</button>
            </>
          )}
        </div>
        <PopupActionBar saved={saves.includes(item.id)} onToggleSave={() => toggleSave(item.id)} labels={{ save: t("pop.save"), saved: t("pop.saved") }}><ShareButtons item={item} setNote={setNote} share={false} />{site}</PopupActionBar>
        <Note note={note} />
      </div>
    );
  }

  return (
    <div className={`ldg-popup proto-popup proto-read-${opts.read}`} onClickCapture={capture}>
      {header}
      <div className="ldg-popup__scroll">
        {unread === 0 && (
          <div className="ldg-popup__empty pp-done">
            <p className="ldg-popup__empty-title">{t("pop.done", { date: DATE.short })}</p>
            <p>{t("pop.done.body")}</p>
          </div>
        )}
        <p className="pp-listhead">{t("pop.list.head", { count: unread })}</p>
        <RowList>{ITEMS.map((i, n) => (
          <div key={i.id} className={"proto-item" + (read[i.id] ? " is-read" : "")}>
            <ListRow item={i} stacked saved={saves.includes(i.id)} onToggleSave={() => toggleSave(i.id)} starPos="visual"
              {...(GISTS[i.id] ? { gistHref: "#gist", onOpenGist: () => show(n) } : {})} />
            {read[i.id] && <ReadMark opts={opts} id={i.id} markUnread={markUnread} />}
          </div>))}</RowList>
      </div>
      <PopupFooter meta={t("pop.foot.meta", { date: DATE.short, count: ITEMS.length })}>{site}</PopupFooter>
      <Note note={note} />
    </div>
  );
}

/** Which item a fresh popup opens on: the next unread by rank (G1), or any unread in the ten strongest left (G2). */
function pickNext(opts, read, last) {
  const unread = ITEMS.filter(i => !read[i.id] && GISTS[i.id]);
  if (!unread.length) return -1;
  if (opts.pnext === "2") return IDX[unread.slice(0, 10)[Math.floor(Math.random() * Math.min(10, unread.length))].id];
  const after = unread.find(i => IDX[i.id] > last);
  return IDX[(after || unread[0]).id];
}

function Extension({ opts, theme, setTheme, read, markRead, markUnread, saves, toggleSave, user, setUser }) {
  const [open, setOpen] = React.useState(true);
  const [opens, setOpens] = React.useState(1);
  const last = React.useRef(-1);
  const [startAt, setStartAt] = React.useState(() => { const n = pickNext(opts, read, -1); last.current = n; return n; });
  // A click on the toolbar icon opens a fresh popup on a new item; a click while it's open closes it, as Chrome does.
  const toggle = () => {
    if (open) { setOpen(false); return; }
    const n = pickNext(opts, read, last.current);
    last.current = n;
    setStartAt(n); setOpens(x => x + 1); setOpen(true);
  };
  return (
    <div className="proto-ext">
      <div className="proto-chrome" role="presentation">
        <span className="proto-chrome-nav" aria-hidden="true">← → ↻</span>
        <div className="proto-omni">news.ycombinator.com</div>
        <button className={"proto-chrome-btn" + (open ? " is-on" : "")} aria-label="aiBytes_" aria-expanded={open} onClick={toggle}><ExtIcon /></button>
        <span className="proto-chrome-avatar" aria-hidden="true">D</span>
      </div>
      <div className="proto-elsewhere">
        <p>Any website. Click the <ExtIcon size={14} /> icon in the toolbar: each new popup opens on another item.</p>
        {Array.from({ length: 10 }, (_, i) => <span key={i} className="proto-ghostline" style={{ width: `${55 + (i * 17) % 40}%` }} />)}
      </div>
      {open && (
        <div className="proto-popup-anchor">
          <Frame theme={theme} className="proto-popup-frame" title="aiBytes_ popup">
            <Popup key={opens} opts={opts} theme={theme} setTheme={setTheme} startAt={startAt} read={read} markRead={markRead} markUnread={markUnread} saves={saves} toggleSave={toggleSave} user={user} setUser={setUser} />
          </Frame>
        </div>
      )}
    </div>
  );
}

// ---------- the prototype ----------

function Proto() {
  const [opts, setOpts] = React.useState(() => ({ ...DEFAULTS, ...Object.fromEntries(Object.keys(OPTIONS).filter(k => HASH[k]).map(k => [k, HASH[k]])), ...DECIDED }));
  const [view, setView] = React.useState(HASH.view || "desktop");
  const [theme, setTheme] = React.useState(() => HASH.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  const [user, setUser] = React.useState(HASH.user === "1" ? USER : null);
  const [saves, setSaves] = React.useState([]);
  const toggleSave = id => setSaves(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  // Read items, kept in this browser as the real thing would be: { id: when }.
  const [read, setRead] = React.useState(() => {
    if (HASH.readn) return Object.fromEntries(ITEMS.slice(0, +HASH.readn).map(i => [i.id, 1]));
    if (HASH.fresh === "1") return {}; try { return JSON.parse(localStorage.getItem(READ_KEY)) || {}; } catch { return {}; } });
  const markRead = id => setRead(r => { if (r[id]) return r; const next = { ...r, [id]: Date.now() }; try { localStorage.setItem(READ_KEY, JSON.stringify(next)); } catch {} return next; });
  const markUnread = id => setRead(r => { const next = { ...r }; delete next[id]; try { localStorage.setItem(READ_KEY, JSON.stringify(next)); } catch {} return next; });
  const resetRead = () => { setRead({}); try { localStorage.removeItem(READ_KEY); } catch {} };
  const [drafts, setDraftsState] = React.useState(() => { try { return JSON.parse(localStorage.getItem(DRAFTS_KEY)) || {}; } catch { return {}; } });
  const setDrafts = d => { setDraftsState(d); try { localStorage.setItem(DRAFTS_KEY, JSON.stringify(d)); } catch {} };
  COPY.setDrafts(drafts);
  React.useEffect(() => { document.documentElement.setAttribute("data-theme", theme); }, [theme]);
  const [resetKey, setResetKey] = React.useState(0);
  const shared = { opts, theme, setTheme, read, markRead, markUnread, saves, toggleSave, user, setUser };

  return (
    <div className={"proto-root proto-view-" + view} data-theme={theme}>
      {view === "desktop" && <Desktop key={resetKey} {...shared} />}
      {view === "phone" && (
        <div className="proto-stage">
          <Frame theme={theme} className="proto-phone" title="aibytes.io on a phone">
            <Phone key={resetKey + opts.mcard + opts.mlist} {...shared} />
          </Frame>
        </div>
      )}
      {view === "popup" && <Extension key={resetKey + opts.pnext} {...shared} />}
      {view === "copy" && <CopyScreen title="AIB-173i" rows={COPY.rows} drafts={drafts} setDrafts={setDrafts} opts={opts} letterOf={letterFor(OPTIONS)} />}
      <ReviewPanel title="AIB-173i" options={OPTIONS} groups={GROUPS} decided={DECIDED} opts={opts} setOpt={(k, v) => setOpts(o => ({ ...o, [k]: v }))}
        views={[["desktop", "Desktop"], ["phone", "Phone"], ["popup", "Extension"], ["copy", "Copy"]]} view={view} go={setView}
        startOpen={HASH.panel !== "0" && innerWidth > 900}>
        <div className="kit-foot">
          <span>{Object.keys(read).length} of {ITEMS.length} read</span>
          <button className="ldg-btn ldg-btn--ghost" onClick={() => { resetRead(); setResetKey(k => k + 1); }}>Mark all unread</button>
        </div>
        <div className="kit-foot">
          <span>Theme</span>
          <button className="ldg-btn ldg-btn--ghost" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? "Dark" : "Light"}</button>
        </div>
      </ReviewPanel>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<Proto />);
