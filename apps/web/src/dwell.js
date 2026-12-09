// The page's one dwell timer (AIB-173i read-history), shared by the two
// surfaces that show a daily edition's gists: the desktop home (useGistHome.js)
// and the phone reader (Reader.jsx). Pure, so node --test covers it; hooks.js
// holds the page's instance.
//
// Each surface drives it through its own view, `surface(name)`. The surface on
// screen owns the item: a view's leave, hide and resume do nothing unless its
// surface showed the item. Crossing 760px swaps the surfaces, and is not a
// move: the one going calls `cross()`, which pauses the item and keeps it; the
// one coming shows the same item and its time carries on. So one dwell is one
// read, whichever side of 760px it ends on, and `onRead(item, surface)` names
// the surface that showed it last.
import { dwellTimer } from "@aibytes/app-core/readHistory.js";

/**
 * A surface going (its component unmounting), as the dwell timer sees it.
 * Because the window crossed 760px: `cross()`, paused and kept for the other
 * surface. Otherwise (Back, another page of the site) it is a close,
 * `leave({ closed: true })`: a gist the reader opened is read if it was on
 * screen 3 seconds, a default opening is not, and nothing keeps running for
 * the next item shown to count.
 */
export function release(view, { crossing }) {
  if (crossing) view.cross();
  else view.leave({ closed: true });
}

export function sharedDwell({ onRead, now, ms } = {}) {
  let owner = null; // the surface on screen, or null between two surfaces
  let by = null; // the surface that showed the current item last
  let id = null; // the current item's id
  let crossing = false; // paused by cross(), for the next surface to take on
  const timer = dwellTimer({ ...(now ? { now } : {}), ...(ms ? { ms } : {}), onRead: (item) => onRead && onRead(item, by) });

  const take = () => {
    if (!crossing) return;
    crossing = false;
    timer.resume();
  };

  return {
    surface(name) {
      const mine = () => owner === name;
      return {
        /** An item's gist is on screen here. The item already held carries on; another leaves it as a move. */
        show(item, options) {
          if (id === item.id) {
            owner = name;
            by = name;
            take();
            return;
          }
          take();
          timer.show(item, options); // reports the last item, if read, for `by`
          owner = name;
          by = name;
          id = item.id;
        },
        leave(options) {
          if (!mine()) return;
          timer.leave(options);
          id = null;
        },
        hide() { if (mine()) timer.hide(); },
        resume() { if (mine()) timer.resume(); },
        /** This surface is going because the window crossed 760px: pause and keep the item. */
        cross() {
          if (!mine()) return;
          owner = null;
          crossing = true;
          timer.hide();
        },
        elapsed: () => timer.elapsed(),
      };
    },
  };
}
