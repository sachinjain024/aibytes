import React from "react";
import { Chevron } from "./gistIcons.jsx";
import { fill } from "./fill.js";

// Where the open gist sits in the list, and up and down to the item before and
// after it (AIB-173i). Up and down, not left and right: the feed is a vertical
// list, and left and right would read as the previous and next edition. It goes
// in GistPanel's `nav`; the app owns the list and what moving does.
// At an end the button is aria-disabled, not disabled, and does nothing: a
// disabled button would drop keyboard focus to <body>. The position is a polite
// live region, so a move is announced.
export function GistNav({ n, total, onPrev, onNext, posLabel = "{n} of {total}", prevLabel = "Previous item", nextLabel = "Next item" }) {
  const atFirst = n <= 1;
  const atLast = n >= total;
  return (
    <div className="ldg-gistnav">
      <span className="ldg-gistnav__pos" aria-live="polite" aria-atomic="true">{fill(posLabel, { n, total })}</span>
      <button type="button" className="ldg-iconbtn ldg-gistnav__btn" aria-label={prevLabel} data-tip={prevLabel} aria-disabled={atFirst ? "true" : undefined} onClick={atFirst ? undefined : onPrev}>
        <Chevron dir="up" />
      </button>
      <button type="button" className="ldg-iconbtn ldg-gistnav__btn" aria-label={nextLabel} data-tip={nextLabel} aria-disabled={atLast ? "true" : undefined} onClick={atLast ? undefined : onNext}>
        <Chevron dir="down" />
      </button>
    </div>
  );
}
