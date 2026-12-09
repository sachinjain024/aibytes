import React from "react";

// The circled tick on a read card (AIB-173i, C3): it stays at full strength on
// the faded card, says what it does on hover and focus, and undoes the read.
// The app owns read state; this only draws the control.
export function ReadTick({ onMarkUnread, label = "Mark as unread" }) {
  if (!onMarkUnread) return null;
  return (
    <button type="button" className="ldg-readtick" aria-label={label} data-tip={label}
      onClick={(event) => { event.stopPropagation(); onMarkUnread(); }}>
      <svg width="8" height="8" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M2 5.3l2 2L8 3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
