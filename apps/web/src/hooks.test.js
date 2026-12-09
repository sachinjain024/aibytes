import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useReadHistory, useSaves } from "./hooks.js";
import { localSaves, SAVES_KEY } from "@aibytes/app-core/saves.js";
import { localReadHistory, READ_KEY } from "@aibytes/app-core/readHistory.js";

const memory = (entries = {}) => ({
  getItem: (key) => (key in entries ? entries[key] : null),
  setItem: (key, value) => { entries[key] = value; },
});

test("useSaves renders from the store: what is saved, and toggle passes through", () => {
  const storage = memory({ [SAVES_KEY]: JSON.stringify([{ item_id: "a-2026-11-06", edition_date: "2026-11-06", created_at: "2026-11-07T09:30:00.000Z" }]) });
  const store = localSaves(storage, new EventTarget());
  let seen;
  function Probe() {
    seen = useSaves(store);
    return React.createElement("p", null, ["a-2026-11-06", "b-issue-9"].map((id) => `${id}:${seen.has(id)}`).join(" "));
  }
  assert.equal(renderToStaticMarkup(React.createElement(Probe)), "<p>a-2026-11-06:true b-issue-9:false</p>");
  assert.equal(seen.saves, store.list());
  assert.equal(seen.toggle, store.toggle);

  store.toggle({ id: "b-issue-9" }, { issue_slug: "issue-9" });
  assert.equal(renderToStaticMarkup(React.createElement(Probe)), "<p>a-2026-11-06:true b-issue-9:true</p>");
});

test("useReadHistory renders from the read store: what is read, and markRead / markUnread pass through", () => {
  const storage = memory({ [READ_KEY]: JSON.stringify([{ item_id: "a-2026-12-08", gist: "gist-a", read_at: new Date().toISOString() }]) });
  const store = localReadHistory(storage, new EventTarget());
  let seen;
  function Probe() {
    seen = useReadHistory(store);
    return React.createElement("p", null, [{ id: "a-2026-12-08" }, { id: "b-2026-12-08" }].map((item) => `${item.id}:${seen.isRead(item)}`).join(" "));
  }
  assert.equal(renderToStaticMarkup(React.createElement(Probe)), "<p>a-2026-12-08:true b-2026-12-08:false</p>");
  assert.equal(seen.entries, store.list());
  assert.equal(seen.markRead, store.markRead);
  assert.equal(seen.markUnread, store.markUnread);

  store.markRead({ id: "b-2026-12-08", gist: "gist-b" });
  store.markUnread({ id: "a-2026-12-08" });
  assert.equal(renderToStaticMarkup(React.createElement(Probe)), "<p>a-2026-12-08:false b-2026-12-08:true</p>");
});
