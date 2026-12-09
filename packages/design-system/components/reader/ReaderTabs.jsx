import React from "react";

const LABELS = { read: "Read", all: "All items" };

// The phone's two views (AIB-173i, F2): Read and All items, fixed at the
// bottom of every screen. A tablist: the current tab is selected and the only
// one in the tab order; the arrow keys, Home and End move between them.
// The nav and the tablist share one name (`label`, default "Views"). Each tab
// points at its panel with aria-controls only when the app passes the panel's id.
export function ReaderTabs({ current = "read", onRead, onAll, readPanel, allPanel, labels = {}, label = "Views" }) {
  const l = { ...LABELS, ...labels };
  const tabs = [["read", l.read, onRead, readPanel], ["all", l.all, onAll, allPanel]];
  const key = (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const go = event.key === "Home" ? 0 : event.key === "End" ? 1 : current === "read" ? 1 : 0;
    const [, , select] = tabs[go];
    if (select) select();
    const buttons = event.currentTarget.querySelectorAll('[role="tab"]');
    if (buttons[go]) buttons[go].focus();
  };
  return (
    <nav className="ldg-reader-tabs" aria-label={label}>
      <div role="tablist" aria-label={label} className="ldg-reader-tabs__list" onKeyDown={key}>
        {tabs.map(([name, label, select, panel]) => (
          <button key={name} type="button" role="tab" aria-selected={current === name} tabIndex={current === name ? 0 : -1}
            aria-controls={panel} className="ldg-reader-tab" onClick={select}>{label}</button>
        ))}
      </div>
    </nav>
  );
}
