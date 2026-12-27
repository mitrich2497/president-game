import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CITIES} from '../web/data.js';
import {money} from '../web/engine.js';
import {atlasCity, atlasLevel, newAtlasView, selectAtlasCity, stepAtlasDistrict} from '../web/city-atlas.js';

test('city comparisons retain the chosen level and never quote a non-existent office',()=>{
 const first=newAtlasView();
 assert.equal(selectAtlasCity(first,15).level,'regional_office');
 const voronezh=selectAtlasCity(first,3);
 assert.equal(voronezh.level,'base');
 assert.match(atlasCity(voronezh),/disabled[^>]*title="Региональное отделение/);
 const hq={...voronezh,level:'headquarters'};
 assert.equal(selectAtlasCity(hq,5).level,'headquarters');
 assert.equal(stepAtlasDistrict(hq,1).level,'headquarters');
});

test('each tab quotes only its own cost and the change from the previous level',()=>{
 for(const city of CITIES){
  let previous;
  for(const level of ['base','headquarters','regional_office']){
   if(!Object.hasOwn(city.levels,level))continue;
   const preview=atlasLevel(city.position,level);
   const html=atlasCity({...selectAtlasCity(newAtlasView(),city.position),level});
   const tab=html.split('data-level="'+level+'"')[1].split('</button>')[0];
   assert.ok(tab.includes('aria-selected="true"'));
   assert.ok(tab.includes('<small>'+money(preview.cost)+'</small>'));
   const badges=[...html.matchAll(/<small>\+([^<]*)<\/small>/g)].map(m=>m[1]);
   assert.deepEqual(badges,previous?[
    (preview.votes-previous.votes)+' п. п.',money(preview.payment-previous.payment)
   ]:[],city.city+' '+level);
   previous=preview;
  }
 }
});
