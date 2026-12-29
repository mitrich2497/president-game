import test from 'node:test';
import assert from 'node:assert/strict';

test('Кабинет загружает только оформление открытого экрана, не дожидаясь стилей',async t=>{
 const images=[],styles=[];
 let portrait=false;
 globalThis.__COMPACT_ART__=true;
 globalThis.Image=class {set src(url){images.push(url)}};
 globalThis.matchMedia=query=>({matches:query==='(max-aspect-ratio: 6/5)'&&portrait});
 globalThis.document={
  hidden:false,
  createElement:()=>({remove(){},querySelector:()=>({})}),
  head:{append(link){styles.push(link)}}
 };
 t.after(()=>{
  delete globalThis.__COMPACT_ART__;
  delete globalThis.Image;
  delete globalThis.matchMedia;
  delete globalThis.document;
 });
 const {newGame}=await import('../web/engine.js');
 const {createOffice}=await import('../web/office.js');
 const state=newGame();
 const dialog={open:true,addEventListener(){},setAttribute(){},replaceChildren(){}};
 const office=createOffice({dialog,currentState:()=>state,playPage(){}});
 assert.deepEqual(images,[]);

 // Hold the CSS requests open. The fake host stays detached so no UI is mounted.
 const pending=[];
 function open(mode){
  pending.push(office.open(mode));
  return images.splice(0).map(url=>url.replace('./assets/',''));
 }
 assert.deepEqual(open('scene'),['office/scene/day.webp','history/paper.webp','office/scene/star.webp']);
 portrait=true;
 state.players[0].cash=12000;
 // The paper texture is shared across the desk and the ledger.
 assert.deepEqual(open('scene'),['office/scene/evening-portrait.webp','office/scene/laurel.webp']);
 assert.deepEqual(open('ledger'),['office/atlas/terrain.webp','federal/crests.webp','board-tiles/emerald-hide.webp']);
 assert.deepEqual(open('deals'),['office/deals/walnut.webp','office/deals/stock.webp','office/deals/ornaments.webp']);
 assert.equal(styles.length,3);
 for(const link of styles)link.onload();
 await Promise.all(pending);
});
