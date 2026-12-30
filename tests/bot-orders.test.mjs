import test from 'node:test';
import assert from 'node:assert/strict';
import {botTurnAction} from '../web/ability-actions.js';
import {actionPlayerId,getVotes,LAWYERS,newGame,reduce} from '../web/engine.js';

const game=(...ids)=>newGame({players:ids.map((persona,i)=>({persona,bot:i===0}))});
const roll=(a=1,b=2)=>({type:'ROLL',dice:[a,b]});
const end={type:'END_TURN'};
const play=(s,...moves)=>moves.reduce(reduce,s);
const base=(owner=0)=>({owner,level:'base',rentCollected:0});
function bot(s,random=()=>.79){
 const owner=actionPlayerId(s);
 assert(s.players[owner].bot);
 const players=s.players.map(p=>p.id===owner?p:{...p,get hand(){assert.fail('Чужая рука');}});
 return botTurnAction({...s,players,get decks(){assert.fail('Закрытые колоды');}},random);
}
const step=s=>reduce(s,bot(s));

test('Бот не откладывает штраф, который тут же погасил бы вдвое дороже',()=>{
 for(const cash of [499.5,500,500.5,649.5,650]){
  const s=game('lenin','brezhnev');
  Object.assign(s.players[0],{cash,bonusVotes:4});
  s.decks.swan=['leak'];
  const result=step(reduce(s,roll(1,3)));
  assert.equal(result.players[0].cash,cash<500?cash:cash-250);
  assert.equal(getVotes(result,0),cash<500?3:4);
  assert.equal(bot(result).type,'END_TURN');
 }
});

test('«Справедливость» меняет проигрышную карту в любом слоте и сохраняет две выигрышные',()=>{
 for(const [hand,value] of [[['clean','false-votes'],'1'],[['budget-leak','clean'],'0'],[['double-loss','border-dispute'],'1'],[['clean','evidence'],'continue']]){
  const s=game('lenin','brezhnev');
  Object.assign(s.players[0],{position:19,hand});
  s.players[1].hand=['fair','empty-claims'];
  s.decks.lawyer=LAWYERS.map(c=>c.id).filter(id=>!s.players.some(p=>p.hand.includes(id)));
  s.decks.travel=['justice'];
  const swap=step(reduce(s,roll()));
  assert.deepEqual(bot(swap),{type:'CARD_CHOICE',value});
  assert.equal(bot(step(swap)).type,'END_TURN');
 }
});

test('Колчак различает победу от покупки и поражение от более дешёвой остановки',()=>{
 const win=game('kolchak','lenin');
 Object.assign(win.players[0],{position:3,cash:1000,bonusVotes:49});
 const route=reduce(win,roll(1,3));
 assert.equal(step(route).players[0].position,11);
 assert.equal(step(step(route)).winner,0);
 const lose=game('kolchak','lenin','brezhnev');
 lose.players[0].position=35;lose.players[1].cash=14800;
 lose.regions={37:base(1),39:base(2)};
 const fork=reduce(lose,roll(1,1));
 assert.equal(reduce(fork,{type:'KOLCHAK_MOVE',double:false}).winner,1);
 assert.equal(step(fork).players[0].position,39);
 assert.equal(step(fork).winner,null);
});

test('Победной остановкой бывает и развитие своего города, и покупка после прохода «Старта»',()=>{
 const airport=game('nicholas','lenin');
 Object.assign(airport.players[0],{position:6,airportPending:true,bonusVotes:38});
 airport.phase='airport';airport.regions[1]=base();
 const arrival=step(reduce(airport,{type:'AIRPORT',value:8}));
 assert.deepEqual(bot(arrival),{type:'OFFICE',position:1});
 assert.equal(step(arrival).winner,0);
 const trip=game('lenin','brezhnev');
 Object.assign(trip.players[0],{position:19,cash:1000,bonusVotes:46});
 trip.decks.travel=['freedom'];
 const moscow=step(step(reduce(trip,roll())));
 assert.equal(moscow.players[0].cash,2000);
 assert.equal(step(moscow).winner,0);
});

test('Бесплатные решения карт учитывают особенности обеих Екатерин и Троцкого',()=>{
 for(const [hero,id,position,bonus,regions] of [
  ['catherine_i','sabotage',1,41,{1:base()}],
  ['catherine','construction',45,49,{1:base(1),45:{...base(1),infrastructure:{0:1}}}],
  ['trotsky','construction',45,49,{1:base(1),45:{...base(1),infrastructure:{0:1}}}],
  ['lenin','hq-boom',9,45,{3:base(),9:base()}]
 ]){
  const s=game(hero,'brezhnev');
  s.regions=regions;
  s.players[0].bonusVotes=bonus;
  s.decks.swan=[id];
  const offer=step(reduce(s,roll(1,3)));
  assert.equal(bot(offer).value,String(position));
  assert.equal(step(offer).winner,0);
 }
});

test('Бот не отказывается от гарантированной победы перед броском ради лишних расходов',()=>{
 const offer=game('lenin','brezhnev');
 offer.current=1;offer.players[0].cash=14900;offer.players[1].position=2;
 offer.regions={1:base(1),3:{...base(),rentCollected:300}};
 const letter=play(offer,{type:'CITY_OFFER',position:1,buyer:0,price:1000},roll(),end);
 assert.equal(bot(letter).accept,false);
 assert.equal(step(step(letter)).winner,0);
 const s=game('lenin','brezhnev');
 Object.assign(s.players[0],{cash:14000,position:43});
 const city=reduce(s,roll(2,2));
 assert.deepEqual(bot(city),end);
 const ready=step(city);
 ready.players[0].swanDebts=['leak'];
 ready.decks.swan=ready.decks.swan.filter(id=>id!=='leak');
 for(const n of [0,.5,.999]){
  const action=bot(ready,()=>n);
  assert.equal(action.type,'ROLL');
  assert.equal(reduce(ready,action).winner,0);
 }
});

test('Для победы можно снять крупный штраф первым или сохранить деньги до продажи после дубля',()=>{
 const fines=game('lenin','brezhnev');
 Object.assign(fines.players[0],{cash:1500,bonusVotes:52,swanDebts:['leak','collapse']});
 fines.decks.swan=fines.decks.swan.filter(id=>!fines.players[0].swanDebts.includes(id));
 assert.equal(getVotes(fines,0),48);
 assert.deepEqual(bot(fines),{type:'SWAN_SETTLE',index:1});
 assert.equal(step(fines).winner,0);
 const sale=game('lenin','brezhnev');
 Object.assign(sale.players[0],{cash:14900,position:5});
 sale.regions[11]={...base(),rentCollected:500};
 const own=reduce(sale,roll(3,3));
 assert.deepEqual(bot(own),end);
 assert.equal(step(step(own)).winner,0);
});
