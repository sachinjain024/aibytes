// Every reader-facing string in the AIB-173i brand-icon prototype (see
// ../_kit/copy.js). The icon itself carries no words; these are the names
// the browser and the phone print beside it, as the site and the extension
// set them today (apps/web/index.html <title>, the manifest's default_title).
import { makeCopy } from "../_kit/copy.js";

export const COPY = makeCopy([
  { key: "tab.title", where: "Browser tab › Tab title beside the favicon", text: "aiBytes_" },
  { key: "ext.title", where: "Chrome toolbar › Extension icon tooltip", text: "aiBytes_" },
  { key: "home.label", where: "Phone home screen › Label under the icon", text: "aiBytes_" },
]);

export const t = (key, vars) => COPY.t(key, vars);
