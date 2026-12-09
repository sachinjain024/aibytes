// Pure rules for the gist panel's width and keys, so a test can check them
// with no browser. The panel component calls these and nothing else decides.

export const PANEL = {
  min: 360,       // never narrower
  def: 460,       // where double-click resets to
  ceiling: 760,   // never wider, however big the screen
  rail: 250,      // the sidebar rail
  feed: 440,      // the feed always keeps about this much
  narrow: 760,    // at this viewport width and under the panel is a full-screen sheet
};

/** The widest the panel may be in a viewport this wide. */
export function panelMax(viewport) {
  return Math.max(PANEL.min, Math.min(PANEL.ceiling, viewport - PANEL.rail - PANEL.feed));
}

/** `width` held between the minimum and the widest the viewport allows, in whole pixels. */
export function clampWidth(width, viewport) {
  return Math.round(Math.min(panelMax(viewport), Math.max(PANEL.min, width)));
}

/**
 * The width after a key on the resize edge, or null if the key is not one of
 * its keys. The panel sits on the right, so the left arrow widens it. Shift
 * takes bigger steps; Home is the widest and End the narrowest.
 */
export function widthForKey(key, shiftKey, width, viewport) {
  const step = shiftKey ? 80 : 20;
  if (key === "ArrowLeft") return clampWidth(width + step, viewport);
  if (key === "ArrowRight") return clampWidth(width - step, viewport);
  if (key === "Home") return panelMax(viewport);
  if (key === "End") return PANEL.min;
  return null;
}

/** Escape closes the panel. Returns true when it did. */
export function closeOnEscape(event, onClose) {
  if (event.key !== "Escape") return false;
  onClose();
  return true;
}

/**
 * The document's keydown listener, bound once on mount: Escape calls
 * `latest.current`, the onClose of the latest render. The panel stays mounted
 * while the app moves from item to item, so the first render's onClose may
 * close over a page that has changed since.
 */
export function escapeListener(latest) {
  return (event) => closeOnEscape(event, () => { if (typeof latest.current === "function") latest.current(); });
}

/** True when the panel is a full-screen sheet with no resize edge. */
export const isNarrow = (viewport) => viewport <= PANEL.narrow;

/**
 * The element focus goes back to when the panel closes. It is the card last
 * clicked: `active` replaces `current` only when it is a real element outside the
 * panel (focus lost to the page, or sitting inside the panel, keeps the old one).
 */
export function nextOpener(current, active, panelEl, body) {
  if (!active || active === body || (panelEl && panelEl.contains(active))) return current;
  return active;
}

/**
 * On mount: with autoFocus, focus moves into the panel and the element that
 * had it is the opener to return to; without, focus stays put and there is no
 * opener (the panel opened by itself, not from a card).
 */
export function enterPanel(autoFocus, active, panelEl) {
  if (!autoFocus) return null;
  panelEl.focus();
  return active;
}

/** On close: focus goes back to the opener, if there is one still on the page. */
export function leavePanel(opener) {
  if (opener && opener.isConnected) opener.focus();
}

/** The effect dependencies for retaking the opener: the gist AND the card that opened it, so a second card of the same gist counts. */
export function openerKeys(slug, openerKey) {
  return [slug, openerKey ?? null];
}
