import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';

const result = await build({entryPoints:[new URL('./GistNav.jsx',import.meta.url).pathname],
  bundle:true,platform:'node',format:'cjs',external:['react'],write:false});
const mod = new Module(import.meta.filename);
mod.filename=import.meta.filename;mod.paths=Module._nodeModulePaths(new URL('.',import.meta.url).pathname);
mod.require=createRequire(import.meta.url);mod._compile(result.outputFiles[0].text,import.meta.filename);
const { GistNav } = mod.exports;
const noop=()=>{};
const render=props=>renderToStaticMarkup(React.createElement(GistNav,{n:4,total:33,onPrev:noop,onNext:noop,...props}));

test('the position, then up and down buttons named Previous item and Next item',()=>{
  const html=render({});
  assert.match(html,/^<div class="ldg-gistnav">/);
  assert.match(html,/<span class="ldg-gistnav__pos">4 of 33<\/span>/);
  assert.match(html,/<button type="button" class="ldg-iconbtn ldg-gistnav__btn" aria-label="Previous item" data-tip="Previous item">/);
  assert.match(html,/<button type="button" class="ldg-iconbtn ldg-gistnav__btn" aria-label="Next item" data-tip="Next item">/);
  assert.ok(html.indexOf('Previous item')<html.indexOf('Next item'));
  assert.doesNotMatch(html,/disabled/);
});
test('the first item disables up, the last disables down',()=>{
  assert.match(render({n:1}),/aria-label="Previous item" data-tip="Previous item" disabled=""/);
  assert.doesNotMatch(render({n:1}),/aria-label="Next item" data-tip="Next item" disabled/);
  assert.match(render({n:33}),/aria-label="Next item" data-tip="Next item" disabled=""/);
});
test('every string is a prop',()=>{
  const html=render({posLabel:'{n}/{total}',prevLabel:'Zurück',nextLabel:'Weiter'});
  assert.match(html,/>4\/33</);assert.match(html,/aria-label="Zurück"/);assert.match(html,/aria-label="Weiter"/);
});
