import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderScreen } from '../web/view.js';
import { scenario, planMove } from '../web/engine.js';
import { journeyStops } from '../web/motion.js';
import { GATES } from '../web/airport-hub.js';

test('city accents distinguish the current seat from a selected city without modifying the turn', () => {
 const game = scenario('multiplayer');
 const original = structuredClone(game);
 const screen = renderScreen(game, 7, 1, false, null);
 assert.equal((screen.match(/data-city-light=/g)||[]).length,24);
 assert.equal((screen.match(/data-city-light="current"/g)||[]).length,1);
 assert.match(screen,/data-tile="5" data-city-light="current"/);
 assert.match(screen,/class="tile-hotspot selected" data-tile="7" data-city-light=""/);
 assert.deepEqual(game,original);
});

test('each airport transit illuminates the correct entry and exit without adding a playable step', () => {
 const screen = renderScreen(scenario('airport'),6,1,false,null);
 for(const [from,entry,exit] of [[5,6,18],[17,18,30],[29,30,42],[41,42,6]]){
  assert.match(screen,new RegExp('data-gate="'+entry+'"'));
  const stops=journeyStops({player:0,from,path:planMove(from,2).path});
  assert.deepEqual(stops.filter(s=>s.position===null),[
   {...GATES[entry],position:null,gate:entry,direction:'in'},
   {...GATES[exit],position:null,gate:exit,direction:'out'}
  ]);
  assert.deepEqual(stops.filter(s=>s.position!==null).map(s=>s.position),[from,entry,entry+1]);
  const landing=journeyStops({player:1,from,path:[entry]});
  assert.deepEqual(landing.filter(s=>s.gate).map(s=>s.direction),['in']);
 }
});

test('the browser loads the finish and the city and runway layers from local assets', async () => {
 const html = await readFile(new URL('../web/index.html',import.meta.url),'utf8');
 for(const css of ['table-finish','city-light','button-light']){
  assert.ok(html.includes('./'+css+'.css'));
  assert.ok((await readFile(new URL('../web/'+css+'.css',import.meta.url))).length);
 }
 for(const asset of ['emerald-hide','golden-hour']){
  const bytes=await readFile(new URL('../web/assets/board-tiles/'+asset+'.webp',import.meta.url));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
 }
});
