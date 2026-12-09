import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import Module from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';

const result = await build({entryPoints:[new URL('./ReadTick.jsx',import.meta.url).pathname],
  bundle:true,platform:'node',format:'cjs',external:['react'],write:false});
const mod = new Module(import.meta.filename);
mod.filename=import.meta.filename;mod.paths=Module._nodeModulePaths(new URL('.',import.meta.url).pathname);
mod.require=createRequire(import.meta.url);mod._compile(result.outputFiles[0].text,import.meta.filename);
const { ReadTick } = mod.exports;
const render=props=>renderToStaticMarkup(React.createElement(ReadTick,{onMarkUnread:()=>{},...props}));

test('a button named and tipped Mark as unread, with an 8px check drawn inside',()=>{
  const html=render({});
  assert.match(html,/^<button type="button" class="ldg-readtick" aria-label="Mark as unread" data-tip="Mark as unread">/);
  assert.match(html,/<svg[^>]*width="8" height="8"[^>]*aria-hidden="true"/);
});
test('the label is a prop',()=>{
  assert.match(render({label:'Als ungelesen markieren'}),/aria-label="Als ungelesen markieren" data-tip="Als ungelesen markieren"/);
});
test('nothing is drawn without onMarkUnread',()=>{
  assert.equal(render({onMarkUnread:undefined}),'');
});
