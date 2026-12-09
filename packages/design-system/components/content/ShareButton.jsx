import React from "react";
import { ShareMark } from "./gistIcons.jsx";
import { canShare, shareLink } from "./share.js";

// Share (AIB-173i): the device's share sheet with the title and link. Drawn
// only where the browser has one, and only after mount, so a server-rendered
// page and the browser agree. Dismissing the sheet is silent.
export function ShareButton({ title, url, label = "Share" }) {
  const [able, setAble] = React.useState(false);
  React.useEffect(() => { setAble(canShare(typeof navigator !== "undefined" ? navigator : undefined)); }, []);
  if (!able) return null;
  return (
    <button type="button" className="ldg-iconbtn ldg-share" aria-label={label} data-tip={label}
      onClick={() => shareLink({ title, url }, navigator)}>
      <ShareMark />
    </button>
  );
}
