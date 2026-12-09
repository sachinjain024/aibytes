// CopyLinkButton and ShareButton (AIB-173i): the markup, server rendered, and
// the two browser calls behind them, run against stand-in clipboards and share sheets.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';
import { canShare, copyLink, shareLink, COPIED_MS } from './share.js';

async function load(file) {
  const result = await build({entryPoints:[new URL(file,import.meta.url).pathname],
    bundle:true,platform:'node',format:'cjs',external:['react'],write:false});
  const mod = new Module(import.meta.filename);
  mod.filename=import.meta.filename;mod.paths=Module._nodeModulePaths(new URL('.',import.meta.url).pathname);
  mod.require=createRequire(import.meta.url);mod._compile(result.outputFiles[0].text,import.meta.filename);
  return mod.exports;
}
const { CopyLinkButton } = await load('./CopyLinkButton.jsx');
const { ShareButton } = await load('./ShareButton.jsx');
const h = (C, props) => renderToStaticMarkup(React.createElement(C, props));

test('Copy link is an icon button named and tipped Copy link, with an empty polite status beside it', () => {
  const html = h(CopyLinkButton, { href: 'https://aibytes.io/gists/x/' });
  assert.match(html, /^<span class="ldg-copylink"><button type="button" class="ldg-iconbtn ldg-copylink__btn" aria-label="Copy link" data-tip="Copy link">/);
  assert.match(html, /<span class="ldg-copylink__status" role="status" aria-live="polite"><\/span><\/span>$/);
  assert.doesNotMatch(html, /<input/, 'no fallback field until the clipboard is refused');
});
test('its labels are props', () => {
  assert.match(h(CopyLinkButton, { href: '#', label: 'Link kopieren' }), /aria-label="Link kopieren" data-tip="Link kopieren"/);
});
test('copying writes the link to the clipboard and reports copied', async () => {
  const written = [];
  assert.equal(await copyLink('https://aibytes.io/gists/x/', { writeText: async (t) => { written.push(t); } }), 'copied');
  assert.deepEqual(written, ['https://aibytes.io/gists/x/']);
});
test('a refused or missing clipboard falls back to a field to copy from', async () => {
  assert.equal(await copyLink('u', { writeText: async () => { throw new Error('denied'); } }), 'fallback');
  assert.equal(await copyLink('u', undefined), 'fallback');
});
test('the copied notice shows for two seconds', () => {
  assert.equal(COPIED_MS, 2000);
});

test('Share renders nothing where there is no share sheet (and on the server)', () => {
  assert.equal(h(ShareButton, { title: 'T', url: 'https://aibytes.io/' }), '');
  assert.equal(canShare(undefined), false);
  assert.equal(canShare({}), false);
  assert.equal(canShare({ share: () => {} }), true);
});
test('sharing hands the title and link to the share sheet; dismissing it is silent', async () => {
  const sent = [];
  assert.equal(await shareLink({ title: 'T', url: 'u' }, { share: async (d) => { sent.push(d); } }), 'shared');
  assert.deepEqual(sent, [{ title: 'T', url: 'u' }]);
  const abort = Object.assign(new Error('dismissed'), { name: 'AbortError' });
  assert.equal(await shareLink({ title: 'T', url: 'u' }, { share: async () => { throw abort; } }), 'dismissed');
  assert.equal(await shareLink({ title: 'T', url: 'u' }, { share: async () => { throw new Error('x'); } }), 'failed');
});
