import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../web/engine.js';
import {officeCityDetails, officeMapModel} from '../web/office-atlas.js';
import {officeCityPoints} from '../web/office-geo.js';
import {ink} from '../web/assets/office/atlas/ink.js';

test('both office maps use the same positions and match the cities, capitals and districts of the board', () => {
 const {cities,districts}=officeMapModel(engine);
 assert.deepEqual(cities.map(c=>c.id),Object.keys(engine.CITY_BY_ID).map(Number));
 assert.equal(cities.length,24);
 assert.equal(districts.length,8);
 const paths=[...ink.matchAll(/data-region="([^"]+)" data-okrug="([^"]*)"/g)];
 const areas=new Map(paths.map(([,id,fo])=>[id,fo]));
 assert.equal(paths.length,89);
 assert.equal(areas.size,paths.length);
 const facts=new Set();
 for(const c of cities){
  const [x,y]=officeCityPoints[c.id];
  assert.ok(x>0 && x<1 && y>0 && y<1);
  assert.equal(c.x,x*1400);
  assert.equal(c.y,y*805);
  assert.equal(areas.get(c.region),c.district,c.city);
  assert.equal(c.city,engine.CITY_BY_ID[c.id].city);
  assert.ok(c.theme && c.fact && c.fact.length<=120);
  assert.match(c.source,/^https:\/\//);
  facts.add(c.fact);
 }
 assert.equal(facts.size,cities.length);
 for(const d of districts){
  const group=cities.filter(c=>c.district===d.id);
  assert.equal(group.length,3);
  assert.deepEqual(group.filter(c=>c.capital).map(c=>c.id),[d.cells[0]]);
  assert.deepEqual(new Set(d.cells),new Set(group.map(c=>c.id)));
 }
});

test('the atlas quotes actual prices, ownership and bonuses for each viewer without changing any turn', () => {
 const state=engine.newGame({players:['elizabeth','kolchak'].map(persona=>({persona,bot:false}))});
 state.current=1;
 for(const [id,c] of Object.entries(engine.CITY_BY_ID)){
  const base=c.levels.base.votes_percent;
  const boost=c.district_on_board==='СФО'?2:1;
  assert.equal(officeCityDetails(state,0,id,engine).votes,base*boost);
  assert.deepEqual(officeCityDetails(state,1,id,engine),{
   status:'Город свободен',kind:'Открытие',votes:base,amount:c.acquisition_cost_million_rub
  });
  for(const [level,stats] of Object.entries(c.levels)){
   state.regions[id]={owner:0,level,rentCollected:1230};
   const before=structuredClone(state);
   const own=officeCityDetails(state,0,id,engine);
   const rival=officeCityDetails(state,1,id,engine);
   assert.match(own.status,/^Ваш город · /);
   assert.ok(rival.status.startsWith(state.players[0].name));
   assert.equal(own.votes,stats.votes_percent*boost);
   assert.equal(rival.votes,own.votes);
   assert.equal(own.amount,stats.money_million_rub);
   assert.equal(rival.amount,own.amount);
   assert.deepEqual(state,before);
  }
 }
});
