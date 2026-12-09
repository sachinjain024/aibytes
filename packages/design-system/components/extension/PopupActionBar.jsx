// The bottom of a gist in the extension popup (AIB-76n, D2): the star, its
// label, Copy link (with copyHref, AIB-173i) and the link to the site. The
// popup owns what saving does and where the links go. No Share in the popup.
import React from "react";
import { SaveStar } from "../content/SaveStar.jsx";
import { CopyLinkButton } from "../content/CopyLinkButton.jsx";

export function PopupActionBar({ saved = false, onToggleSave, copyHref, labels = {}, children }) {
  const { save = "Save", saved: savedLabel = "Saved", copy = "Copy link", copied = "Link copied" } = labels;
  return (
    <div className="ldg-popup-actions">
      <SaveStar saved={saved} onToggle={onToggleSave} />
      <span className="ldg-popup-actions__label">{saved ? savedLabel : save}</span>
      {copyHref && <CopyLinkButton href={copyHref} label={copy} copiedLabel={copied} />}
      {children}
    </div>
  );
}
