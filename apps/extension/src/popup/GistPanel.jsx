// A gist in the popup. The bar at the top has two modes (PopupGistBar):
// - All items (AIB-173i, G1): a gist from today's edition, the one the popup
//   opened on or one opened from the list. All items, "3 of 33", up and down.
// - Back (AIB-76n, D2): "← Saved", for a gist opened from the Saved list.
// The whole gist scrolls (H2). At the bottom: the star, "Save"/"Saved", Copy
// link (the gist's plain aibytes.io page) and "View on Web". While the gist
// file loads (`gist` null) the bars show around an empty, busy body. Every
// link in it goes to aibytes.io or the source, and the popup's click handler
// opens it in a tab.
import React from "react";
import { PopupGistBar } from "@aibytes/design-system/components/extension/PopupGistBar.jsx";
import { PopupActionBar } from "@aibytes/design-system/components/extension/PopupActionBar.jsx";
import { GistView } from "@aibytes/design-system/components/content/GistView.jsx";
import { appearanceUrl, gistLink, gistUrl } from "../links.js";
import { t } from "../copy.js";

const BAR_LABELS = { all: t("pop.all"), pos: t("pop.pos"), prev: t("pop.prev"), next: t("pop.nextlabel") };
const ACTION_LABELS = { save: t("pop.gist.save"), saved: t("pop.gist.saved"), copy: t("share.copy"), copied: t("share.copied") };

/**
 * slug: the item's gist slug; gist: its loaded file, or null while it loads;
 * onAll (with pos, onPrev, onNext): the All items bar; otherwise onBack: "← Saved".
 */
export function GistPanel({ slug, gist, site, saved, onToggleSave, onAll, pos, onPrev, onNext, onBack }) {
  const appearanceHref = React.useCallback((appearance) => appearanceUrl(site, appearance), [site]);
  const scroller = React.useRef(null);
  // A new item starts at its top.
  React.useLayoutEffect(() => { if (scroller.current) scroller.current.scrollTop = 0; }, [slug]);
  return (
    <>
      {onAll ? (
        <PopupGistBar onAll={onAll} pos={pos} onPrev={onPrev} onNext={onNext} labels={BAR_LABELS} />
      ) : (
        <PopupGistBar backLabel={t("pop.back.saved")} onBack={onBack} />
      )}
      <div className="ldg-popup__scroll ldg-popup__gist ldg-prose" ref={scroller} aria-busy={gist ? undefined : "true"}>
        {gist && <GistView gist={gist} as="panel" appearanceHref={appearanceHref} />}
      </div>
      <PopupActionBar saved={saved} onToggleSave={onToggleSave} copyHref={gistLink(site, slug)} labels={ACTION_LABELS}>
        <a className="ldg-popup-link" href={gistUrl(site, slug)} target="_blank" rel="noreferrer">{t("pop.site")}</a>
      </PopupActionBar>
    </>
  );
}
