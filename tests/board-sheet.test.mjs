import test from 'node:test';
import assert from 'node:assert/strict';
import {TILES} from '../web/data.js';
import {boardSheet,slots,border,side,sheetWidth,sheetHeight} from '../web/board-sheet.js';

test('release board shares one sheet and keeps the right crop for each painted cell',async t=>{
 globalThis.__COMPACT_ART__=true;
 t.after(()=>delete globalThis.__COMPACT_ART__);
 const {premiumBoard}=await import('../web/concept-board.js');
 const {tileRect}=await import('../web/view.js');
 const markup=premiumBoard(Object.fromEntries(TILES.map(tile=>[tile.n,tileRect(tile)])));
 assert.equal(markup.split(boardSheet).length-1,1);
 assert.doesNotMatch(markup,/board-tiles\/(city|tile)-/);
 const cells=markup.split('<g class="painted-cell"').slice(1);
 assert.equal(cells.length,TILES.length);
 const positions=new Set();
 for(const [i,tile] of TILES.entries()){
  if(tile.kind==='start'){
   assert.doesNotMatch(cells[i],/#board-cell-sheet/);
   continue;
  }
  const city=tile.kind==='city';
  const {left,top}=slots.get(city?'city-'+tile.n:'tile-'+tile.kind);
  assert(left>=0&&top>=0&&left+border+side<=sheetWidth&&top+border+side<=sheetHeight);
  const crop=[left+border,top+border,side,side].join(' ');
  positions.add(crop);
  assert(cells[i].includes('viewBox="'+crop+'"'),tile.name);
  assert.match(cells[i],/<use href="#board-cell-sheet"/);
  assert.match(cells[i],city?/preserveAspectRatio="xMidYMid slice"/:/preserveAspectRatio="xMidYMin slice"/);
 }
 assert.equal(positions.size,30);
});
