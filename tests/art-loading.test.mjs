import test from 'node:test';
import assert from 'node:assert/strict';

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
