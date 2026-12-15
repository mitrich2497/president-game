import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CITIES,TILES} from '../web/data.js';
import {money,scenario} from '../web/engine.js';
import {districtGuide} from '../web/district-guide.js';
import {atlasCity,atlasNavigation,newAtlasView,selectAtlasCity} from '../web/city-atlas.js';
import {cityDetails} from '../web/view.js';
import {RULE_CHAPTERS} from '../web/rulebook.js';

test('each district lists its three real cities, prices and current campaign owners',()=>{
 const state=scenario('multiplayer'),original=structuredClone(state);
 const districts=new Set(CITIES.map(c=>c.district_on_board));
 assert.equal(districts.size,8);
 for(const id of districts){
  const html=districtGuide(id,state);
  assert.doesNotMatch(html,/undefined|NaN/);
  const rows=html.match(/<button[^>]*data-position=.*?<\/button>/gs);
  assert.equal(rows.length,3);
  CITIES.filter(c=>c.district_on_board===id).forEach((c,i)=>{
   const owner=state.players[state.regions[c.position]?.owner];
   for(const expected of ['data-position="'+c.position+'"',c.city,money(c.acquisition_cost_million_rub),owner?.name||'Свободен']){
    assert.ok(rows[i].includes(expected),expected);
   }
  });
 }
 assert.deepEqual(state,original);
 assert.equal(districtGuide('constructor',state),'');
 state.players[0].name='<img src=x>';
 state.regions[1]={owner:0,level:'base'};
 assert.ok(districtGuide('ЦФО',state).includes('&lt;img src=x&gt;'));
});
test('the guide and the atlas identify exactly one administrative center per district',()=>{
 const state=scenario('multiplayer');
 const centers={'ЦФО':'Москва','СЗФО':'Санкт-Петербург','ЮФО':'Ростов-на-Дону','СКФО':'Пятигорск',
  'ПФО':'Нижний Новгород','УФО':'Екатеринбург','СФО':'Новосибирск','ДФО':'Владивосток'};
 for(const [district,name] of Object.entries(centers)){
  const rows=districtGuide(district,state).match(/<button[^>]*data-position=.*?<\/button>/gs);
  const marked=rows.filter(row=>row.includes('is-capital'));
  assert.equal(marked.length,1,district);
  assert.ok(marked[0].includes('<b>'+name+'</b>'),name);
  assert.deepEqual(rows.filter(row=>row.includes('Центр округа')),marked);
  const view={...newAtlasView(),district};
  const thumbs=atlasNavigation(view).match(/<button[^>]*data-action="atlasCity".*?<\/button>/gs);
  const tags=thumbs.filter(t=>t.includes('atlas-center'));
  assert.equal(tags.length,1,district);
  assert.ok(tags[0].includes('<strong>'+name+'</strong>'),name);
  for(const city of CITIES.filter(c=>c.district_on_board===district)){
   const detail=atlasCity(selectAtlasCity(view,city.position));
   assert.equal(detail.includes('Центр округа'),city.city===name,city.city);
  }
 }
});
test('district history covers multiple cities and identifies the origin of Grozny',()=>{
 const state=scenario('multiplayer');
 const cfo=districtGuide('ЦФО',state).match(/<p>(.*?)<\/p>/)[1];
 for(const stem of ['Ярославл','Москв','Воронеж'])assert.ok(cfo.includes(stem));
 const skfo=districtGuide('СКФО',state);
 assert.match(skfo,/Грозный<\/b><span>Крепость Грозная · 1818/);
 assert.doesNotMatch(skfo,/нефт/i);
});
test('special tiles deep-link to their own rules, not the last chapter viewed',()=>{
 const state=scenario('multiplayer');
 for(const tile of TILES.filter(t=>t.kind!=='city')){
  const html=cityDetails(state,tile.n);
  const [,chapter,page]=html.match(/data-action="ruleChapter" data-chapter="(\w+)" data-rule-page="(\d+)"/);
  const title=RULE_CHAPTERS.find(c=>c.id===chapter).pages[page];
  if(['lawyer','swan','travel'].includes(tile.kind))assert.equal(title.toUpperCase(),tile.name);
  else assert.ok(title);
 }
});
