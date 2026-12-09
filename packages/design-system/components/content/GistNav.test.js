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
  assert.match(html,/<span class="ldg-gistnav__pos"[^>]*>4 of 33<\/span>/);
  assert.match(html,/<button type="button" class="ldg-iconbtn ldg-gistnav__btn" aria-label="Previous item" data-tip="Previous item">/);
  assert.match(html,/<button type="button" class="ldg-iconbtn ldg-gistnav__btn" aria-label="Next item" data-tip="Next item">/);
  assert.ok(html.indexOf('Previous item')<html.indexOf('Next item'));
  assert.doesNotMatch(html,/disabled/);
});
// The ends of the list (PR #93 review): aria-disabled, not disabled, so a
// keyboard user who presses Next item onto the last item keeps focus on it.
const buttons=(el,out=[])=>{if(!el||typeof el!=='object')return out;if(Array.isArray(el)){el.forEach(e=>buttons(e,out));return out;}
  if(el.type==='button')out.push(el);buttons(el.props&&el.props.children,out);return out;};
const byLabel=(el,label)=>buttons(el).find(b=>b.props['aria-label']===label);
test('the first item marks up aria-disabled, the last marks down; neither uses disabled, so focus stays',()=>{
  assert.match(render({n:1}),/aria-label="Previous item" data-tip="Previous item" aria-disabled="true"/);
  assert.doesNotMatch(render({n:1}),/aria-label="Next item" data-tip="Next item" aria-disabled/);
  assert.match(render({n:33}),/aria-label="Next item" data-tip="Next item" aria-disabled="true"/);
  for(const n of [1,33])assert.doesNotMatch(render({n}),/disabled=""/);
});
test('at an end the marked button does nothing when pressed; the other still moves',()=>{
  const calls=[];const onPrev=()=>calls.push('prev');const onNext=()=>calls.push('next');
  const first=GistNav({n:1,total:33,onPrev,onNext});
  byLabel(first,'Previous item').props.onClick?.();byLabel(first,'Next item').props.onClick?.();
  const last=GistNav({n:33,total:33,onPrev,onNext});
  byLabel(last,'Next item').props.onClick?.();byLabel(last,'Previous item').props.onClick?.();
  assert.deepEqual(calls,['next','prev']);
});
test('the position is a polite, atomic live region, so a move is announced',()=>{
  assert.match(render({}),/<span class="ldg-gistnav__pos" aria-live="polite" aria-atomic="true">4 of 33<\/span>/);
});
test('every string is a prop',()=>{
  const html=render({posLabel:'{n}/{total}',prevLabel:'Zurück',nextLabel:'Weiter'});
  assert.match(html,/>4\/33</);assert.match(html,/aria-label="Zurück"/);assert.match(html,/aria-label="Weiter"/);
});
