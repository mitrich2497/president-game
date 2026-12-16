import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CITIES,TILES} from '../web/data.js';
import {money,scenario} from '../web/engine.js';
import {districtGuide} from '../web/district-guide.js';
import {districts as history,districtLabels} from '../web/district-text.js';
import {DISTRICT_IDS} from '../web/design-assets.js';
import {readFileSync} from 'node:fs';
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
test('all eight guides work without a running game and display the editable history of all 24 cities',()=>{
 const names=new Set(CITIES.map(c=>c.district_on_board));
 assert.deepEqual(new Set(Object.keys(history)),names);
 const views=new Set();
 for(const district of names){
  const contents=history[district];
  const body=districtGuide(district,null);
  const intro=atlasNavigation({...newAtlasView(),district});
  assert.ok(intro.includes('data-action="atlasGuide"'));
  assert.ok(body.includes(contents.story));
  assert.ok(!body.includes(districtLabels.free)&&!body.includes('has-owner'));
  const panorama=DISTRICT_IDS[district];
  assert.ok(body.includes('assets/federal/'+panorama+'.webp'));
  views.add(panorama);
  const cities=CITIES.filter(c=>c.district_on_board===district);
  assert.deepEqual(new Set(Object.keys(contents.cities)),new Set(cities.map(c=>c.city)));
  for(const city of cities){
   const detail=contents.cities[city.city];
   assert.match(detail,/\d{4}/);
   assert.ok(body.includes(detail));
   assert.ok(body.includes(money(city.acquisition_cost_million_rub)));
  }
 }
 assert.equal(views.size,8);
 for(const name of [...views,'crests']){
  const data=readFileSync(new URL('../web/assets/federal/'+name+'.webp',import.meta.url));
  assert.equal(data.toString('ascii',8,12),'WEBP');
 }
 assert.doesNotMatch(atlasNavigation({...newAtlasView(),query:'Воро'}),/atlasGuide/);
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
