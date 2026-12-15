import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {TILES} from '../web/data.js';
import {scenario, reduce} from '../web/engine.js';
import {arrivalCityOptions} from '../web/arrival-ui.js';
import {renderScreen} from '../web/view.js';

test('board places the independent artwork behind the live numbered spaces and airport markers', async () => {
 const game = scenario('multiplayer');
 const screen = renderScreen(game, 5, 1, false, null);
 const numberLabels = [...screen.matchAll(/class="map-cell-number" x="[^"]+" y="[^"]+" text-anchor="middle">(\d\d)<\/text>/g)].map(([,number])=>Number(number));
 assert.deepEqual(numberLabels, TILES.map(tile=>tile.n));
 assert.equal((screen.match(/class="tile-hotspot (?:selected)?" data-tile=/g)||[]).length, TILES.length);
 assert.match(screen, /class="tile-hotspot selected" data-tile="5"/);
 assert.equal((screen.match(/class="route-in"/g)||[]).length, 4);
 assert.equal((screen.match(/class="route-out"/g)||[]).length, 4);
 assert.doesNotMatch(screen, /board-master-v13/);

 const cityTiles = TILES.filter(tile=>tile.kind==='city');
 const cityImages = [...screen.matchAll(/href="(\.\/assets\/board-tiles\/city-\d+\.webp)"/g)].map(([,url])=>url);
 assert.deepEqual(cityImages, cityTiles.map(tile=>`./assets/board-tiles/city-${tile.n}.webp`));
 const specials = new Set(TILES.filter(tile=>!['city','start'].includes(tile.kind)).map(tile=>`./assets/board-tiles/tile-${tile.kind}.webp`));
 const specialImages = new Set([...screen.matchAll(/href="(\.\/assets\/board-tiles\/tile-\w+\.webp)"/g)].map(([,url])=>url));
 assert.deepEqual(specialImages, specials);
 const districtPaintings = [...screen.matchAll(/href="(\.\/assets\/board-tiles\/districts-\w+\.webp)"/g)].map(([,url])=>url);
 assert.equal(new Set(districtPaintings).size, 4);
 for (const url of [...cityImages, ...specialImages, ...districtPaintings]) {
  const image = await readFile(new URL('../web/'+url, import.meta.url));
  assert.equal(image.toString('ascii', 8, 12), 'WEBP', url);
 }
});

test('the Yaroslavl turn renders the headquarters action and its real outcome', () => {
 const game = scenario('multiplayer');
 const screen = renderScreen(game, 5, 1, false, null);
 assert.match(screen, /data-action="buildHQ" data-position="5"/);
 assert.match(screen, /data-action="end"/);
 const {cost,cash,votes,cityVotes,payment} = arrivalCityOptions(game).find(option=>option.action==='buildHQ'&&option.allowed);
 assert.deepEqual({cost,cash,votes,cityVotes,payment}, {cost:250,cash:2150,votes:21,cityVotes:2,payment:500});
 const after = reduce(game,{type:'HQ',position:5});
 assert.equal(after.players[0].cash, cash);
 assert.equal(after.regions[5].level, 'headquarters');
});

test('expanded board keeps the same city controls and makes room for map zoom', () => {
 const game = scenario('multiplayer');
 const screen = renderScreen(game, 5, 2, false, null, {boardExpanded:true});
 assert.match(screen, /class="game-stage concept-edition arrival-edition many-players board-expanded"/);
 assert.match(screen, /data-action="expandBoard" aria-label="Вернуться к партии"/);
 assert.match(screen, /class="board-window zoomed"/);
 assert.match(screen, /data-action="zoomReset" aria-label="Поле целиком"/);
 assert.match(screen, /aria-label="ЯРОСЛАВЛЬ, Екатерина II"/);
});

test('tile captions keep whole words and leave space for the raised office flag', () => {
 const state = scenario('multiplayer');
 for(const office of [false,true]){
  state.regions[15].level = office ? 'regional_office' : 'headquarters';
  const markup = renderScreen(state,5,1,false,null);
  const captions = [...markup.matchAll(/<text class="map-cell-name" ([^>]+)>(.*?)<\/text>/gs)];
  assert.equal(captions.length,TILES.length);
  for(const [index,[,attrs,content]] of captions.entries()){
   const words = [...content.matchAll(/<tspan [^>]+>(.*?)<\/tspan>/g)].map(([,word])=>word);
   assert.equal(words.length ? words.join(' ') : content,TILES[index].name);
   if (TILES[index].name==='КОМАНДИРОВКА' || TILES[index].name==='ИНФРАСТРУКТУРА'){
    assert.match(attrs,/textLength="112" lengthAdjust="spacingAndGlyphs"/);
   }
   if (TILES[index].n===15) assert.ok(attrs.includes('textLength="'+(office?84:112)+'"'));
  }
 }
});
