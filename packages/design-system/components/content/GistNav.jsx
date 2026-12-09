import React from "react";
import { Chevron } from "./gistIcons.jsx";
import { fill } from "./fill.js";

// Where the open gist sits in the list, and up and down to the item before and
// after it (AIB-173i). Up and down, not left and right: the feed is a vertical
// list, and left and right would read as the previous and next edition. It goes
// in GistPanel's `nav`; the app owns the list and what moving does.
export function GistNav({ n, total, onPrev, onNext, posLabel = "{n} of {total}", prevLabel = "Previous item", nextLabel = "Next item" }) {
  return (
    <div className="ldg-gistnav">
      <span className="ldg-gistnav__pos">{fill(posLabel, { n, total })}</span>
      <button type="button" className="ldg-iconbtn ldg-gistnav__btn" aria-label={prevLabel} data-tip={prevLabel} disabled={n <= 1} onClick={onPrev}>
        <Chevron dir="up" />
      </button>
      <button type="button" className="ldg-iconbtn ldg-gistnav__btn" aria-label={nextLabel} data-tip={nextLabel} disabled={n >= total} onClick={onNext}>
        <Chevron dir="down" />
      </button>
    </div>
  );
}
