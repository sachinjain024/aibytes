import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';
import { PANEL, clampWidth, closeOnEscape, enterPanel, escapeListener, isNarrow, leavePanel, nextOpener, openerKeys, panelMax, widthForKey } from './gistPanel.js';

const result = await build({entryPoints:[new URL('./GistPanel.jsx',import.meta.url).pathname],
  bundle:true,platform:'node',format:'cjs',external:['react'],write:false});
const mod = new Module(import.meta.filename);
mod.filename=import.meta.filename;mod.paths=Module._nodeModulePaths(new URL('.',import.meta.url).pathname);
mod.require=createRequire(import.meta.url);mod._compile(result.outputFiles[0].text,import.meta.filename);
const { GistPanel } = mod.exports;

const gist = { slug: 'hn-fixture' };
const render = (props) => renderToStaticMarkup(React.createElement(GistPanel,
  { gist, pageHref: '/gists/hn-fixture', onClose: () => {}, ...props }, React.createElement('p', null, 'inside')));

test('the panel is a complementary region labelled by the gist title, holding its children', () => {
  const html = render({});
  assert.match(html, /^<aside class="gist-panel"[^>]*role="complementary"[^>]*aria-labelledby="gist-title"/);
  assert.match(html, /<div class="gist-panel-scroll"><p>inside<\/p><\/div>/);
  assert.doesNotMatch(html, /aria-modal/);
});
test('the bar links to the gist page and has a labelled close button', () => {
  const html = render({});
  assert.match(html, /<a class="gist-url" href="\/gists\/hn-fixture"[^>]*>aibytes\.io\/gists\/hn-fixture<svg/);
  assert.match(html, /<button type="button" class="ldg-iconbtn" aria-label="Close the gist"/);
});
test('the resize edge is a focusable vertical separator with its value and bounds', () => {
  const html = render({});
  const edge = html.match(/<div class="gist-resize"[^>]*>/)[0];
  assert.match(edge, /role="separator"/);assert.match(edge, /aria-orientation="vertical"/);assert.match(edge, /tabindex="0"/);
  assert.match(edge, /aria-valuenow="460"/);assert.match(edge, /aria-valuemin="360"/);assert.match(edge, /aria-valuemax="750"/);
  assert.match(html, /style="width:460px"/);
});
test('the width the app passes is shown, held between the bounds', () => {
  assert.match(render({ width: 600 }), /aria-valuenow="600"/);
  assert.match(render({ width: 100 }), /aria-valuenow="360"/);
  assert.match(render({ width: 5000 }), /aria-valuenow="750"/);
});
test('the widest the panel may be leaves the feed about 440px, and never passes 760', () => {
  assert.equal(panelMax(1440), 750);
  assert.equal(panelMax(1920), 760);
  assert.equal(panelMax(1100), 410);
  assert.equal(panelMax(900), 360, 'the floor wins on a small screen');
  assert.equal(clampWidth(1000, 1440), 750);
  assert.equal(clampWidth(200, 1440), 360);
  assert.equal(clampWidth(500.4, 1440), 500);
});
test('arrow keys change the width within bounds; shift is a bigger step; Home and End are the ends', () => {
  const w = (key, shift, width = 460) => widthForKey(key, shift, width, 1440);
  assert.equal(w('ArrowLeft', false), 480);
  assert.equal(w('ArrowRight', false), 440);
  assert.equal(w('ArrowLeft', true), 540);
  assert.equal(w('ArrowRight', true), 380);
  assert.equal(w('ArrowLeft', false, 750), 750, 'stops at the widest');
  assert.equal(w('ArrowRight', false, 360), 360, 'stops at the narrowest');
  assert.equal(w('Home', false), 750);
  assert.equal(w('End', false), 360);
  assert.equal(w('a', false), null);
  assert.equal(w('Tab', false), null);
});
test('Escape calls onClose and nothing else does', () => {
  let closed = 0;
  assert.equal(closeOnEscape({ key: 'Escape' }, () => closed++), true);
  assert.equal(closed, 1);
  assert.equal(closeOnEscape({ key: 'Enter' }, () => closed++), false);
  assert.equal(closeOnEscape({ key: 'a' }, () => closed++), false);
  assert.equal(closed, 1);
});
test('the Escape listener bound on mount calls the onClose of the latest render, not the first', () => {
  // The panel stays mounted while the app moves from item to item, and the app's
  // onClose changes with what it closes (AIB-173i review): the listener reads it through a ref.
  const latest = { current: () => calls.push('first') };
  const calls = [];
  const onKey = escapeListener(latest);
  latest.current = () => calls.push('after a move');
  onKey({ key: 'Escape' });
  onKey({ key: 'j' });
  assert.deepEqual(calls, ['after a move']);
  latest.current = undefined;
  assert.doesNotThrow(() => onKey({ key: 'Escape' }));
});
test('at 760px and under the panel is a sheet with no resize edge', () => {
  assert.equal(isNarrow(760), true);
  assert.equal(isNarrow(761), false);
  assert.equal(isNarrow(390), true);
  assert.equal(PANEL.def, 460);
});

test('focus returns to the card last clicked: a new opener is taken from a card outside the panel only', () => {
  const card = { id: 'b' }, first = { id: 'a' }, body = { id: 'body' };
  const card2 = { id: 'in' };
  const panelEl = { contains: (el) => el === card2 };
  assert.equal(nextOpener(first, card, panelEl, body), card, 'switching to another card');
  assert.equal(nextOpener(first, card2, panelEl, body), first, 'focus inside the panel is not an opener');
  assert.equal(nextOpener(first, body, panelEl, body), first, 'focus lost to the page keeps the old opener');
  assert.equal(nextOpener(first, null, panelEl, body), first);
  assert.equal(nextOpener(null, card, panelEl, body), card);
});

test('the opener is retaken when another card opens the same gist, not only when the gist changes', () => {
  assert.notDeepEqual(openerKeys('gh-x', 'card-a'), openerKeys('gh-x', 'card-b'), 'same gist, another card');
  assert.notDeepEqual(openerKeys('gh-x', 'card-a'), openerKeys('hn-y', 'card-a'), 'another gist');
  assert.deepEqual(openerKeys('gh-x', 'card-a'), openerKeys('gh-x', 'card-a'));
  assert.deepEqual(openerKeys('gh-x', undefined), ['gh-x', null], 'no card: a reload or shared link');
  assert.match(render({ openerKey: 'card-b' }), /gist-panel/, 'the prop is accepted');
});

test('the panel retakes its opener on the card as well as the gist (a guard: effects cannot run in these tests)', () => {
  const source = readFileSync(new URL('./GistPanel.jsx', import.meta.url), 'utf8');
  assert.match(source, /nextOpener\([^)]*\);\s*\}, openerKeys\(gist\.slug, openerKey\)\);/);
});

// AIB-173i: the nav slot in the bar, and opening without taking focus.
test('nav renders in the bar after the page link and before the close button', () => {
  const html = render({ nav: React.createElement('span', { className: 'nav-probe' }, '4 of 33') });
  const bar = html.slice(html.indexOf('gist-panel-bar'), html.indexOf('gist-panel-scroll'));
  assert.ok(bar.indexOf('gist-url') < bar.indexOf('nav-probe'), 'after the link');
  assert.ok(bar.indexOf('nav-probe') < bar.indexOf('Close the gist'), 'before ×');
  assert.doesNotMatch(render({}), /nav-probe/);
});
test('autoFocus (the default) moves focus into the panel and remembers the opener; false leaves focus where it is', () => {
  const calls = [];
  const panelEl = { focus: () => calls.push('panel') };
  const card = { id: 'card' };
  assert.equal(enterPanel(true, card, panelEl), card);
  assert.deepEqual(calls, ['panel']);
  assert.equal(enterPanel(false, card, panelEl), null, 'no opener to return to');
  assert.deepEqual(calls, ['panel'], 'focus not moved');
});
test('closing returns focus only to an opener still on the page', () => {
  const calls = [];
  leavePanel({ isConnected: true, focus: () => calls.push('back') });
  leavePanel({ isConnected: false, focus: () => calls.push('gone') });
  leavePanel(null);
  assert.deepEqual(calls, ['back']);
});
test('the panel goes through enterPanel with its autoFocus prop, and only tracks an opener when it took one', () => {
  const source = readFileSync(new URL('./GistPanel.jsx', import.meta.url), 'utf8');
  assert.match(source, /autoFocus = true/);
  assert.match(source, /enterPanel\(autoFocus, document\.activeElement, panel\.current\)/);
  assert.match(source, /leavePanel\(opener\.current\)/);
});
