import assert from "node:assert/strict";
import { test } from "node:test";
import { FOOTER_LINKS, GITHUB_URL, mailto, SUBSCRIBE_HREF, SUBSCRIBE_URL } from "./footer.js";

test("a mailto link encodes its subject", () => {
  assert.equal(mailto("a@b.co", "Suggest a link: aiBytes_"), "mailto:a@b.co?subject=Suggest%20a%20link%3A%20aiBytes_");
});

test("navigation links and their destinations in order", () => {
  assert.deepEqual(FOOTER_LINKS.map(({ label, href }) => [label, href]), [
    ["Newsletter", "https://newsletter.aibytes.io/?utm_source=aibytes.io&utm_medium=referral&utm_campaign=newsletter"],
    ["Why this?", "https://newsletter.aibytes.io/about?utm_source=aibytes.io&utm_medium=referral&utm_campaign=newsletter-about"],
    ["GitHub", GITHUB_URL],
    ["Privacy", "/privacy/"],
  ]);
  assert.equal(GITHUB_URL, "https://github.com/sachinjain024/aibytes");
});

test("each sidebar link records its own Umami event without extra data", (t) => {
  const track = t.mock.fn();
  const previous = globalThis.umami;
  t.after(() => {
    if (previous === undefined) delete globalThis.umami;
    else globalThis.umami = previous;
  });
  globalThis.umami = { track };
  for (const label of ["Newsletter", "Why this?", "Privacy"]) {
    FOOTER_LINKS.find((link) => link.label === label).onClick();
  }
  assert.deepEqual(track.mock.calls.map((call) => call.arguments), [
    ["newsletter-click", undefined],
    ["newsletter-about-click", undefined],
    ["privacy-click", undefined],
  ]);
});

test("subscribe goes to the newsletter's own subscribe page", () => {
  assert.equal(SUBSCRIBE_URL, "https://newsletter.aibytes.io/subscribe");
});

test("every Subscribe link on the site uses one tagged address, so signups can be told apart from direct visits", () => {
  assert.equal(SUBSCRIBE_HREF, SUBSCRIBE_URL + "?ref=aiBytes_");
});

test("no Subscribe link in the app is written with the untagged address", async () => {
  const { readFileSync } = await import("node:fs");
  for (const file of ["App.jsx", "GistPage.jsx"]) {
    const source = readFileSync(new URL("./" + file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /href=\{SUBSCRIBE_URL\}|subscribeUrl=\{[^}]*\? SUBSCRIBE_URL/, file);
  }
});
