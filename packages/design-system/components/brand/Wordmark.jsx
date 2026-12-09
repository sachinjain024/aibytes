import React from "react";
import { BrandIcon } from "./BrandIcon.jsx";

// The raised icon leads the full and compact wordmarks (AIB-173i), in place of the ⚡.
// Always raised, even at the compact size: an on-screen logo, not a favicon.
const ICON = { full: 26, compact: 20 };
const iconStyle = { alignSelf: "center", marginRight: 4 };

export function Wordmark({ variant = "full", href = "/" }) {
  if (variant === "icon") return <span className="ldg-wordmark ldg-wordmark--icon" role="img" aria-label="aiBytes_">aB<em>_</em></span>;
  const cls = "ldg-wordmark ldg-wordmark--" + variant;
  return <a className={cls} href={href} aria-label="aiBytes_ — latest edition"><BrandIcon size={ICON[variant] || ICON.full} variant="raised" style={iconStyle} />aiBytes<em>_</em></a>;
}
