// The aiBytes_ icon's one source (AIB-173i): the shapes both BrandIcon.jsx and
// scripts/brand-icons.mjs draw, so the logo on the page and the favicon, the
// apple-touch icon and the extension PNGs cannot drift apart. Plain JS, no JSX,
// so the script can import it directly.
//
// raised - the store icon: a blue bolt tile with a white outline and an orange
//          shadow 4 down and right (apps/extension/store/assets/store-icon).
// small  - S2, the publisher's pick for under 48px (9 Dec 2026): no outline,
//          the blue tile straight on its orange shadow, offset on whole pixels
//          at 16 and 32, with a larger bolt.
// The colours are fixed, a logo's, the same in both themes; not theme tokens.

export const BRAND_BLUE = "#285ed1";
export const BRAND_ORANGE = "#ff7a00";
export const BRAND_WHITE = "#fff";
const BOLT = "M18.2 3 7 18.4h7.6L12.8 29 25 13.2h-7.9z"; // the favicon's bolt, in a 32 box

/** Under this many px the icon takes its small form. */
export const SMALL_BELOW = 48;

export const BRAND_ICON_SHAPES = {
  raised: [
    { tag: "rect", x: 6, y: 6, width: 24, height: 24, rx: 7, fill: BRAND_ORANGE },
    { tag: "rect", x: 2, y: 2, width: 24, height: 24, rx: 7, fill: BRAND_WHITE },
    { tag: "rect", x: 3.5, y: 3.5, width: 21, height: 21, rx: 5.5, fill: BRAND_BLUE },
    { tag: "path", transform: "translate(3.5 3.5) scale(.656)", d: BOLT, fill: BRAND_WHITE },
  ],
  small: [
    { tag: "rect", x: 4, y: 4, width: 28, height: 28, rx: 7, fill: BRAND_ORANGE },
    { tag: "rect", x: 0, y: 0, width: 28, height: 28, rx: 7, fill: BRAND_BLUE },
    { tag: "path", transform: "scale(.875)", d: BOLT, fill: BRAND_WHITE },
  ],
};

/** "small" under 48px, else "raised". */
export function brandIconVariant(size) {
  return size < SMALL_BELOW ? "small" : "raised";
}

/** The icon as a standalone SVG file's text: the same shapes BrandIcon renders. */
export function brandIconSvg({ size, variant = brandIconVariant(size) }) {
  const shapes = BRAND_ICON_SHAPES[variant].map(({ tag, ...attrs }) =>
    `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(" ")}/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">${shapes}</svg>`;
}
