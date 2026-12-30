import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
import {airportArrival} from '../web/airport-instrument.js';
import {deckEventContent,travelPreview} from '../web/deck-ui.js';
import {endTurnLabel} from '../web/arrival-ui.js';
import {arrivalHint} from '../web/route-tickets.js';
import {renderScreen} from '../web/view.js';

const play=(s,...actions)=>actions.reduce((state,a)=>parseCampaign(JSON.stringify(reduce(state,a))),s);
const roll={type:'ROLL',dice:[1,3]},travel={type:'TRAVEL'},end={type:'END_TURN'};
const modal=s=>airportArrival(label=>label,s.airportMode,s);
function twoTrips(mode,cards){
 const s=newGame({mode:'manual',airportMode:mode});
 s.decks.swan=['assignment'];s.decks.travel=cards;
 return play(s,roll,{type:'SWAN'},travel);
}

test('Екатерина II на пересадке сначала открывает вторую карту, которая может отменить вылет',()=>{
 for(const mode of ['classic','political']){
  const trip=twoTrips(mode,['humility','freedom']);
  assert.match(arrivalHint(trip,6),/ещё карта/);
  const stop=play(trip,{type:'CARD_CHOICE',value:'6:forward'});
  assert.ok(stop.players[0].airportPending);
  assert.equal(endTurnLabel(stop),'Следующая карта');
  assert.match(modal(stop),/Следующая карта/);
  assert.doesNotMatch(modal(stop)+stop.decision.text,/колесо|Завершить ход/);
  const old=parseCampaign(JSON.stringify({...stop,decision:{...stop.decision,text:'В начале следующего хода колесо определит направление.'}}));
  const panel=renderScreen(old,6,1,false);
  assert.match(panel,/Сначала откройте следующую карту/);
  assert.doesNotMatch(panel,/колесо определит направление/);
  const next=play(stop,end,travel);
  assert.equal(next.players[0].position,0);
  assert.equal(next.players[0].airportPending,false);
 }
});

test('Пропуск хода после встречи с президентом откладывает вылет',()=>{
 const trip=twoTrips('political',['freedom','authority']);
 const choice=play(trip,end,travel);
 assert.match(arrivalHint(choice,6),/после пропуска/);
 const stop=play(choice,{type:'CARD_CHOICE',value:'6:backward'});
 assert.match(modal(stop),/Пропустите один ход/);
 const move={type:'ROLL',dice:[1,2]};
 const skipped=play(stop,end,move,end);
 assert.equal(skipped.current,1);
 assert.equal(play(skipped,move,end).phase,'airport');
});

test('Переданная командировка заканчивает действие получателя и возвращает дубль Милюкову',()=>{
 const s=newGame({players:[{persona:'milyukov',bot:false},{persona:'anna',bot:false}]});
 s.decks.swan=['assignment'];s.decks.travel=['freedom'];
 const stop=play(s,{type:'ROLL',dice:[2,2]},{type:'SWAN_PASS',target:1},{type:'SWAN'},travel,{type:'CARD_CHOICE',value:'6:forward'});
 assert.equal(stop.current,1);
 assert.match(modal(stop),/Завершить действие/);
 const resumed=play(stop,end);
 assert.equal(resumed.current,0);
 assert.equal(resumed.phase,'ready');
 assert.ok(resumed.players[1].airportPending);
});

test('Подробности «Гибкости» учитывают доход за круг и финиш до выбора округа',()=>{
 for(const [hero,factory,income] of [['brezhnev',0,1500],['brezhnev',1,1700],['catherine',2,1400],['lenin',0,1000]]){
  for(const short of [0,.5]){
   const s=newGame({human:hero});
   Object.assign(s.players[0],{position:43,cash:15000-income-short});
   if(factory)s.players[0].retainedSwan={factory};
   s.decks.travel=['flexibility'];
   const pending=play(s,{type:'ROLL',dice:[1,2]});
   assert.equal(travelPreview(pending).income,income);
   const detail=deckEventContent(pending);
   assert.match(detail,short?/выберите приоритетное направление/:/принесёт победу/);
   const after=play(pending,travel);
   assert.equal(after.players[0].cash,15000-short);
   assert.equal(after.winner,short?null:0);
   assert.equal(short?after.decision.purpose:after.phase,short?'airport':'finished');
  }
 }
});
