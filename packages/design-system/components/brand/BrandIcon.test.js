import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';
import { brandIconSvg, brandIconVariant } from './brandIcon.js';

// Bundle JSX for Node; exercise the actual exported components, not copies.
async function load(file) {
  const result = await build({ entryPoints: [new URL(file, import.meta.url).pathname],
    bundle: true, platform: 'node', format: 'cjs', external: ['react'], write: false });
  const mod = new Module(import.meta.filename);
  mod.filename = import.meta.filename; mod.paths = Module._nodeModulePaths(new URL('.', import.meta.url).pathname);
  mod.require = createRequire(import.meta.url); mod._compile(result.outputFiles[0].text, import.meta.filename);
  return mod.exports;
}
const { BrandIcon } = await load('./BrandIcon.jsx');
const { Wordmark } = await load('./Wordmark.jsx');
const render = (props) => renderToStaticMarkup(React.createElement(BrandIcon, props));

// The raised icon has a white tile under the blue; the small one (S2, AIB-173i) has none.
const isRaised = (html) => html.includes('fill="#fff"') && /<rect[^>]*x="2" y="2"[^>]*fill="#fff"/.test(html);

test('under 48px it picks the small form, at 48px and up the raised one', () => {
  for (const size of [16, 20, 32, 47]) assert.equal(brandIconVariant(size), 'small', `${size}px`);
  for (const size of [48, 128, 180]) assert.equal(brandIconVariant(size), 'raised', `${size}px`);
  assert.ok(!isRaised(render({ size: 32 })), '32px renders small');
  assert.ok(isRaised(render({ size: 48 })), '48px renders raised');
});

test('an explicit variant wins over the size', () => {
  assert.ok(isRaised(render({ size: 24, variant: 'raised' })));
  assert.ok(!isRaised(render({ size: 128, variant: 'small' })));
});

test('the small form is S2: the blue tile on its orange shadow, no white outline', () => {
  const html = render({ size: 16 });
  assert.match(html, /<rect x="4" y="4" width="28" height="28" rx="7" fill="#ff7a00"/);
  assert.match(html, /<rect x="0" y="0" width="28" height="28" rx="7" fill="#285ed1"/);
  assert.doesNotMatch(html, /<rect[^>]*fill="#fff"/);
});

test('it is a logo: the store icon\'s fixed colours, never theme tokens', () => {
  for (const variant of ['raised', 'small']) {
    const html = render({ size: 32, variant });
    for (const colour of ['#285ed1', '#ff7a00', '#fff']) assert.ok(html.includes(`fill="${colour}"`), `${variant} has ${colour}`);
    assert.doesNotMatch(html, /var\(--|currentColor/);
  }
});

test('it is decoration by default, hidden from screen readers, at the size asked', () => {
  const html = render({ size: 24 });
  assert.match(html, /^<svg [^>]*aria-hidden="true"/);
  assert.match(html, /width="24" height="24"/);
  assert.match(html, /viewBox="0 0 32 32"/);
  assert.doesNotMatch(html, /role="img"/);
});

test('with a title it is a named image', () => {
  const html = render({ size: 16, title: 'aiBytes_' });
  assert.match(html, /role="img"/);
  assert.match(html, /aria-label="aiBytes_"/);
  assert.doesNotMatch(html, /aria-hidden/);
});

test('the component and the file generator draw from one source', () => {
  for (const [size, variant] of [[16, 'small'], [32, 'small'], [48, 'raised'], [128, 'raised']]) {
    const file = brandIconSvg({ size });
    const html = render({ size });
    const shapes = (s) => s.match(/<(rect|path)[^>]*>/g).map((t) => t.replace(/\s*\/?>$/, ''));
    assert.deepEqual(shapes(html), shapes(file), `${size}px ${variant}`);
    assert.match(file, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  }
});

test('the wordmark leads with the raised icon in place of the ⚡', () => {
  for (const variant of ['full', 'compact']) {
    const html = renderToStaticMarkup(React.createElement(Wordmark, { variant }));
    assert.doesNotMatch(html, /⚡/);
    assert.ok(isRaised(html), `${variant} draws the raised icon`);
    assert.match(html, /aiBytes<em>_<\/em>/);
  }
});

test('BrandIcon.jsx exports the helpers its .d.ts declares', async () => {
  const mod = await load('./BrandIcon.jsx');
  assert.equal(typeof mod.brandIconSvg, 'function');
  assert.equal(mod.brandIconSvg({ size: 16 }), brandIconSvg({ size: 16 }));
  assert.equal(mod.brandIconVariant(16), brandIconVariant(16));
});
