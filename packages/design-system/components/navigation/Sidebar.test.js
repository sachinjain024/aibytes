import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';

// Bundle JSX for Node; exercise the actual exported component, not a copy.
const result = await build({entryPoints:[new URL('./Sidebar.jsx',import.meta.url).pathname],
  bundle:true,platform:'node',format:'cjs',external:['react'],write:false});
const mod = new Module(import.meta.filename);
mod.filename=import.meta.filename;mod.paths=Module._nodeModulePaths(new URL('.',import.meta.url).pathname);
mod.require=createRequire(import.meta.url);mod._compile(result.outputFiles[0].text,import.meta.filename);
const { Sidebar } = mod.exports;
const base={categories:[{key:'launches',label:'New Products',count:3},{key:'repos',label:'Repos',count:9}],count:12,active:'repos',
  onCategory:()=>{},links:[{label:'X',href:'https://x.com/aibytes'},{label:'Chrome Extension (soon)'}],subscribeUrl:'https://newsletter.aibytes.io/subscribe'};
const render=props=>renderToStaticMarkup(React.createElement(Sidebar,{...base,...props}));

// The fixture is the rail as rendered on main before the Saved entry existed (AIB-75v).
const before=JSON.parse(readFileSync(new URL('./Sidebar.default.json',import.meta.url),'utf8'));

test('without onSaved the rail renders exactly as before the Saved entry existed',()=>{
  assert.equal(render({}),before.rail);
  assert.equal(render({savedCount:4,savedActive:true}),before.rail);
});

const saved=html=>html.slice(html.indexOf('class="sidebar-saved"'),html.indexOf('class="sidebar-footer"'));
test('with onSaved, a LIBRARY section with the Saved row follows the categories, count included at 0',()=>{
  const html=render({onSaved:()=>{},savedCount:0});
  assert.ok(html.indexOf('class="categories"')<html.indexOf('class="sidebar-saved"'));
  assert.ok(html.indexOf('class="sidebar-saved"')<html.indexOf('class="sidebar-footer"'));
  assert.match(saved(html),/<div class="sidebar-label">LIBRARY<\/div>/);
  assert.match(saved(html),/<button class="category"[^>]*>.*Saved.*<span>0<\/span><\/button>/);
  assert.match(saved(render({onSaved:()=>{},savedCount:3})),/<span>3<\/span>/);
  assert.match(saved(render({onSaved:()=>{}})),/<span>0<\/span>/);
});
test('savedActive marks the Saved row as the current page and no category',()=>{
  const html=render({onSaved:()=>{},savedCount:3,savedActive:true});
  assert.match(saved(html),/class="category active" aria-current="page"/);
  assert.equal((html.match(/aria-current/g)||[]).length,1);
  assert.equal((html.match(/category active/g)||[]).length,1);
  const off=render({onSaved:()=>{},savedCount:3});
  assert.match(off,/class="category active" aria-current="true">Repos/);
  assert.doesNotMatch(saved(off),/active|aria-current/);
});
test('the Saved row carries a filled star, drawn in the save colour by CSS',()=>{
  const svg=saved(render({onSaved:()=>{}})).match(/<svg[^>]*>/)[0];
  assert.match(svg,/class="sidebar-saved__star"/);assert.match(svg,/fill="currentColor"/);
});

test('the Subscribe link opens the newsletter in a new tab',()=>{
  const html=renderToStaticMarkup(React.createElement(Sidebar,{categories:[],links:[],subscribeUrl:'https://newsletter.aibytes.io/subscribe'}));
  assert.match(html,/<a class="subscribe-link" href="https:\/\/newsletter.aibytes.io\/subscribe" target="_blank"/);
});

test('an internal link (the Weekly Archive) opens in the same tab, with the archive icon and no outward arrow',()=>{
  const html=render({links:[{label:'Weekly Archive',href:'/weekly',internal:true},{label:'X',href:'https://x.com/aibytes'}]});
  const archive=html.match(/<a href="\/weekly">.*?<\/a>/)[0];
  assert.doesNotMatch(archive,/target=/);assert.doesNotMatch(archive,/link-arrow/);
  assert.match(archive,/Weekly Archive/);
  assert.match(html,/<a href="https:\/\/x\.com\/aibytes" target="_blank" rel="noreferrer">/);
});

test('without promo the rail is byte-for-byte the same, with or without the Saved row (AIB-76n)',()=>{
  assert.equal(render({promo:null}),before.rail);
  assert.equal(render({promo:undefined}),before.rail);
  assert.doesNotMatch(render({onSaved:()=>{}}),/sidebar-promo/);
});

test('promo goes first in the footer, above the links, in its own wrapper',()=>{
  const html=render({promo:React.createElement('div',{className:'box'},'Install')});
  assert.match(html,/<div class="sidebar-footer"><div class="sidebar-promo"><div class="box">Install<\/div><\/div><div class="sidebar-links">/);
});

test('internal and external anchors each receive their own click handler', (t) => {
  const links = [
    {label: 'Archive', href: '/weekly/', internal: true, onClick: t.mock.fn()},
    {label: 'Why this?', href: 'https://newsletter.aibytes.io/about', onClick: t.mock.fn()},
  ];
  // Server-rendered HTML omits handlers, so inspect the rendered React elements.
  const create = t.mock.method(React, 'createElement');
  render({links});
  const anchors = create.mock.calls.map(call => call.result).filter(el => el.type === 'a');
  for (const link of links) {
    const anchor = anchors.find(el => el.props.href === link.href);
    assert.equal(anchor?.props.onClick, link.onClick, link.label);
  }
});
