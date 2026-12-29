import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {TILES} from '../web/data.js';
import {newGame,scenario} from '../web/engine.js';
import {cityDetails} from '../web/view.js';
import {pauseGuide} from '../web/pause-guide.js';
import {SPECIAL_GUIDES} from '../web/edition-text.js';
import {specialGuide} from '../web/special-guide.js';

const web=path=>new URL('../web/'+path,import.meta.url);
test('pause menu uses the active candidate and round and keeps local and online exits distinct',()=>{
 const opts={name:'Елизавета Петровна',persona:'elizabeth',round:12,network:false,isolatedTest:false,storageAvailable:true};
 assert.ok(pauseGuide({...opts,name:'<имя> & игрок'}).body.includes('&lt;имя&gt; &amp; игрок'));
 const shared=['holdings','log','cards','expandBoard','decks','world','rules','settings','toggleFull','close'];
 for (const network of [true,false]){
  const {title,body}=pauseGuide({...opts,network});
  assert.equal(title,network?'Меню партии':'Пауза');
  assert.match(body,/Елизавета Петровна/);
  assert.match(body,/Раунд 12/);
  const links=Array.from(body.matchAll(/data-action="(\w+)"/g),m=>m[1]).sort();
  assert.deepEqual(links,[...shared,network?'roomInfo':'launch'].sort());
  assert.ok(body.includes('Вернуться к игре'));
  assert.ok(!body.includes('undefined'));
 }
});
test('seven illustrated tile guides have independent text, matching artwork and working rule routes',()=>{
 const state=scenario('multiplayer'),original=structuredClone(state);
 const expected={start:['turn',0],infra:['infrastructure',0],lawyer:['cards',0],president:['turn',1],court:['turn',1],travel:['cards',2],swan:['cards',1]};
 assert.deepEqual(Object.keys(SPECIAL_GUIDES).sort(),Object.keys(expected).sort());
 for(const [kind,[chapter,page]] of Object.entries(expected)){
  const guide=specialGuide(kind);
  const tiles=TILES.filter(t=>t.kind===kind);
  assert.ok(tiles.length,kind);
  for(const tile of tiles)assert.ok(cityDetails(state,tile.n).includes(guide),tile.name);
  assert.ok(guide.includes('data-chapter="'+chapter+'" data-rule-page="'+page+'"'));
  assert.ok(guide.includes(SPECIAL_GUIDES[kind].title));
  assert.ok(guide.includes('assets/edition/'+kind+'.webp'));
  assert.match(guide,/Открыть правила/);
  assert.doesNotMatch(guide,/undefined|NaN/);
  for(const [,heading,details] of SPECIAL_GUIDES[kind].steps){
   assert.ok(guide.includes(heading)&&guide.includes(details));
  }
  for(const [,file] of guide.matchAll(/<img[^>]*src="\.\/([^"]+)"/g))assert.ok(existsSync(web(file)),file);
 }
 assert.equal(specialGuide('constructor'),'');
 assert.equal(specialGuide('airport'),'');
 assert.match(specialGuide('start'),/\+1 млрд ₽/);
 assert.deepEqual(state,original);
});
test('the game loads both guide styles and standalone text-free scene assets',()=>{
 const html=readFileSync(web('index.html'),'utf8');
 for(const name of ['pause-guide','special-guide']){
  assert.ok(html.includes('href="./'+name+'.css"'));
 }
 for(const key of ['pause','pause-icons','special-icons',...Object.keys(SPECIAL_GUIDES)]){
  const bytes=readFileSync(web('assets/edition/'+key+'.webp'));
  assert.equal(bytes.toString('ascii',8,12),'WEBP',key);
 }
});
test('Start preview quotes the viewing candidate’s real income with card and ability bonuses',()=>{
 const s=newGame({human:'brezhnev'});
 s.current=1; // Looking at the board during the computer's turn.
 assert.match(cityDetails(s,0),/\+1,5 млрд ₽/);
 s.players[0].retainedSwan={factory:1};
 const before=structuredClone(s);
 assert.match(cityDetails(s,0),/\+1,7 млрд ₽/);
 assert.deepEqual(s,before);
});
test('extra actions follow the viewing candidate and the number of opponents',()=>{
 for(const [persona,position,person] of [['anna',16,/Анна/],['witte',16,/Витте/],['stolypin',16,/Столыпин/],['khrushchev',2,/Хрущёв/]]){
  const local=scenario(persona);
  assert.match(cityDetails(local,position),person);
  assert.doesNotMatch(cityDetails({...local,network:{viewer:1}},position),person);
 }
 assert.doesNotMatch(specialGuide('lawyer','khrushchev',2),/Хрущёв/);
});
