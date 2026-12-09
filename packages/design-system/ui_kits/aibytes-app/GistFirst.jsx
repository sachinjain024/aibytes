/* The gist-first home (AIB-173i) — loaded as text/babel. Three surfaces from
   the Ledger bundle, over the sample edition in data.js and the sample gists
   in gists.js:
   - web:   the framed desktop shell (.redesign.is-framed), one column of cards
            with the selected card's gist open beside it (A3 B2 C3 D1);
   - phone: the reader, one whole gist per screen, with Read | All items tabs (E2 F2);
   - ext:   the popup, opened on the next unread gist (G1 H2).
   ?view=web|phone|ext picks one, &theme=dark the dark palette. The phone and
   the popup render in frames (?frame=phone|ext) so the narrow-window rules
   apply inside them, as on the device. Copy is the agreed copy in
   docs/ux/prototypes/AIB-173i-gist-first/copy.js. Read state lives in page state. */
const G = window.LedgerAiBytesDesignSystem_b1be4f || {};
const { AppHeader, Sidebar, Toolbar, EditionBar, CardGrid, RowList, Card, ListRow, GistPanel, GistView, GistNav, SaveStar, CopyLinkButton,
  ReaderBar, ReaderSlide, ReaderTabs, ReaderEnd, PopupHeader, PopupFooter, PopupGistBar, PopupActionBar } = G;
const GF_DATA = window.LEDGER_DATA;
const GF_GISTS = window.LEDGER_GISTS || {};
const GF_DAY = GF_DATA.order[GF_DATA.order.length - 1];
const GF_ED = GF_DATA.editions[GF_DAY];
const GF_ITEMS = [...GF_ED.items].filter(i => !i.hidden && i.category !== "x").sort((a, b) => (a.rank || 99) - (b.rank || 99));
const GF_PARAMS = new URLSearchParams(location.search);
const GF_SITE = "https://aibytes.io/";
const gistUrl = item => GF_GISTS[item.id] ? `${GF_SITE}gists/${GF_GISTS[item.id].slug}/` : item.url;
const fillCopy = (s, vars) => s.replace(/\{(\w+)\}/g, (w, k) => (vars[k] ?? w) + "");
// Two items read before this visit: the first and third by rank.
const GF_READ0 = { [GF_ITEMS[0].id]: 1, [GF_ITEMS[2].id]: 1 };

function useRead() {
  const [read, setRead] = React.useState(GF_READ0);
  const markRead = id => setRead(r => (r[id] ? r : { ...r, [id]: Date.now() }));
  const markUnread = id => setRead(r => { const next = { ...r }; delete next[id]; return next; });
  return [read, markRead, markUnread];
}
function useSaves() {
  const [saves, setSaves] = React.useState([]);
  return [saves, id => setSaves(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]))];
}

// ---------- web: the framed desktop shell ----------

function GistFirstWeb({ theme: theme0 }) {
  const [theme, setTheme] = React.useState(theme0);
  const [read, markRead, markUnread] = useRead();
  const [saves, toggleSave] = useSaves();
  const [cat, setCat] = React.useState("all");
  const list = cat === "all" ? GF_ITEMS : GF_ITEMS.filter(i => i.category === cat);
  const withGist = list.filter(i => GF_GISTS[i.id]);
  const [selId, setSelId] = React.useState(() => (GF_ITEMS.find(i => !GF_READ0[i.id] && GF_GISTS[i.id]) || GF_ITEMS[0]).id);
  const [open, setOpen] = React.useState(true);
  const [width, setWidth] = React.useState(() => Math.max(560, Math.min(760, innerWidth - 250 - 760 - 48)));
  const at = Math.max(0, withGist.findIndex(i => i.id === selId));
  const item = withGist[at];
  const unread = list.filter(i => !read[i.id]).length;
  const select = id => { if (id !== selId) markRead(selId); setSelId(id); setOpen(true); };
  React.useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  const actions = item && (
    <div className="kit-gf-acts">
      <SaveStar saved={saves.includes(item.id)} onToggle={() => toggleSave(item.id)} />
      <span>{saves.includes(item.id) ? "Saved" : "Save"}</span>
      <CopyLinkButton href={gistUrl(item)} />
      {at < withGist.length - 1 && <button type="button" className="ldg-btn ldg-btn--secondary kit-gf-next" onClick={() => select(withGist[at + 1].id)}>Next <kbd>j</kbd></button>}
    </div>);

  return (
    <div className="app-shell redesign redesign-grid is-framed" data-theme={theme}>
      <AppHeader theme={theme} onToggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))} githubUrl={GF_DATA.githubUrl} onSignIn={() => {}} />
      <Sidebar categories={GF_DATA.categories.map(c => ({ ...c, count: GF_ITEMS.filter(i => i.category === c.key).length }))} count={GF_ITEMS.length}
        active={cat} onCategory={setCat} links={GF_DATA.links} subscribeUrl={GF_DATA.subscribeUrl} onSaved={() => {}} savedCount={saves.length} />
      <main id="main" className="redesign-main" tabIndex={-1}>
        <h1 className="app-sr">aiBytes_ edition, {GF_ED.label}</h1>
        <div className="workspace"><section className="feed">
          <div className="toolbar-slot">
            <Toolbar count={`${list.length} items · ${unread} unread`} query="" onQuery={() => {}} mode="ranked" onMode={() => {}}
              date={<div><EditionBar dateLabel={GF_ED.mid} /></div>} />
          </div>
          <div className="app-main">
            {!open && item && <p className="kit-gf-reopen"><button type="button" className="ldg-btn ldg-btn--secondary" onClick={() => setOpen(true)}>Show gist</button> <span>{item.title}</span></p>}
            <CardGrid>{list.map(i => {
              const gist = GF_GISTS[i.id];
              return <Card key={i.id} item={i} saved={saves.includes(i.id)} onToggleSave={() => toggleSave(i.id)} starPos="visual"
                gistHref={gist ? gistUrl(i) : undefined} onOpenGist={gist ? () => select(i.id) : undefined} open={open && item && i.id === item.id}
                read={!!read[i.id]} onMarkUnread={markUnread} />;
            })}</CardGrid>
            <p className="kit-gf-end">That's the {GF_ED.short} edition.</p>
            <p className="kit-gf-keys">j and k move between items. Esc closes the gist.</p>
          </div>
        </section></div>
      </main>
      {open && item && (
        <GistPanel gist={GF_GISTS[item.id]} pageHref={gistUrl(item)} width={width} onWidthChange={setWidth} openerKey={item.id} autoFocus={false}
          onClose={() => { markRead(item.id); setOpen(false); }}
          nav={<GistNav n={at + 1} total={withGist.length} onPrev={() => select(withGist[at - 1].id)} onNext={() => select(withGist[at + 1].id)} />}>
          <GistView gist={GF_GISTS[item.id]} as="panel" actions={actions} />
        </GistPanel>)}
    </div>);
}

// ---------- phone: the reader ----------

function GistFirstPhone() {
  const [read, markRead, markUnread] = useRead();
  const [saves, toggleSave] = useSaves();
  const [screen, setScreen] = React.useState(GF_PARAMS.get("screen") || "read");
  const first = Math.max(0, GF_ITEMS.findIndex(i => !GF_READ0[i.id]));
  const [cur, setCur] = React.useState(first);
  const scroller = React.useRef(null);
  const total = GF_ITEMS.length;
  const readCount = GF_ITEMS.filter(i => read[i.id]).length;
  const jump = n => requestAnimationFrame(() => {
    const el = scroller.current && scroller.current.children[n];
    if (el) scroller.current.scrollTo({ top: el.offsetTop, behavior: "instant" });
  });
  React.useEffect(() => { if (screen === "read") jump(cur); }, [screen]);
  const onScroll = () => {
    const box = scroller.current;
    let best = 0, dist = Infinity;
    [...box.children].forEach((s, n) => { const d = Math.abs(s.offsetTop - box.scrollTop); if (d < dist) { dist = d; best = n; } });
    if (best !== cur) { if (best > cur && GF_ITEMS[cur]) markRead(GF_ITEMS[cur].id); setCur(best); }
  };
  const go = n => { setCur(n); jump(n); };
  const tabs = <ReaderTabs current={screen} onRead={() => setScreen("read")} onAll={() => setScreen("all")} />;

  if (screen === "all") {
    return (
      <div className="ldg-reader-app">
        <ReaderBar n={cur + 1} total={total} pos={`${GF_ED.mid} · ${total - readCount} unread`} canPrev={false} canNext={false} onPrev={() => {}} onNext={() => {}} />
        <div className="ldg-reader">
          <RowList>{GF_ITEMS.map((i, n) => (
            <ListRow key={i.id} item={i} saved={saves.includes(i.id)} onToggleSave={() => toggleSave(i.id)} starPos="visual"
              gistHref={gistUrl(i)} onOpenGist={() => { setCur(n); setScreen("read"); }} read={!!read[i.id]} onMarkUnread={markUnread} />))}</RowList>
        </div>
        {tabs}
      </div>);
  }
  return (
    <div className="ldg-reader-app">
      <ReaderBar n={Math.min(cur + 1, total)} total={total} pos={cur >= total ? GF_ED.mid : undefined} canNext={cur < total}
        onPrev={() => go(cur - 1)} onNext={() => { markRead(GF_ITEMS[cur].id); go(cur + 1); }} />
      <div className="ldg-reader" ref={scroller} onScroll={onScroll}>
        {GF_ITEMS.map((i, n) => (
          <ReaderSlide key={i.id} item={i} gist={GF_GISTS[i.id]} shareUrl={gistUrl(i)} saved={saves.includes(i.id)} onToggleSave={toggleSave}
            hint={n === first} />))}
        <ReaderEnd date={GF_ED.short} read={readCount} total={total} onList={() => setScreen("all")} onTop={() => go(0)} />
      </div>
      {tabs}
    </div>);
}

// ---------- ext: the popup ----------

function GistFirstPopup({ theme: theme0 }) {
  const [theme, setTheme] = React.useState(theme0);
  const [read, markRead, markUnread] = useRead();
  const [saves, toggleSave] = useSaves();
  const withGist = GF_ITEMS.filter(i => GF_GISTS[i.id]);
  const [at, setAt] = React.useState(() => Math.max(0, withGist.findIndex(i => !GF_READ0[i.id])));
  const [list, setList] = React.useState(GF_PARAMS.get("screen") === "all");
  const item = withGist[at];
  React.useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const show = n => { markRead(item.id); setAt(n); };
  const header = <PopupHeader date={GF_ED.mid} theme={theme} onToggleTheme={() => setTheme(t => (t === "light" ? "dark" : "light"))}
    savedCount={saves.length} onToggleSaved={() => {}} onSignIn={() => {}} />;
  const site = href => <a className="ldg-popup-link" href={href} target="_blank" rel="noreferrer">View on Web</a>;

  if (!list && item) {
    return (
      <div className="ldg-popup">
        {header}
        <PopupGistBar onAll={() => { markRead(item.id); setList(true); }} pos={{ n: at + 1, total: withGist.length }}
          onPrev={() => show(at - 1)} onNext={() => show(at + 1)} />
        <div className="ldg-popup__scroll ldg-popup__gist ldg-prose"><GistView gist={GF_GISTS[item.id]} as="panel" /></div>
        <PopupActionBar saved={saves.includes(item.id)} onToggleSave={() => toggleSave(item.id)} copyHref={gistUrl(item)}>{site(gistUrl(item))}</PopupActionBar>
      </div>);
  }
  const unread = GF_ITEMS.filter(i => !read[i.id]).length;
  return (
    <div className="ldg-popup">
      {header}
      <div className="ldg-popup__scroll">
        <p className="kit-gf-listhead">Today · {unread} unread</p>
        <RowList>{GF_ITEMS.map(i => (
          <ListRow key={i.id} item={i} stacked saved={saves.includes(i.id)} onToggleSave={() => toggleSave(i.id)} starPos="visual"
            read={!!read[i.id]} onMarkUnread={markUnread}
            {...(GF_GISTS[i.id] ? { gistHref: gistUrl(i), onOpenGist: () => { setAt(withGist.indexOf(i)); setList(false); } } : {})} />))}</RowList>
      </div>
      <PopupFooter meta={`${GF_ED.short} · ${GF_ITEMS.length} items`}>{site(GF_SITE)}</PopupFooter>
    </div>);
}

// ---------- the page ----------

function AiBytesGistFirst() {
  const theme = GF_PARAMS.get("theme") === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  const frame = GF_PARAMS.get("frame");
  if (frame === "phone") return <GistFirstPhone />;
  if (frame === "ext") return <GistFirstPopup theme={theme} />;
  const view = GF_PARAMS.get("view") || "web";
  const src = f => `?frame=${f}&theme=${theme}` + (GF_PARAMS.get("screen") ? `&screen=${GF_PARAMS.get("screen")}` : "");
  // On a phone-sized window the reader is the page itself; anywhere wider it sits in a 390px frame.
  if (view === "phone") return innerWidth <= 480 ? <GistFirstPhone /> : (
    <div className="kit-gf-stage"><iframe className="kit-gf-phone" title="aibytes.io on a phone" src={src("phone")} /></div>);
  if (view === "ext") return (
    <div className="kit-gf-stage kit-gf-stage--ext"><iframe className="kit-gf-popup" title="The aiBytes_ popup" src={src("ext")} /></div>);
  return <GistFirstWeb theme={theme} />;
}
window.AiBytesGistFirst = AiBytesGistFirst;
