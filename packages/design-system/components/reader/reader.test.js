// The phone reader's pieces (AIB-173i, E2 and F2), server rendered.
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
const { ReaderBar } = await load('./ReaderBar.jsx');
const { ReaderSlide } = await load('./ReaderSlide.jsx');
const { ReaderTabs } = await load('./ReaderTabs.jsx');
const { ReaderEnd } = await load('./ReaderEnd.jsx');
const h = (C, props) => renderToStaticMarkup(React.createElement(C, props));
const noop = () => {};

const item = { id: 'gh-officecli', title: 'OfficeCLI', summary: 'Create and edit Word files from the command line.', url: 'https://github.com/x/officecli',
  source: 'github', source_url: 'https://github.com/x/officecli', category: 'repos', image: { type: 'none' }, signals: { stars_gained: 6400 } };
const gist = { schema_version: 1, slug: 'gh-officecli', kind: 'repo', source: 'github', title: 'OfficeCLI', image: { type: 'none' }, depth: 'full',
  lede: 'OfficeCLI edits Office files from a shell.', sections: [{ key: 'key_points', points: ['One binary.'] }], stats: {}, stats_as_of: '2026-12-08T08:00:00Z',
  links: [{ role: 'destination', title: 'GitHub', url: 'https://github.com/x/officecli' }], appearances: [{ item_id: 'gh-officecli', edition_date: '2026-12-08' }] };

// ReaderBar
test('the bar: the logo, "3 of 33", then up and down named Previous item and Next item, and a progress line', () => {
  const html = h(ReaderBar, { n: 3, total: 33, onPrev: noop, onNext: noop });
  assert.match(html, /^<div class="ldg-reader-top"><header class="ldg-reader-bar">/);
  assert.match(html, /class="ldg-reader-bar__brand"[^>]*href="\/"/);
  assert.match(html, /<svg[^>]*class="logo-mark"/, 'the raised BrandIcon, as in AppHeader');
  assert.doesNotMatch(html, /M14 2 3 17h8/, 'not the old flat bolt');
  assert.match(html, /<span class="ldg-reader-bar__pos"[^>]*>3 of 33<\/span>/);
  assert.match(html, /aria-label="Previous item"/);assert.match(html, /aria-label="Next item"/);
  assert.match(html, /<div class="ldg-reader-progress" aria-hidden="true"><span style="width:9\.\d+%"><\/span><\/div>/);
});
const buttons = (el, out = []) => { if (!el || typeof el !== 'object') return out; if (Array.isArray(el)) { el.forEach(e => buttons(e, out)); return out; }
  if (el.type === 'button') out.push(el); buttons(el.props && el.props.children, out); return out; };
const byLabel = (el, label) => buttons(el).find(b => b.props['aria-label'] === label);
test('up is aria-disabled on the first item and down on the last, unless the app says otherwise; never disabled, so focus stays', () => {
  assert.match(h(ReaderBar, { n: 1, total: 33, onPrev: noop, onNext: noop }), /aria-label="Previous item" aria-disabled="true"/);
  assert.match(h(ReaderBar, { n: 33, total: 33, onPrev: noop, onNext: noop }), /aria-label="Next item" aria-disabled="true"/);
  assert.doesNotMatch(h(ReaderBar, { n: 33, total: 33, canNext: true, onPrev: noop, onNext: noop }), /aria-label="Next item" aria-disabled/);
  for (const n of [1, 33]) assert.doesNotMatch(h(ReaderBar, { n, total: 33, onPrev: noop, onNext: noop }), /disabled=""/);
});
test('at an end the reader bar\'s marked button does nothing when pressed', () => {
  const calls = []; const onPrev = () => calls.push('prev'); const onNext = () => calls.push('next');
  const first = ReaderBar({ n: 1, total: 33, onPrev, onNext });
  byLabel(first, 'Previous item').props.onClick?.(); byLabel(first, 'Next item').props.onClick?.();
  const last = ReaderBar({ n: 33, total: 33, onPrev, onNext });
  byLabel(last, 'Next item').props.onClick?.(); byLabel(last, 'Previous item').props.onClick?.();
  assert.deepEqual(calls, ['next', 'prev']);
});
test('the reader bar\'s position is a polite, atomic live region', () => {
  assert.match(h(ReaderBar, { n: 3, total: 33, onPrev: noop, onNext: noop }), /<span class="ldg-reader-bar__pos" aria-live="polite" aria-atomic="true">3 of 33<\/span>/);
});
test('the bar strings are props, and pos replaces the position', () => {
  const html = h(ReaderBar, { n: 3, total: 33, onPrev: noop, onNext: noop, posLabel: '{n}/{total}', prevLabel: 'Zurück', nextLabel: 'Weiter' });
  assert.match(html, />3\/33</);assert.match(html, /aria-label="Zurück"/);assert.match(html, /aria-label="Weiter"/);
  assert.match(h(ReaderBar, { n: 34, total: 33, pos: 'Mon, Dec 8', onPrev: noop, onNext: noop }), /__pos"[^>]*>Mon, Dec 8</);
});

// ReaderSlide
test('a slide with a gist is the whole gist, then the pinned action row: Save, Share, Copy link, Open {source}', () => {
  const html = h(ReaderSlide, { item, gist, shareUrl: 'https://aibytes.io/gists/gh-officecli/', saved: false, onToggleSave: noop });
  assert.match(html, /^<article class="ldg-reader-slide" aria-label="OfficeCLI">/);
  assert.match(html, /class="gist gist--panel"/);
  const acts = html.slice(html.indexOf('ldg-reader-acts'));
  assert.ok(acts.indexOf('ldg-star') < acts.indexOf('ldg-copylink'), 'save before copy link');
  assert.match(acts, /<span class="ldg-reader-acts__label">Save<\/span>/);
  assert.match(acts, /class="ldg-reader-acts__source" href="https:\/\/github\.com\/x\/officecli[^"]*" target="_blank" rel="noopener noreferrer">Open GitHub/);
  assert.match(h(ReaderSlide, { item, gist, shareUrl: 'u', saved: true, onToggleSave: noop }), />Saved<\/span>/);
});
test('each slide gives its gist title an id of its own, so slides side by side never repeat one', () => {
  const html = h(ReaderSlide, { item, gist, shareUrl: 'u' });
  assert.match(html, /<h2 class="gist-title" id="gist-title-gh-officecli">/);
  assert.doesNotMatch(html, /id="gist-title"/);
});
test('a slide without a gist shows the source row, the title and the summary', () => {
  const html = h(ReaderSlide, { item, shareUrl: 'u' });
  assert.doesNotMatch(html, /class="gist /);
  assert.match(html, /<div class="ldg-reader-src">/);
  assert.match(html, /<h2 class="ldg-reader-title">OfficeCLI<\/h2>/);
  assert.match(html, /<p class="ldg-reader-summary">Create and edit Word files from the command line\.<\/p>/);
  assert.doesNotMatch(html, /ldg-star/, 'no save without onToggleSave');
});
test('the first slide can carry the swipe hint; every slide string is a prop', () => {
  assert.doesNotMatch(h(ReaderSlide, { item, shareUrl: 'u' }), /ldg-reader-hint/);
  assert.match(h(ReaderSlide, { item, shareUrl: 'u', hint: true }), /<p class="ldg-reader-hint" aria-hidden="true">.*Swipe up for the next item<\/p>/);
  const html = h(ReaderSlide, { item, shareUrl: 'u', hint: true, onToggleSave: noop, labels: { swipe: 'Wischen', source: '{source} öffnen', save: 'Merken', copy: 'Link kopieren' } });
  assert.match(html, /Wischen/);assert.match(html, />GitHub öffnen/);assert.match(html, />Merken</);assert.match(html, /aria-label="Link kopieren"/);
});

// ReaderTabs
test('the tabs: a tablist of Read and All items, the current one selected', () => {
  const html = h(ReaderTabs, { current: 'read', onRead: noop, onAll: noop });
  assert.match(html, /^<div class="ldg-reader-tabs"><div role="tablist"[^>]*class="ldg-reader-tabs__list">/);
  assert.match(html, /<button type="button" role="tab" aria-selected="true" tabindex="0"[^>]*>Read<\/button>/);
  assert.match(html, /<button type="button" role="tab" aria-selected="false" tabindex="-1"[^>]*>All items<\/button>/);
  assert.match(h(ReaderTabs, { current: 'all', onRead: noop, onAll: noop, labels: { read: 'Lesen', all: 'Alle' } }), /aria-selected="true" tabindex="0"[^>]*>Alle</);
});

// ReaderEnd
test('the end: the edition, how many were read, See all items and Back to the first item', () => {
  const html = h(ReaderEnd, { date: 'Dec 8', read: 12, total: 33, onList: noop, onTop: noop });
  assert.match(html, /<h2 class="ldg-reader-end__title">That&#x27;s the Dec 8 edition\.<\/h2>/);
  assert.match(html, /<p class="ldg-reader-end__body">12 of 33 read\.<\/p>/);
  assert.match(html, /class="ldg-btn ldg-btn--primary"[^>]*>See all items</);
  assert.match(html, /class="ldg-btn ldg-btn--ghost"[^>]*>Back to the first item</);
  assert.match(h(ReaderEnd, { date: 'D', read: 1, total: 2, onList: noop, onTop: noop, labels: { title: 'Ende {date}', body: '{read}/{total}', list: 'Liste', top: 'Anfang' } }), /Ende D[\s\S]*1\/2[\s\S]*Liste[\s\S]*Anfang/);
});

test('the reader turns off smooth scrolling and the hint nudge under reduced motion', () => {
  const css = readFileSync(new URL('../components.css', import.meta.url), 'utf8');
  const reader = css.slice(css.indexOf('/* The phone reader (AIB-173i'));
  assert.match(reader, /\.ldg-reader\{[^}]*scroll-snap-type:y/);
  assert.match(reader, /\.ldg-reader-slide\{[^}]*scroll-snap-align:start/);
  assert.match(reader, /\.ldg-reader-acts\{[^}]*position:sticky/);
  assert.match(reader, /@media \(prefers-reduced-motion:reduce\)\{[^@]*\.ldg-reader\{scroll-behavior:auto\}[^@]*\.ldg-reader-hint\{animation:none\}/);
  assert.doesNotMatch(reader, /#[0-9a-fA-F]{3,8}\b/, 'tokens only');
});

// PR #93 review, 7 and 8.
test('the tablist has a name (default Views), said once (no landmark around it); aria-controls passes through when given', () => {
  const html = h(ReaderTabs, { current: 'read', onRead: noop, onAll: noop });
  assert.match(html, /^<div class="ldg-reader-tabs"><div role="tablist" aria-label="Views" class="ldg-reader-tabs__list">/);
  assert.match(h(ReaderTabs, { onRead: noop, onAll: noop, label: 'Ansichten' }), /<div class="ldg-reader-tabs"><div role="tablist" aria-label="Ansichten"/);
  assert.doesNotMatch(html, /aria-controls/);
  const ids = h(ReaderTabs, { onRead: noop, onAll: noop, readPanel: 'p-read', allPanel: 'p-all' });
  assert.match(ids, /aria-controls="p-read"[^>]*>Read</);
  assert.match(ids, /aria-controls="p-all"[^>]*>All items</);
});
test('the swipe hint nudges three times, then rests', () => {
  const css = readFileSync(new URL('../components.css', import.meta.url), 'utf8');
  const hint = css.match(/\.ldg-reader-hint\{([^}]*)\}/)[1];
  assert.match(hint, /animation:ldg-reader-nudge [^;]* 3(;|$)/);
  assert.doesNotMatch(hint, /infinite/);
});
