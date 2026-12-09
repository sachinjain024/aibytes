import React from "react";
import { Chevron } from "../content/gistIcons.jsx";
import { fill } from "../content/fill.js";

// The phone reader's top bar (AIB-173i, E2): the logo, "3 of 33", up and down,
// and a 2px progress line under it. The logo is the current mark until the
// raised icon (BrandIcon, AIB-173i module 3) lands. The app owns the position.
// At an end the button is aria-disabled and does nothing, so focus stays on it;
// the position is a polite live region, so a move is announced.
export function ReaderBar({ n, total, onPrev, onNext, canPrev = n > 1, canNext = n < total, pos, href = "/",
  posLabel = "{n} of {total}", prevLabel = "Previous item", nextLabel = "Next item" }) {
  const progress = total > 0 ? Math.min(100, Math.max(0, (n / total) * 100)) : 0;
  return (
    <div className="ldg-reader-top">
      <header className="ldg-reader-bar">
        <a className="ldg-reader-bar__brand" href={href}>
          <svg className="logo-mark" viewBox="0 0 24 30" fill="currentColor" aria-hidden="true"><path d="M14 2 3 17h8l-1 11 11-16h-8l1-10Z" /></svg>
          aiBytes<span className="brand-dot">_</span>
        </a>
        <span className="ldg-reader-bar__pos" aria-live="polite" aria-atomic="true">{pos ?? fill(posLabel, { n, total })}</span>
        <span className="ldg-reader-bar__nav">
          <button type="button" className="ldg-iconbtn" aria-label={prevLabel} aria-disabled={canPrev ? undefined : "true"} onClick={canPrev ? onPrev : undefined}><Chevron dir="up" /></button>
          <button type="button" className="ldg-iconbtn" aria-label={nextLabel} aria-disabled={canNext ? undefined : "true"} onClick={canNext ? onNext : undefined}><Chevron dir="down" /></button>
        </span>
      </header>
      <div className="ldg-reader-progress" aria-hidden="true"><span style={{ width: progress + "%" }} /></div>
    </div>
  );
}
