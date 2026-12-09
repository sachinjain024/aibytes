// The popup's copy (spec AIB-76n extension-popup): the pop.* strings agreed in
// docs/ux/prototypes/AIB-76n-extension/copy.js, word for word. The popup owns
// its wording; Ledger only draws.
const POP = {
  "pop.savedbtn": "Saved items",
  "pop.signin": "Sign in",
  // The theme toggle's accessible name, as aibytes.io's header words it.
  "pop.theme.dark": "Switch to dark theme",
  "pop.theme.light": "Switch to light theme",
  "pop.banner.before": "Saved items are kept in this extension.",
  "pop.banner.link": "Sign in with Google",
  "pop.banner.after": "to sync them to your account.",
  "pop.empty.title": "No saved items yet.",
  "pop.empty.body": "Use the ☆ to save an item. Saved items appear here.",
  "pop.end": "That's the {date} edition.",
  "pop.foot.meta": "{date} · {count} items",
  "pop.site": "View on Web",
  "pop.back.today": "← Today",
  "pop.back.saved": "← Saved",
  "pop.gist.save": "Save",
  "pop.gist.saved": "Saved",
  "pop.menu.signout": "Sign out",
  "pop.loading": "Loading today's edition…",
  "pop.error": "Couldn't load today's edition.",
  "pop.retry": "Try again",
  "pop.stale": "Showing {date}. Couldn't check for a newer edition.",
  "pop.refused": "Update aiBytes_ to read this edition.",
  // Not in the prototype: the Saved list's loading and failure lines, worded as
  // aibytes.io's /saved words them (App.jsx SavedApp), until copy is agreed.
  "pop.saved.loading": "Loading your saves…",
  "pop.saved.error": "Couldn't load your saves.",
  "pop.saved.edition.error": "Couldn't load the {label} edition.",
  "pop.saved.issue.error": "Couldn't load {label}.",
  // Gist-first (AIB-173i), from docs/ux/prototypes/AIB-173i-gist-first/copy.js.
  "pop.all": "All items",
  "pop.pos": "{n} of {total}",
  "pop.prev": "Previous item",
  "pop.nextlabel": "Next item",
  "pop.list.head": "Today · {count} unread",
  "pop.done": "You've read the {date} edition.",
  "pop.done.body": "The next edition is published at 13:30 IST.",
  "share.copy": "Copy link",
  "share.copied": "Link copied",
  "web.unmark": "Mark as unread",
};

/** The string for `key`, with each {name} filled from `vars`. An unknown key throws. */
export function t(key, vars = {}) {
  if (!(key in POP)) throw new Error(`no copy for ${key}`);
  return POP[key].replace(/\{(\w+)\}/g, (whole, name) => (name in vars ? String(vars[name]) : whole));
}
