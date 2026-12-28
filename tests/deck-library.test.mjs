import test from 'node:test';
import assert from 'node:assert/strict';
import {deckCollection,matchingDeckCards,searchDeckCollection} from '../web/deck-ui.js';

test('a short search shows complete matching card effects without pagination or reverse images',()=>{
 const pair=searchDeckCollection('all','ФАЛЬШИВ');
 assert.equal(pair.match(/data-action="deckCard"/g)?.length,2);
 assert.match(pair,/Юрист · 01/);
 assert.match(pair,/Юрист · 13/);
 assert.match(pair,/Ответчик платит истцу 300 млн ₽/);
 assert.match(pair,/Истец платит ответчику 300 млн ₽/);
 assert.doesNotMatch(pair,/folio-pages|back-lawyer/);
 const single=searchDeckCollection('swan','метель');
 assert.match(single,/data-count="1"/);
 assert.match(single,/Поздняя оплата/);
 const empty=searchDeckCollection('travel','фальшив');
 assert.match(empty,/data-action="deckClear"/);
 assert.doesNotMatch(empty,/data-action="deckCard"/);
});

test('the catalogue retains all 80 cards and only steps within the current search',()=>{
 const list=searchDeckCollection('all','');
 assert.equal(list.match(/data-action="deckCard"/g)?.length,80);
 assert.match(list,/folio-pages/);
 const filter='фальшив';
 const cards=matchingDeckCards('all',filter);
 for(const [i,selected] of cards.entries()){
  const view=deckCollection({kind:'all',filter,selected,side:'back'});
  assert.match(view,/data-side="back"/);
  assert(view.includes(selected.card.name));
  assert(view.includes('data-index="'+i+'"'));
  assert.match(view,new RegExp('data-direction="'+(i===0?-1:1)+'" disabled'));
  assert.equal(view.match(/data-direction="[^"]+" disabled/g)?.length,1);
 }
});
