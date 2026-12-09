import React from "react";
import { SavedNote } from "@aibytes/design-system/components/content/SavedNote.jsx";
import { ReactionBar } from "@aibytes/design-system/components/content/ReactionBar.jsx";
import { SaveStar } from "@aibytes/design-system/components/content/SaveStar.jsx";
import { CopyLinkButton } from "@aibytes/design-system/components/content/CopyLinkButton.jsx";
import { HOME_TEXT } from "./siteText.js";
import { barProps, KEYS } from "./reactionKeys.js";
import { savedPath } from "./route.js";

// The save row under a gist: the star, its label and, on the same row, the reaction bar;
// then one feedback line under it. The page and the panel both draw it, so the two cannot
// drift. Nothing here reads the browser while rendering (the page is server-rendered).
//
// `reactions` is useReactions' result, or absent on the server and the first client
// render, which draw no reaction row. The bar is keyed by slug, so a switch of gist
// never shows the old gist's numbers. It takes everyone else's counts, so the adapter
// (barProps) takes the reader's own press off the store's totals.
//
// On the desktop home (AIB-173i) the panel also passes `copyHref`, the gist's page,
// for Copy link after Save, and `onNext` for Next at the end of the row (absent on
// the last item). The gist page passes neither. No Share on desktop.
export function GistActions({ saved, onToggle, reactions, copyHref, onNext, text = HOME_TEXT }) {
  // Two rows only: Save + the reactions, then ONE line of feedback. The line is whatever
  // the reader touched last: a Save press brings back the saved line (or clears it), a
  // reaction press brings back the sign-in or error line. Before either, the saved line
  // wins over a load error.
  const [last, setLast] = React.useState(null);
  const reactionLine = !reactions ? null
    : reactions.askSignIn ? (
      <p className="gist-saved" role="status">Please sign in to add your reaction. <button type="button" className="gist-linkbtn" onClick={reactions.onSignIn}>Sign in</button></p>)
    : reactions.message ? <p className="gist-react-note" role="status">{reactions.message}</p>
    : null;
  const savedLine = saved ? <SavedNote href={savedPath()} /> : null;
  let line;
  if (last === "react") line = reactionLine || savedLine;
  else if (last === "save") line = savedLine;
  else line = savedLine || reactionLine;
  return (
    <div className="gist-actions">
      <div className="gist-actions-row">
        <span className={"gist-save" + (saved ? " gist-save--on" : "")}>
          <SaveStar saved={saved} onToggle={() => { setLast("save"); onToggle(); }} />
          <button type="button" className="gist-save-label" onClick={() => { setLast("save"); onToggle(); }}>{saved ? "Saved" : "Save"}</button>
        </span>
        {copyHref && <CopyLinkButton href={copyHref} label={text.copyLink} copiedLabel={text.linkCopied} />}
        {reactions && (
          <ReactionBar key={reactions.slug} {...barProps(reactions)}
            onToggle={(emoji) => { const k = KEYS.find((x) => x.emoji === emoji); if (!k) return; setLast("react"); reactions.onToggle(k.key); }} />)}
        {onNext && (
          <button type="button" className="ldg-btn ldg-btn--secondary gist-next" onClick={onNext}>{text.next}<kbd aria-hidden="true">j</kbd></button>)}
      </div>
      {line}
    </div>);
}
