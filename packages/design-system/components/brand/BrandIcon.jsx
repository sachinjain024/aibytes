// The aiBytes_ icon (AIB-173i): the raised store icon, or its small form (S2)
// under 48px. A logo, so its colours are fixed in both themes. The shapes come
// from brandIcon.js, which also feeds scripts/brand-icons.mjs.
import React from "react";
import { BRAND_ICON_SHAPES, brandIconVariant } from "./brandIcon.js";

// Re-exported so BrandIcon.d.ts can declare them here (a brandIcon.d.ts would
// clash with BrandIcon.d.ts on a case-insensitive file system).
export { brandIconSvg, brandIconVariant } from "./brandIcon.js";

export function BrandIcon({ size = 32, variant, title, className = "", style }) {
  const shapes = BRAND_ICON_SHAPES[variant || brandIconVariant(size)];
  const label = title ? { role: "img", "aria-label": title } : { "aria-hidden": "true" };
  return (
    <svg className={className || undefined} style={style} width={size} height={size} viewBox="0 0 32 32" focusable="false" {...label}>
      {shapes.map(({ tag, ...attrs }, i) => React.createElement(tag, { key: i, ...attrs }))}
    </svg>
  );
}
