import React from "react";
import { LinkMark } from "./gistIcons.jsx";
import { COPIED_MS, copyLink, copyStatus } from "./share.js";

// Copy link (AIB-173i): copies `href`, then says "Link copied" for two seconds
// in a polite live region. Where the clipboard is refused it shows the link in
// a read-only field, selected, to copy by hand, and announces `fallbackLabel`.
// The live region is always rendered (hidden only visually while it is empty or
// the field is showing), so a screen reader is already watching it when the
// text arrives.
export function CopyLinkButton({ href, label = "Copy link", copiedLabel = "Link copied", fallbackLabel = copiedLabel }) {
  const [state, setState] = React.useState("idle"); // idle | copied | fallback
  const field = React.useRef(null);
  React.useEffect(() => {
    if (state === "copied") {
      const id = setTimeout(() => setState("idle"), COPIED_MS);
      return () => clearTimeout(id);
    }
    if (state === "fallback" && field.current) field.current.select();
  }, [state]);
  const copy = async () => setState(await copyLink(href, typeof navigator !== "undefined" ? navigator.clipboard : undefined));
  return (
    <span className="ldg-copylink">
      <button type="button" className="ldg-iconbtn ldg-copylink__btn" aria-label={label} data-tip={label} onClick={copy}>
        <LinkMark />
      </button>
      {state === "fallback" && (
        <input ref={field} className="ldg-copylink__field" type="text" readOnly value={href} aria-label={label}
          onFocus={(event) => event.target.select()} onBlur={() => setState("idle")} />
      )}
      <span className={"ldg-copylink__status" + (state === "copied" ? "" : " ldg-sr")} role="status" aria-live="polite">
        {copyStatus(state, { copiedLabel, fallbackLabel })}
      </span>
    </span>
  );
}
