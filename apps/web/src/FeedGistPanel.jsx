import React from "react";
import { GistPanel } from "@aibytes/design-system/components/content/GistPanel.jsx";
import { GistView } from "@aibytes/design-system/components/content/GistView.jsx";
import { StatusMessage } from "@aibytes/design-system/components/content/Feed.jsx";
import { GistActions } from "./GistActions.jsx";
import { loadGistPage } from "./content.js";
import { useSaves } from "./hooks.js";
import { targetFor } from "./gistPanel.js";
import { gistPath } from "./route.js";

// The gist panel on a daily, weekly or saved page (spec AIB-145y-app-gist-panel).
// It stays mounted while the slug changes, so focus returns to the card that
// opened it only when it closes. A gist with no file, or a hidden one, calls
// `onMissing` and shows nothing: the feed is still there and the reader loses nothing.
//
// `opened` is the card that was clicked: its item is the one the panel's save row presses. A reload or a shared link has no card, so the gist's first appearance is used.
//
// `nav` goes in the panel's bar (the home's GistNav). `autoFocus={false}` is for a
// gist the home opened by itself: focus stays where it was. GistPanel reads it
// once, on mount, so it stays mounted (and the bar with it) from item to item.
// `copyHref` and `onNext` go to the actions under the gist (GistActions).
export function FeedGistPanel({ slug, opened, store, reactions, onClose, onMissing, width, onWidthChange, nav, autoFocus = true, copyHref, onNext }) {
  const [state, setState] = React.useState({ status: "loading", slug });
  const missing = React.useRef(onMissing);
  missing.current = onMissing;
  React.useEffect(() => {
    let live = true;
    setState({ status: "loading", slug });
    loadGistPage(slug).then(
      (data) => { if (!live) return; if (data) setState({ status: "ready", slug, gist: data.gist }); else missing.current(); },
      () => { if (live) setState({ status: "failed", slug }); },
    );
    return () => { live = false; };
  }, [slug]);
  const { has, toggle } = useSaves(store);
  const ready = state.status === "ready" && state.slug === slug;
  let body;
  if (ready) {
    const own = targetFor(opened, slug, state.gist);
    body = <GistView gist={state.gist} as="panel" actions={<GistActions saved={has(own.id)} onToggle={() => toggle({ id: own.id }, own.from)} reactions={reactions}
      copyHref={copyHref} onNext={onNext} />} />;
  } else {
    body = (
      <div className="gist-panel-status"><StatusMessage role={state.status === "failed" ? "alert" : "status"}>
        {state.status === "failed" ? "Could not load this gist. Try again." : "Loading the gist…"}</StatusMessage></div>);
  }
  return (
    <GistPanel gist={ready ? state.gist : { slug }} pageHref={gistPath(slug)} onClose={onClose} width={width} onWidthChange={onWidthChange} openerKey={opened && opened.slug === slug ? opened.id : undefined}
      nav={nav} autoFocus={autoFocus}>
      {body}
    </GistPanel>);
}
