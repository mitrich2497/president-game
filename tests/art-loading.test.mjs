import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('public artwork warms once per URL, retries failures and respects data saving',async t=>{
 const images=[];
 const link={effectiveType:'4g',saveData:true};
 globalThis.__COMPACT_ART__=true;
 globalThis.document={hidden:false};
 globalThis.Image=class {constructor(){images.push(this)}};
 Object.defineProperty(navigator,'connection',{value:link,configurable:true});
 t.after(()=>{
  delete navigator.connection;
  delete globalThis.__COMPACT_ART__;
  delete globalThis.document;
  delete globalThis.Image;
 });
 const {warmArt,prepareBoard}=await import('../web/art-loading.js');
 const enter=()=>prepareBoard({entering:true});
 enter();
 link.saveData=false;
 link.effectiveType='3g';
 warmArt(['one']);
 link.effectiveType='4g';
 document.hidden=true;
 enter();
 assert.equal(images.length,0);
 document.hidden=false;
 prepareBoard();
 enter();
 enter();
 assert.equal(images.filter(img=>img.src.endsWith('/cells-v1.webp')).length,1);
 assert.equal(new Set(images.map(img=>img.src)).size,images.length);
 assert(images.every(img=>img.fetchPriority==='low'));
 images[0].onerror();
 enter();
 assert.equal(images.filter(img=>img.src.endsWith('/cells-v1.webp')).length,2);
});

const css=name=>readFile(new URL('../web/'+name+'.css',import.meta.url),'utf8');

test('the chart reuses board avatars for every candidate in compact builds',async t=>{
 globalThis.__COMPACT_ART__=true;
 t.after(()=>{delete globalThis.__COMPACT_ART__;});
 const {chartSeries}=await import('../web/round-chart.js');
 const {AVATAR_ASSETS,PORTRAIT_ASSETS}=await import('../web/design-assets.js');
 const {PERSONAS}=await import('../web/engine.js');
 for(const [persona,{name}] of Object.entries(PERSONAS)){
  const [line]=chartSeries([{id:0,persona,name}],[],0);
  assert.equal(line.photo,AVATAR_ASSETS[persona]);
  assert.notEqual(line.photo,PORTRAIT_ASSETS[persona]);
 }
});

test('room recovery reuses the menu picture at every viewport size',async()=>{
 const rules=[...(await css('network-entry')).matchAll(/\.room-recovery::?before\s*\{([^}]+)\}/g)];
 assert.ok(rules.length);
 for(const [,body] of rules)assert.match(body,/var\(--menu-background\)/);
});

test('the airport mode selector and the wheel request identical artwork URLs',async()=>{
 const {dialPlate}=await import('../web/airport-instrument.js');
 const {EXITS,POLITICAL_EXITS}=await import('../web/engine.js');
 const picker=await css('airport-mode');
 for(const exits of [EXITS,POLITICAL_EXITS]){
  const [,url]=dialPlate(exits,true).match(/href="([^"]+-dial\.webp[^"]*)"/);
  assert.ok(picker.includes(url),url);
 }
});
