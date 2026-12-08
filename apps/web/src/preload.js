// The content JSON a built page carries for its first render (feedSnapshot.js,
// AIB-171i). content.js asks here before it fetches. Each file is handed out
// once: the first load is the page's own, and any later load of the same file
// (a reader paging back to it) goes to the network as before. Pure, given a
// document, so `node --test` covers it.
import { PRELOAD_ID } from "./feedSnapshot.js";

/** take(path) for one document: the embedded JSON for that content/ path, once, else undefined. */
export function createPreload(doc) {
  let files = null;
  const load = () => {
    if (files) return files;
    files = {};
    const el = doc && typeof doc.getElementById === "function" ? doc.getElementById(PRELOAD_ID) : null;
    if (el) {
      try {
        const parsed = JSON.parse(el.textContent);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) files = parsed;
      } catch { /* a broken block is no preload: the app fetches */ }
    }
    return files;
  };
  return function take(path) {
    const all = load();
    if (!Object.prototype.hasOwnProperty.call(all, path)) return undefined;
    const data = all[path];
    delete all[path];
    return data;
  };
}
