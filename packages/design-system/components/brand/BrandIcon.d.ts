/** The aiBytes_ icon: the raised store icon (blue bolt tile, white outline, orange shadow), or its small form (S2: no outline) under 48px. Fixed brand colours in both themes, not theme tokens. */
export interface BrandIconProps {
  /** px, square. Default 32 */
  size?: number;
  /** Omit to choose by size: under 48px is "small", else "raised". Pass "raised" for an on-screen logo that should keep the outline at any size */
  variant?: "raised" | "small";
  /** An accessible name. Omit it when text beside the icon (the wordmark) already names it: the icon is then aria-hidden */
  title?: string;
  className?: string;
  style?: React.CSSProperties;
}
export declare function BrandIcon(props: BrandIconProps): JSX.Element;

/** The same icon as a standalone SVG file's text, for favicons and PNGs. Defined in brandIcon.js; BrandIcon.jsx re-exports both helpers. */
export declare function brandIconSvg(options: { size: number; variant?: "raised" | "small" }): string;
export declare function brandIconVariant(size: number): "raised" | "small";
