// The live preview of each Ledger component in the Design System Artifact.
// `jsx` is the body of a module that ends by rendering into #root; build.mjs
// compiles it to a plain script, so the preview needs no Babel at view time.
// The frame has already loaded tokens.css, bundle.css, React and the bundle,
// and sets the theme on <html>, so a preview renders each component once.

// Sample items and shared setup, prepended to every preview.
export const PRELUDE = `
const L = window.LedgerAiBytesDesignSystem_b1be4f;
const noop = () => {};
const chatcut = { id: "ph-chatcut", title: "ChatCut", summary: "AI video editor inside ChatGPT with a real timeline and XML export.", url: "#", source: "producthunt", source_url: "#", category: "launches", tags: ["Video", "Dev Tool"], signals: { upvotes: 776, comments: 42 } };
const officecli = { id: "gh-officecli", title: "OfficeCLI", summary: "Create and edit Word, Excel, and PowerPoint files from the command line.", url: "#", source: "github", source_url: "#", category: "repos", tags: ["CLI", "Open Source"], signals: { stars_gained: 6400 }, meta: { language: "Python" } };
const hn = { id: "hn-cc", title: "Claude Code sends 33k tokens before you type anything, and other context-window surprises", summary: "A measured look at what a coding agent actually sends per request.", url: "#", source: "hackernews", source_url: "#", category: "hn", tags: ["Claude Code"], signals: { points: 699, comments: 412 } };
const tc = { id: "tc-apple", title: "Apple holds talks with OpenAI over a revamped Siri", summary: "The deal would put a long-context model behind Siri as soon as next spring.", url: "#", source: "techcrunch", source_url: "#", category: "news", tags: ["Apple", "OpenAI"] };
const items = [chatcut, officecli, hn, tc];
const editions = [{ date: "2026-08-27", label: "Wed, Aug 27", count: 16 }, { date: "2026-08-26", label: "Tue, Aug 26", count: 8 }, { date: "2026-08-25", label: "Mon, Aug 25", count: 11 }, { date: "2026-08-22", label: "Fri, Aug 22", count: 9 }];
const categories = [{ key: "launches", label: "New Products", count: 4 }, { key: "repos", label: "Trending Dev Projects", count: 4 }, { key: "news", label: "AI News", count: 3 }, { key: "hn", label: "HN Threads", count: 4 }];
const tagGroups = [{ name: "What it is", tags: ["Open Source", "Dev Tool", "CLI", "SDK"].map(name => ({ name })) }, { name: "Domain", tags: ["LLM", "Agents", "RAG", "Inference"].map(name => ({ name })) }];
const sources = [{ key: "producthunt", label: "Product Hunt" }, { key: "hackernews", label: "Hacker News" }, { key: "github", label: "GitHub" }, { key: "techcrunch", label: "TechCrunch" }];
const Label = ({ children }) => <span className="pv-label">{children}</span>;
const render = (node) => ReactDOM.createRoot(document.getElementById("root")).render(node);
`;

// Page chrome for every preview: the app's ground, and the label style.
export const BASE_CSS = `body{margin:0;padding:16px;background:var(--bg);color:var(--text);font-family:var(--font-body)}
#root{display:flex;flex-direction:column;gap:12px}
.pv-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.pv-label{display:block;font-size:12px;line-height:16px;color:var(--text-2)}
.pv-static .masthead,.pv-static .ldg-banner--sticky{position:static}
.pv-static .sidebar{position:static;transform:none;height:auto;width:auto;min-width:0;max-width:none;border-right:0;padding-top:16px}
.pv-static .redesign-filters,.pv-static .ldg-cal,.pv-static .ldg-menu__panel{position:static;transform:none;max-height:none;margin:0}`;

export const PREVIEWS = {
  Wordmark: { group: "Brand", height: 96, jsx: `
render(<div className="pv-row"><L.Wordmark variant="full" /><L.Wordmark variant="compact" /><L.Wordmark variant="icon" /></div>);` },

  BrandIcon: { group: "Brand", height: 230, jsx: `
render(<>
  <div className="pv-row">{[16, 20, 32, 48, 128].map(size => <L.BrandIcon key={size} size={size} />)}</div>
  <Label>Small (S2: no outline) under 48px, raised from 48px. Fixed colours in both themes. The favicons and extension PNGs come from the same source.</Label>
</>);` },

  SourceMark: { group: "Brand", height: 110, jsx: `
render(<>
  <div className="pv-row">{sources.map(s => <L.SourceMark key={s.key} source={s.key} />)}{sources.map(s => <L.SourceMark key={s.key + "24"} source={s.key} size={24} />)}</div>
  <Label>40px in the card image slot, 24px in list rows. The HN tile uses --hot; the Octocat uses --text.</Label>
</>);` },

  Card: { group: "Content", height: 420, width: 1000, jsx: `
function Demo() {
  const [saved, setSaved] = React.useState(["ph-chatcut"]);
  const toggle = (id) => setSaved(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  return <>
    <L.CardGrid>
      <L.Card item={chatcut} topToday saved={saved.includes(chatcut.id)} onToggleSave={toggle} starPos="visual" />
      <L.Card item={officecli} saved={saved.includes(officecli.id)} onToggleSave={toggle} starPos="visual" />
      <L.Card item={hn} front saved={saved.includes(hn.id)} onToggleSave={toggle} starPos="visual" />
      <L.Card item={tc} />
    </L.CardGrid>
    <Label>Top today (ChatCut), saved and unsaved stars under the source icon, and a card without onToggleSave (no star). Hover lifts the card; the ⋮ menu opens "Open in".</Label>
  </>;
}
render(<Demo />);` },

  ListRow: { group: "Content", height: 330, width: 900, jsx: `
function Demo() {
  const [saved, setSaved] = React.useState(["gh-officecli"]);
  const toggle = (id) => setSaved(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  return <L.RowList>{items.map(i => <L.ListRow key={i.id} item={i} saved={saved.includes(i.id)} onToggleSave={toggle} starPos="visual" />)}</L.RowList>;
}
render(<Demo />);` },

  CardGrid: { group: "Content", height: 260, width: 1100, jsx: `
render(<L.CardGrid>{[chatcut, officecli, hn].map(i => <L.Card key={i.id} item={i} />)}</L.CardGrid>);` },

  RowList: { group: "Content", height: 250, width: 900, jsx: `
render(<L.RowList>{[chatcut, officecli, tc].map(i => <L.ListRow key={i.id} item={i} />)}</L.RowList>);` },

  StatusMessage: { group: "Content", height: 150, jsx: `
render(<>
  <L.StatusMessage role="status">Loading the edition...</L.StatusMessage>
  <L.StatusMessage role="alert">Could not load the edition.</L.StatusMessage>
</>);` },

  SectionHeading: { group: "Content", height: 90, jsx: `
render(<><L.SectionHeading name="Trending Dev Projects" count={4} /><Label>Grouped order only; the ranked feed has no headings.</Label></>);` },

  EmptyState: { group: "Content", height: 300, width: 800, jsx: `
render(<>
  <L.EmptyState category="Trending Dev Projects" prevLabel="Aug 25" prevCount={3} onPrev={noop} />
  <L.EmptyState category="items tagged Agents" onClear={noop} />
  <L.EmptyState query="quantum toaster" onClearQuery={noop} />
</>);` },

  EndCard: { group: "Content", height: 180, width: 800, jsx: `
render(<L.EndCard dateLabel="Aug 27" prevLabel="Aug 26" onPrev={noop} />);` },

  SaveStar: { group: "Content", height: 90, jsx: `
function Demo() {
  const [a, setA] = React.useState(false);
  const [b, setB] = React.useState(true);
  return <div className="pv-row"><L.SaveStar saved={a} onToggle={() => setA(v => !v)} /><L.SaveStar saved={b} onToggle={() => setB(v => !v)} /><Label>Outline at rest, --save fill when saved. Click to toggle.</Label></div>;
}
render(<Demo />);` },

  ReadTick: { group: "Content", height: 260, width: 900, jsx: `
function Demo() {
  const [read, setRead] = React.useState({ [officecli.id]: 1 });
  const unread = (id) => setRead(r => { const n = { ...r }; delete n[id]; return n; });
  return <>
    <L.CardGrid>
      <L.Card item={chatcut} gistHref="#" onOpenGist={noop} open />
      <L.Card item={officecli} read={!!read[officecli.id]} onMarkUnread={unread} />
    </L.CardGrid>
    <Label>Left: the open card (A3), an accent border and a notch pointing at the gist. Right: a read card, faded, with the tick; press it to mark the card unread.</Label>
  </>;
}
render(<Demo />);` },

  SaveBanner: { group: "Content", height: 170, width: 1000, jsx: `
render(<div className="pv-static">
  <L.SaveBanner onSignIn={noop} />
  <Label>As the app shows it: signed out with a save, not dismissible. With sticky it sits under the AppHeader, over the Sidebar.</Label>
</div>);` },

  GistView: { group: "Content", height: 760, width: 520, jsx: `
const asOf = "2026-08-27T08:04:10Z";
const gist = { schema_version: 1, slug: "gh-officecli", kind: "repo", source: "github", category: "repos", title: "OfficeCLI", url: "#", source_url: "#",
  tags: [], image: { type: "none" }, depth: "full",
  lede: "OfficeCLI creates and edits Word, Excel and PowerPoint files from the command line, aimed at scripts and agents that need to produce real documents.",
  sections: [
    { key: "key_points", points: ["One command per action: add a slide, fill a table, replace text by style.", "Reads and writes the standard file formats directly; Office does not need to be installed.", "Ships a JSON mode so an agent can inspect a document before changing it."] },
    { key: "try_it", command: "pip install officecli && officecli docx new report.docx" },
    { key: "whats_open", points: [{ text: "Chart support in PowerPoint is the most requested feature.", url: "#" }, { text: "Several reports of formulas being dropped when a sheet is rewritten." }] },
  ],
  stats: { stars: 18200, stars_gained: 6400, forks: 640, language: "Python", license: "MIT", created_on: "2026-06-12", contributors: 41, open_issues: 73 }, stats_as_of: asOf,
  links: [{ role: "destination", title: "OfficeCLI repository", url: "https://github.com/example/officecli" }],
  appearances: [{ item_id: "gh-officecli-2026-08-27", edition_date: "2026-08-27" }, { item_id: "gh-officecli-issue-9", issue_slug: "issue-9" }],
  created_at: asOf, updated_at: asOf };
render(<>
  <L.GistView gist={gist} as="panel" actions={<div className="gist-sec"><L.SaveStar saved={false} onToggle={noop} /></div>} />
  <Label>The one view the panel and the page both render. A repo gist: image or source mark before the title, the stats grid with its date, sections, then the source button. Hacker News, Product Hunt and news gists differ only in their sections and stats.</Label>
</>);` },

  GistPanel: { group: "Content", height: 640, width: 900, jsx: `
const asOf = "2026-08-27T08:04:10Z";
const gist = { schema_version: 1, slug: "ph-chatcut", kind: "launch", source: "producthunt", category: "launches", title: "ChatCut", url: "#", source_url: "#",
  tags: [], image: { type: "none" }, depth: "full",
  lede: "ChatCut is a video editor that runs inside ChatGPT: you describe the cut, it edits on a real timeline, and the project exports as XML for a desktop editor.",
  sections: [
    { key: "key_points", points: ["Edits are made on a visible timeline, so each change can be checked and undone.", "Exports XML that opens in Premiere and Final Cut.", "Works on footage you upload; it does not generate video."] },
    { key: "who_its_for", text: "People who cut interviews, demos and social clips and want a first assembly without learning an editor." },
    { key: "pricing", text: "Free for exports up to 720p; a paid plan removes the limit." },
  ],
  stats: { upvotes: 776, comments: 42 }, stats_as_of: asOf,
  links: [{ role: "destination", title: "chatcut.io", url: "https://chatcut.io" }, { role: "discussion", title: "ChatCut", url: "https://www.producthunt.com/products/chatcut" }],
  appearances: [{ item_id: "ph-chatcut-2026-08-27", edition_date: "2026-08-27" }],
  created_at: asOf, updated_at: asOf };
function Demo() {
  const [width, setWidth] = React.useState(460);
  const [n, setN] = React.useState(4);
  return <>
    <L.GistPanel gist={gist} pageHref="#" width={width} onWidthChange={setWidth} onClose={noop} autoFocus={false}
      nav={<L.GistNav n={n} total={33} onPrev={() => setN(n - 1)} onNext={() => setN(n + 1)} />}>
      <L.GistView gist={gist} as="panel" />
    </L.GistPanel>
    <Label>Fixed to the right edge: drag its left edge, or focus it and use the arrow keys. Escape closes it. The bar's nav (GistNav) sits between the page link and the close button. Width: {width}px.</Label>
  </>;
}
render(<Demo />);` },

  GistNav: { group: "Content", height: 120, width: 520, jsx: `
function Demo() {
  const [n, setN] = React.useState(1);
  return <>
    <div className="pv-row"><L.GistNav n={n} total={33} onPrev={() => setN(n - 1)} onNext={() => setN(n + 1)} /><L.GistNav n={33} total={33} onPrev={noop} onNext={noop} /></div>
    <Label>The position and up and down, for GistPanel's nav. Up is disabled on the first item, down on the last.</Label>
  </>;
}
render(<Demo />);` },

  CopyLinkButton: { group: "Content", height: 110, width: 520, jsx: `
render(<>
  <div className="pv-row"><L.CopyLinkButton href="https://aibytes.io/gists/ph-chatcut/" /></div>
  <Label>Copies the link; "Link copied" shows for two seconds in a polite live region. If the clipboard is refused, the link shows in a read-only field, selected.</Label>
</>);` },

  ShareButton: { group: "Content", height: 110, width: 520, jsx: `
render(<>
  <div className="pv-row"><L.ShareButton title="ChatCut" url="https://aibytes.io/gists/ph-chatcut/" /><L.CopyLinkButton href="https://aibytes.io/gists/ph-chatcut/" /></div>
  <Label>Opens the device's share sheet. Where the browser has none (most desktop browsers) nothing is drawn, so only Copy link shows here.</Label>
</>);` },

  ReactionBar: { group: "Content", height: 120, width: 520, jsx: `
function Demo() {
  const [mine, setMine] = React.useState(["🎉"]);
  const toggle = (e) => setMine(m => m.includes(e) ? m.filter(x => x !== e) : [...m, e]);
  return <>
    <L.ReactionBar counts={{ "👍": 12, "🎉": 3, "🚀": 1200 }} mine={mine} onToggle={toggle} />
    <Label>Counts show above zero and include your own press. Pressed ones are outlined. Click to toggle.</Label>
  </>;
}
render(<Demo />);` },

  SavedNote: { group: "Content", height: 90, jsx: `
render(<>
  <L.SavedNote />
  <Label>Under the save control, right after a save.</Label>
</>);` },

  Dialog: { group: "Content", height: 420, width: 1000, jsx: `
render(<L.Dialog labelledBy="pv-dialog-h" onClose={noop}>
  <h2 id="pv-dialog-h" className="ldg-dialog__title">You're successfully signed in.</h2>
  <p>Get the best of AI in your inbox every Monday</p>
  <div className="ldg-dialog__actions ldg-dialog__actions--one">
    <L.Button variant="primary" data-autofocus>Subscribe</L.Button>
  </div>
</L.Dialog>);` },

  CardMenu: { group: "Content", height: 210, jsx: `
render(<>
  <div className="pv-row" style={{ justifyContent: "flex-start" }}><span style={{ position: "relative" }}><L.CardMenu item={chatcut} up={false} /></span><Label>The ⋮ on every card and row. Click it: "Open in" ChatGPT, Claude or Gemini.</Label></div>
</>);` },

  ItemImage: { group: "Content", height: 110, jsx: `
render(<>
  <div className="pv-row">{items.map(i => <L.ItemImage key={i.id} item={i} size={40} className="source-icon" />)}{items.map(i => <L.ItemImage key={i.id + "s"} item={i} size={24} className="source-icon" />)}</div>
  <Label>No image on these items, so each slot falls back to its source mark.</Label>
</>);` },

  Tag: { group: "Content", height: 80, jsx: `
render(<div className="pv-row"><L.Tag>Agents</L.Tag><L.Tag>Open Source</L.Tag><L.Tag>Dev Tool</L.Tag></div>);` },

  Signals: { group: "Content", height: 90, jsx: `
render(<div className="pv-row"><L.Signals signals={{ upvotes: 776, comments: 42 }} /><L.Signals signals={{ stars_gained: 6400 }} /><L.Signals signals={{ points: 699, comments: 412 }} /></div>);` },

  LangDot: { group: "Content", height: 80, jsx: `
render(<div className="pv-row">{["Python", "TypeScript", "Rust", "Go", "C++", "Shell", "Jupyter Notebook", "Haskell"].map(l => <span key={l} className="pv-row" style={{ gap: 6 }}><L.LangDot language={l} /><Label>{l}</Label></span>)}</div>);` },

  Button: { group: "Forms", height: 220, jsx: `
render(<>
  <div className="pv-row"><L.Button variant="primary">Subscribe</L.Button><L.Button variant="secondary">Sign in</L.Button><L.Button variant="ghost">Notify me</L.Button><L.Button variant="google">Sign in with Google</L.Button></div>
  <div className="pv-row"><L.Button variant="primary" disabled>Subscribe</L.Button><L.Button variant="secondary" disabled>Sign in</L.Button></div>
  <div className="pv-row" style={{ width: 360 }}><L.Button variant="google" size="lg">Sign in with Google</L.Button></div>
  <Label>size="lg": the one sign-in on a page, 48px, up to 360px wide.</Label>
</>);` },

  Input: { group: "Forms", height: 90, jsx: `
render(<div className="pv-row"><L.Input type="email" placeholder="you@example.dev" aria-label="Email" /><L.Button variant="secondary">Subscribe</L.Button></div>);` },

  AppHeader: { group: "Navigation", height: 200, width: 1100, jsx: `
const theme = document.documentElement.dataset.theme || "light";
render(<div className="pv-static">
  <L.AppHeader theme={theme} onToggleTheme={noop} onMenu={noop} githubUrl="#" onSignIn={noop} />
  <Label>Signed out: Sign in after the theme toggle. The menu button shows on phones only.</Label>
  <L.AppHeader theme={theme} onToggleTheme={noop} onMenu={noop} githubUrl="#" user={{ name: "Ada Lovelace" }} onSignOut={noop} onSaved={noop} />
  <Label>Signed in: the avatar, with the initial when there is no photo. Click it for the account menu.</Label>
</div>);` },

  AccountMenuPanel: { group: "Navigation", height: 180, jsx: `
render(<div className="pv-static" style={{ width: 220 }}><L.AccountMenuPanel user={{ name: "Ada Lovelace" }} onSaved={noop} onSignOut={noop} /></div>);` },

  Toolbar: { group: "Navigation", height: 150, width: 1100, jsx: `
render(<div className="pv-static">
  <L.Toolbar count="32 items" query="" onQuery={noop} filterCount={0} onFilters={noop} mode="ranked" onMode={noop} view="grid" onView={noop} date={<L.EditionBar dateLabel="Wed, Aug 27" onDateClick={noop} />} />
  <L.Toolbar count="4 items" query="agents" onQuery={noop} filterCount={3} onFilters={noop} mode="grouped" onMode={noop} view="list" onView={noop} date={<L.EditionBar dateLabel="Wed, Aug 27" onDateClick={noop} />} />
</div>);` },

  EditionBar: { group: "Navigation", height: 150, width: 900, jsx: `
render(<div className="pv-static">
  <L.EditionBar dateLabel="Wed, Aug 27" onDateClick={noop} />
  <Label>Compact, as the Toolbar's date picker (default).</Label>
  <L.EditionBar dateLabel="Wed, Aug 27, 2026" itemCount={39} updatedAgo="4h ago" prevLabel="Aug 26" onPrev={noop} compact={false} arrows />
  <Label>The full bar, for a page that leads with the date.</Label>
</div>);` },

  CalendarPopover: { group: "Navigation", height: 380, jsx: `
render(<div className="pv-static" style={{ width: 320 }}><L.CalendarPopover editions={editions} currentDate="2026-08-27" onSelect={noop} /></div>);` },

  FilterPanel: { group: "Navigation", height: 540, jsx: `
function Demo() {
  const [filters, setFilters] = React.useState({ category: "all", tags: ["Agents"], sources: ["github"], query: "" });
  return <div className="pv-static" style={{ width: 340 }}><L.FilterPanel groups={tagGroups} filters={filters} onChange={setFilters} sources={sources} /></div>;
}
render(<Demo />);` },

  ActiveFilters: { group: "Navigation", height: 90, width: 900, jsx: `
function Demo() {
  const [filters, setFilters] = React.useState({ category: "all", tags: ["Agents", "Open Source"], sources: ["github"], query: "" });
  return <><L.ActiveFilters filters={filters} onChange={setFilters} />{!filters.tags.length && !filters.sources.length && <Label>Nothing selected: ActiveFilters renders nothing.</Label>}</>;
}
render(<Demo />);` },

  Sidebar: { group: "Navigation", height: 640, width: 320, jsx: `
const links = [{ label: "X", href: "#" }, { label: "Suggest a link", href: "#" }, { label: "Advertise", href: "#" }, { label: "Chrome Extension (soon)" }];
render(<div className="pv-static"><L.Sidebar categories={categories} count={15} active="repos" links={links} subscribeUrl="#" onSaved={noop} savedCount={3} /></div>);` },

  ExtensionPromo: { group: "Extension", height: 220, width: 300, jsx: `
render(<div className="pv-row" style={{ alignItems: "flex-start" }}><div style={{ width: 220 }}><L.ExtensionPromo href="#" onDismiss={noop} /></div>
  <Label>The install box, for Sidebar's promo: first in the rail's footer.</Label></div>);` },

  AccountMenu: { group: "Navigation", height: 260, jsx: `
render(<div className="pv-static" style={{ display: "flex", justifyContent: "flex-end", width: 260, paddingBottom: 190 }}>
  <L.AccountMenu user={{ name: "Ada Lovelace", email: "ada@example.com" }} onSignOut={noop} />
</div>);
setTimeout(() => document.querySelector(".account")?.click(), 50);` },

  // The Chrome extension (AIB-76n). The popup's frame is .ldg-popup, 400px wide.
  ExtensionIcon: { group: "Extension", height: 90, jsx: `
render(<div className="pv-row">
  {[16, 20, 32, 48].map(size => <L.ExtensionIcon key={size} size={size} />)}
  <Label>BrandIcon as the toolbar shows it, the same in both themes. Chrome's PNGs are in assets/extension/.</Label>
</div>);` },

  PopupHeader: { group: "Extension", height: 260, width: 440, jsx: `
render(<div style={{ width: 400, display: "flex", flexDirection: "column", gap: 12 }}>
  <L.PopupHeader date="Wed, Aug 27" savedCount={3} onToggleSaved={noop} onSignIn={noop} />
  <Label>Signed out: the saved toggle (star and count), then Sign in.</Label>
  <L.PopupHeader date="Wed, Aug 27" savedCount={3} savedActive onToggleSaved={noop} user={{ name: "Ada Lovelace", email: "ada@example.com" }} onSignOut={noop} />
  <Label>Saved showing, signed in: the toggle is pressed; the avatar opens aibytes.io's account menu.</Label>
</div>);` },

  PopupFooter: { group: "Extension", height: 90, width: 440, jsx: `
render(<div style={{ width: 400 }}><L.PopupFooter meta="Aug 27 · 28 items"><a className="ldg-popup-link" href="#">View on Web →</a></L.PopupFooter></div>);` },

  PopupGistBar: { group: "Extension", height: 170, width: 440, jsx: `
function Demo() {
  const [n, setN] = React.useState(3);
  return <div style={{ width: 400, display: "flex", flexDirection: "column", gap: 12 }}>
    <L.PopupGistBar onAll={noop} pos={{ n, total: 33 }} onPrev={() => setN(n - 1)} onNext={() => setN(n + 1)} />
    <Label>All items mode (AIB-173i): the popup opened on a gist by itself. Below, back mode, for a gist opened from Saved.</Label>
    <L.PopupGistBar backLabel="← Saved" onBack={noop} />
  </div>;
}
render(<Demo />);` },

  PopupActionBar: { group: "Extension", height: 150, width: 440, jsx: `
function Demo() {
  const [saved, setSaved] = React.useState(false);
  return <div style={{ width: 400 }}><L.PopupActionBar saved={saved} onToggleSave={() => setSaved(s => !s)} copyHref="https://aibytes.io/gists/ph-chatcut/"><a className="ldg-popup-link" href="#">View on Web →</a></L.PopupActionBar></div>;
}
render(<><Demo /><Label>The star toggles Save and Saved; copyHref adds Copy link before View on Web.</Label></>);` },

  OnboardingStep: { group: "Extension", height: 420, width: 660, jsx: `
render(<div className="pv-row" style={{ flexDirection: "column", alignItems: "stretch", width: 620 }}>
  <L.OnboardingStep n={2} total={2} optional title="Sign in to save & bookmark items">
    <p>Items you bookmark will be stored in your account and accessible across devices.</p>
    <div className="ldg-onb-signin"><L.Button variant="google" size="lg">Sign in with Google</L.Button>
      <label className="ldg-onb-check"><input type="checkbox" defaultChecked /> Also subscribe me to the weekly newsletter</label>
      <button type="button" className="ldg-onb-skip">Skip for now</button></div>
  </L.OnboardingStep>
  <L.OnboardingStep n={1} done title="Pin aiBytes_ to your toolbar">
    <L.OnboardingStatus>Pinned. Select <L.ExtensionIcon size={16} /> in the toolbar any time.</L.OnboardingStatus>
  </L.OnboardingStep>
</div>);` },

  OnboardingStatus: { group: "Extension", height: 90, width: 660, jsx: `
render(<div className="ldg-onb-step" style={{ width: 580 }}><L.OnboardingStatus>Signed in as Ada Lovelace. The extension is signed in too.</L.OnboardingStatus></div>);` },

  PinAnimation: { group: "Extension", height: 470, width: 660, jsx: `
const captions = ["Look at the top right of Chrome", "Select the puzzle icon", "Find aiBytes_ in the list", "Select the pin", "aiBytes_ is in your toolbar"];
render(<div style={{ width: 580, display: "flex", flexDirection: "column", gap: 12 }}>
  <L.PinAnimation captions={captions} />
  <Label>Loops every 1.1s. Below, with reduced motion: the last frame and the five captions.</Label>
  <L.PinAnimation captions={captions} reducedMotion />
</div>);` },

  ReaderBar: { group: "Reader", height: 140, width: 420, jsx: `
function Demo() {
  const [n, setN] = React.useState(3);
  return <div style={{ width: 390 }}>
    <L.ReaderBar n={n} total={33} onPrev={() => setN(n - 1)} onNext={() => setN(n + 1)} />
    <Label>The phone reader's top bar: the logo, the position, up and down, and the progress line.</Label>
  </div>;
}
render(<Demo />);` },

  ReaderSlide: { group: "Reader", height: 520, width: 420, jsx: `
function Demo() {
  const [saved, setSaved] = React.useState(false);
  return <div className="ldg-reader-app" style={{ width: 390, height: 480 }}>
    <div className="ldg-reader">
      <L.ReaderSlide item={officecli} shareUrl="https://aibytes.io/" saved={saved} onToggleSave={() => setSaved(!saved)} hint />
      <L.ReaderSlide item={tc} shareUrl="https://aibytes.io/" />
    </div>
  </div>;
}
render(<Demo />);` },

  ReaderTabs: { group: "Reader", height: 120, width: 420, jsx: `
function Demo() {
  const [cur, setCur] = React.useState("read");
  return <div style={{ width: 390 }}><L.ReaderTabs current={cur} onRead={() => setCur("read")} onAll={() => setCur("all")} />
    <Label>Fixed at the bottom of the phone: a tablist; the arrow keys move between the two.</Label></div>;
}
render(<Demo />);` },

  ReaderEnd: { group: "Reader", height: 260, width: 420, jsx: `
render(<div className="ldg-reader-app" style={{ width: 390, height: 240 }}><div className="ldg-reader"><L.ReaderEnd date="Dec 8" read={12} total={33} onList={noop} onTop={noop} /></div></div>);` },
};
