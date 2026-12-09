import React from "react";
import { fill } from "../content/fill.js";

const LABELS = {
  title: "That's the {date} edition.", body: "{read} of {total} read.",
  list: "See all items", top: "Back to the first item",
};

// The phone reader's last screen (AIB-173i): the edition is done, how much of
// it was read, and the two ways on. A slide like the others, so it snaps in.
export function ReaderEnd({ date, read, total, onList, onTop, labels = {} }) {
  const l = { ...LABELS, ...labels };
  return (
    <section className="ldg-reader-slide ldg-reader-end">
      <h2 className="ldg-reader-end__title">{fill(l.title, { date })}</h2>
      <p className="ldg-reader-end__body">{fill(l.body, { read, total })}</p>
      <button type="button" className="ldg-btn ldg-btn--primary" onClick={onList}>{l.list}</button>
      <button type="button" className="ldg-btn ldg-btn--ghost" onClick={onTop}>{l.top}</button>
    </section>
  );
}
