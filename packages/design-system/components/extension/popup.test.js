// The popup's pieces (AIB-76n ledger-extension-ui; picks A2 and D2).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';

async function load(file) {
  const result = await build({entryPoints:[new URL(file,import.meta.url).pathname],
    bundle:true,platform:'node',format:'cjs',external:['react'],write:false,loader:{'.jsx':'jsx'}});
  const mod = new Module(import.meta.filename);
  mod.filename=import.meta.filename;mod.paths=Module._nodeModulePaths(new URL('.',import.meta.url).pathname);
  mod.require=createRequire(import.meta.url);mod._compile(result.outputFiles[0].text,import.meta.filename);
  return mod.exports;
}
const { PopupHeader } = await load('./PopupHeader.jsx');
const { PopupFooter } = await load('./PopupFooter.jsx');
const { PopupGistBar } = await load('./PopupGistBar.jsx');
const { PopupActionBar } = await load('./PopupActionBar.jsx');
const h = (C, props, ...kids) => renderToStaticMarkup(React.createElement(C, props, ...kids));
const noop = () => {};

test('the header has the compact wordmark and the edition date', () => {
  const html = h(PopupHeader, { date: 'Wed, Aug 27', savedCount: 3, onToggleSaved: noop, onSignIn: noop });
  assert.match(html, /^<header class="ldg-popup-head">/);
  assert.match(html, /ldg-wordmark--compact/);
  assert.match(html, /<span class="ldg-popup-head__date">Wed, Aug 27<\/span>/);
});

test('the theme toggle comes before the star: a moon in light, a sun in dark, named for the switch', () => {
  const light = h(PopupHeader, { onToggleTheme: noop, savedCount: 2, onToggleSaved: noop });
  assert.match(light, /<button type="button" class="ldg-popup-theme" aria-label="Switch to dark theme">/);
  assert.ok(light.indexOf('ldg-popup-theme') < light.indexOf('ldg-popup-saved'), 'the toggle is before the star');
  const dark = h(PopupHeader, { theme: 'dark', onToggleTheme: noop, labels: { toLight: 'Hell' } });
  assert.match(dark, /class="ldg-popup-theme" aria-label="Hell"/);
  const glyph = (html) => html.match(/class="ldg-popup-theme"[\s\S]*?(<svg[\s\S]*?<\/svg>)/)[1];
  assert.notEqual(glyph(light), glyph(dark), 'moon and sun differ');
  assert.doesNotMatch(h(PopupHeader, {}), /ldg-popup-theme/, 'no toggle without onToggleTheme');
});

test('the saved toggle (A2) is a star and the count, pressed when Saved shows', () => {
  const off = h(PopupHeader, { savedCount: 3, onToggleSaved: noop });
  assert.match(off, /<button type="button" class="ldg-popup-saved" aria-pressed="false" aria-label="Saved items">/);
  assert.match(off, /<span class="ldg-popup-saved__n">3<\/span>/);
  const on = h(PopupHeader, { savedCount: 0, savedActive: true, onToggleSaved: noop, labels: { saved: 'Gespeichert' } });
  assert.match(on, /class="ldg-popup-saved ldg-popup-saved--on" aria-pressed="true" aria-label="Gespeichert"/);
  assert.match(on, />0<\/span>/);
  assert.doesNotMatch(h(PopupHeader, { savedCount: 3 }), /ldg-popup-saved/, 'no toggle without onToggleSaved');
});

test('signed out it offers Sign in; signed in the avatar replaces it', () => {
  const out = h(PopupHeader, { onSignIn: noop });
  assert.match(out, /<button type="button" class="ldg-popup-signin">Sign in<\/button>/);
  assert.match(h(PopupHeader, { onSignIn: noop, labels: { signIn: 'Anmelden' } }), />Anmelden<\/button>/);
  const signedIn = h(PopupHeader, { onSignIn: noop, onSignOut: noop, user: { name: 'Demo Reader', email: 'demo@example.com' } });
  assert.doesNotMatch(signedIn, /ldg-popup-signin/);
  assert.match(signedIn, /<button type="button" class="account" aria-label="Account: Demo Reader" aria-haspopup="menu" aria-expanded="false">/);
  assert.match(signedIn, /<span class="account__initial" aria-hidden="true">D<\/span>/);
});

test('the footer is the meta at the left and the link at the right', () => {
  const html = h(PopupFooter, { meta: 'Aug 27 · 28 items' }, React.createElement('a', { href: '#' }, 'View on Web'));
  assert.equal(html, '<div class="ldg-popup-foot"><span class="ldg-popup-foot__meta">Aug 27 · 28 items</span><a href="#">View on Web</a></div>');
});

test('the gist bar (D2) has one back button', () => {
  assert.equal(h(PopupGistBar, { onBack: noop }), '<div class="ldg-popup-gistbar"><button type="button" class="ldg-popup-back">← Today</button></div>');
  assert.match(h(PopupGistBar, { backLabel: '← Saved', onBack: noop }), />← Saved<\/button>/);
});

test('the gist bar in All items mode (AIB-173i, G1): All items at the left, then "3 of 33" and up and down', () => {
  const html = h(PopupGistBar, { onAll: noop, pos: { n: 3, total: 33 }, onPrev: noop, onNext: noop });
  assert.match(html, /^<div class="ldg-popup-gistbar ldg-popup-gistbar--all"><button type="button" class="ldg-popup-back ldg-popup-all"><svg/);
  assert.match(html, /All items<\/button><span class="ldg-popup-gistbar__pos"[^>]*>3 of 33<\/span>/);
  assert.match(html, /<button type="button" class="ldg-iconbtn ldg-popup-gistbar__nav" aria-label="Previous item" data-tip="Previous item">/);
  assert.match(html, /<button type="button" class="ldg-iconbtn ldg-popup-gistbar__nav" aria-label="Next item" data-tip="Next item">/);
  assert.doesNotMatch(html, /←/, 'no back button in this mode');
});
test('All items mode disables up on the first item and down on the last; its strings are props', () => {
  assert.match(h(PopupGistBar, { onAll: noop, pos: { n: 1, total: 33 }, onPrev: noop, onNext: noop }), /aria-label="Previous item" data-tip="Previous item" aria-disabled="true"/);
  assert.match(h(PopupGistBar, { onAll: noop, pos: { n: 33, total: 33 }, onPrev: noop, onNext: noop }), /aria-label="Next item" data-tip="Next item" aria-disabled="true"/);
  for (const n of [1, 33]) assert.doesNotMatch(h(PopupGistBar, { onAll: noop, pos: { n, total: 33 }, onPrev: noop, onNext: noop }), /disabled=""/, 'never disabled: focus stays');
  const de = h(PopupGistBar, { onAll: noop, pos: { n: 3, total: 33 }, onPrev: noop, onNext: noop, labels: { all: 'Alle', pos: '{n}/{total}', prev: 'Zurück', next: 'Weiter' } });
  assert.match(de, /Alle<\/button>/);assert.match(de, />3\/33</);assert.match(de, /aria-label="Zurück"/);assert.match(de, /aria-label="Weiter"/);
});

test('copyHref adds Copy link before the link; without it the bar is unchanged', () => {
  const html = h(PopupActionBar, { onToggleSave: noop, copyHref: 'https://aibytes.io/gists/x/' }, React.createElement('a', { href: '#' }, 'View on Web'));
  assert.match(html, /<span class="ldg-popup-actions__label">Save<\/span><span class="ldg-copylink"><button type="button" class="ldg-iconbtn ldg-copylink__btn" aria-label="Copy link"/);
  assert.ok(html.indexOf('ldg-copylink') < html.indexOf('View on Web'));
  assert.match(h(PopupActionBar, { onToggleSave: noop, copyHref: 'u', labels: { copy: 'Link kopieren', copied: 'Kopiert' } }), /aria-label="Link kopieren"/);
  assert.doesNotMatch(h(PopupActionBar, { onToggleSave: noop }), /ldg-copylink|ldg-share/);
});

test('the action bar (D2) is the star, Save or Saved, and the link', () => {
  const off = h(PopupActionBar, { onToggleSave: noop }, React.createElement('a', { href: '#' }, 'View on Web'));
  assert.match(off, /^<div class="ldg-popup-actions"><button type="button" class="ldg-star" aria-label="Save" aria-pressed="false">/);
  assert.match(off, /<span class="ldg-popup-actions__label">Save<\/span><a href="#">View on Web<\/a><\/div>$/);
  const on = h(PopupActionBar, { saved: true, onToggleSave: noop, labels: { saved: 'Gespeichert' } });
  assert.match(on, /ldg-star--saved/);
  assert.match(on, />Gespeichert<\/span>/);
});

const buttons = (el, out = []) => { if (!el || typeof el !== 'object') return out; if (Array.isArray(el)) { el.forEach(e => buttons(e, out)); return out; }
  if (el.type === 'button') out.push(el); buttons(el.props && el.props.children, out); return out; };
const byLabel = (el, label) => buttons(el).find(b => b.props['aria-label'] === label);
test('All items mode: at an end the marked button does nothing when pressed', () => {
  const calls = []; const onPrev = () => calls.push('prev'); const onNext = () => calls.push('next');
  const first = PopupGistBar({ onAll: noop, pos: { n: 1, total: 33 }, onPrev, onNext });
  byLabel(first, 'Previous item').props.onClick?.(); byLabel(first, 'Next item').props.onClick?.();
  const last = PopupGistBar({ onAll: noop, pos: { n: 33, total: 33 }, onPrev, onNext });
  byLabel(last, 'Next item').props.onClick?.(); byLabel(last, 'Previous item').props.onClick?.();
  assert.deepEqual(calls, ['next', 'prev']);
});
test('All items mode: the position is a polite, atomic live region', () => {
  assert.match(h(PopupGistBar, { onAll: noop, pos: { n: 3, total: 33 } }), /<span class="ldg-popup-gistbar__pos" aria-live="polite" aria-atomic="true">3 of 33<\/span>/);
});
test('an aria-disabled nav button looks disabled and keeps a flat hover', () => {
  const css = readFileSync(new URL('../components.css', import.meta.url), 'utf8');
  assert.match(css, /\.ldg-iconbtn\[aria-disabled="true"\][^{]*\{[^}]*color:var\(--disabled\)[^}]*cursor:not-allowed/);
  for (const cls of ['ldg-gistnav__btn', 'ldg-popup-gistbar__nav', 'ldg-reader-bar__nav .ldg-iconbtn'])
    assert.ok(css.includes(`.${cls}[aria-disabled="true"]:hover`), cls);
});
