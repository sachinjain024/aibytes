// The aiBytes_ Chrome extension's icon (AIB-76n), drawn as the toolbar shows
// it: BrandIcon (AIB-173i), whose small form (S2) it takes at its usual 14 to
// 24px. A logo, so its colours are fixed and the same in both themes. The PNGs
// Chrome needs come from the same source, by scripts/brand-icons.mjs.
import React from "react";
import { BrandIcon } from "../brand/BrandIcon.jsx";

export function ExtensionIcon({ size = 20, title, className = "" }) {
  return <BrandIcon size={size} title={title} className={className} />;
}
