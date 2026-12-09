import React from "react";
import { GistView } from "../content/GistView.jsx";
import { ItemImage } from "../content/ItemImage.jsx";
import { SaveStar } from "../content/SaveStar.jsx";
import { ShareButton } from "../content/ShareButton.jsx";
import { CopyLinkButton } from "../content/CopyLinkButton.jsx";
import { SOURCE_NAMES, Signals } from "../content/signals.jsx";
import { Chevron } from "../content/gistIcons.jsx";
import { withRef } from "../content/withRef.js";
import { fill } from "../content/fill.js";

const LABELS = {
  save: "Save", saved: "Saved", share: "Share", copy: "Copy link", copied: "Link copied",
  source: "Open {source}", swipe: "Swipe up for the next item",
};

// One item in the phone reader (AIB-173i, E2): the whole gist, scrolled, at
// least the reader's height and snapping to its top. Without a gist: the source
// row, the title and the summary. An action row is pinned to the bottom while
// the slide is on screen: Save, Share, Copy link, then Open {source}.
export function ReaderSlide({ item, gist, shareUrl, saved = false, onToggleSave, hint = false, labels = {} }) {
  const l = { ...LABELS, ...labels };
  const source = SOURCE_NAMES[item.source] || item.source;
  return (
    <article className="ldg-reader-slide" aria-label={item.title}>
      <div className="ldg-reader-body">
        {gist ? <GistView gist={gist} as="panel" titleId={"gist-title-" + item.id} /> : (
          <>
            <div className="ldg-reader-src">
              <ItemImage item={item} size={28} className="source-icon" />
              <span className="ldg-reader-src__name">{source}</span>
              <Signals signals={item.signals} />
            </div>
            <h2 className="ldg-reader-title">{item.title}</h2>
            <p className="ldg-reader-summary">{item.summary}</p>
          </>
        )}
      </div>
      <div className="ldg-reader-acts">
        {hint && <p className="ldg-reader-hint" aria-hidden="true"><Chevron dir="up" /> {l.swipe}</p>}
        {onToggleSave && (
          <span className="ldg-reader-acts__save">
            <SaveStar saved={saved} onToggle={() => onToggleSave(item.id)} />
            <span className="ldg-reader-acts__label">{saved ? l.saved : l.save}</span>
          </span>
        )}
        <ShareButton title={item.title} url={shareUrl} label={l.share} />
        <CopyLinkButton href={shareUrl} label={l.copy} copiedLabel={l.copied} />
        <a className="ldg-reader-acts__source" href={withRef(item.url)} target="_blank" rel="noopener noreferrer">
          {fill(l.source, { source })}
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </a>
      </div>
    </article>
  );
}
