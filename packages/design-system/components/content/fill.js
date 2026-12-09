// Fills a copy string's {placeholders}: fill("{n} of {total}", { n: 4, total: 33 })
// is "4 of 33". A placeholder with no value is left as it is. Lowercase file
// name: a helper, not a component, so the Artifact build gives it no card.
export function fill(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (whole, key) => (vars[key] ?? whole) + "");
}
