// The top of a gist in the extension popup. Two modes:
// - All items (AIB-173i, G1): the popup opened on a gist by itself. All items
//   at the left (it replaces the ×), then "3 of 33" with up and down.
// - Back (AIB-76n, D2): one back button, to Today or to Saved, for a gist the
//   reader opened from a list.
// The save and the site link sit at the bottom (PopupActionBar).
import React from "react";
import { Icon } from "../navigation/icons.jsx";
import { Chevron } from "../content/gistIcons.jsx";
import { fill } from "../content/fill.js";

const LABELS = { all: "All items", pos: "{n} of {total}", prev: "Previous item", next: "Next item" };

export function PopupGistBar({ backLabel = "← Today", onBack, onAll, pos, onPrev, onNext, labels = {} }) {
  if (onAll) {
    const l = { ...LABELS, ...labels };
    const at = pos && typeof pos === "object" ? pos : null;
    // At an end: aria-disabled and no handler, not disabled, so focus stays.
    const atFirst = Boolean(at && at.n <= 1);
    const atLast = Boolean(at && at.n >= at.total);
    return (
      <div className="ldg-popup-gistbar ldg-popup-gistbar--all">
        <button type="button" className="ldg-popup-back ldg-popup-all" onClick={onAll}>
          <Icon name="list" width="16" height="16" aria-hidden="true" />{l.all}
        </button>
        {pos != null && <span className="ldg-popup-gistbar__pos" aria-live="polite" aria-atomic="true">{at ? fill(l.pos, at) : pos}</span>}
        {onPrev && (
          <button type="button" className="ldg-iconbtn ldg-popup-gistbar__nav" aria-label={l.prev} data-tip={l.prev}
            aria-disabled={atFirst ? "true" : undefined} onClick={atFirst ? undefined : onPrev}><Chevron dir="up" /></button>
        )}
        {onNext && (
          <button type="button" className="ldg-iconbtn ldg-popup-gistbar__nav" aria-label={l.next} data-tip={l.next}
            aria-disabled={atLast ? "true" : undefined} onClick={atLast ? undefined : onNext}><Chevron dir="down" /></button>
        )}
      </div>
    );
  }
  return (
    <div className="ldg-popup-gistbar">
      <button type="button" className="ldg-popup-back" onClick={onBack}>{backLabel}</button>
    </div>
  );
}
