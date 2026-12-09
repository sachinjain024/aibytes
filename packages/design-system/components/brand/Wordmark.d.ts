/** The aiBytes_ wordmark — Bricolage Grotesque 800, trailing underscore in --accent. The full and compact forms lead with the raised BrandIcon (AIB-173i). */
export interface WordmarkProps {
  /** full = 28px page-level, compact = 20px header, icon = 40px "aB_" text tile (not the favicon or extension icon: those are BrandIcon) */
  variant?: "full" | "compact" | "icon";
  href?: string;
}
export declare function Wordmark(props: WordmarkProps): JSX.Element;
