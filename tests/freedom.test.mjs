import test from 'node:test';
import assert from 'node:assert/strict';
import {TRAVEL, cardChoice, lapIncome, newGame, reduce} from '../web/engine.js';
import {freedomContent, freedomDestinations, freedomRoutes} from '../web/freedom.js';

function journey(position=22){
 const state=newGame({players:[{persona:'brezhnev',bot:false},{persona:'kolchak',bot:false}]});
 state.phase='decision';
 state.players[0].position=position;
 state.players[0].retainedSwan={factory:1};
 state.decision={kind:'travel',card:TRAVEL.find(card=>card.id==='freedom')};
 return reduce(state,{type:'TRAVEL'});
}

test('Свобода • поиск по номерам и названиям всех клеток, в том числе повторяющихся',()=>{
 assert.deepEqual(freedomDestinations(),Array.from({length:48},(_,i)=>i));
 assert.deepEqual(freedomDestinations('№ 00'),[0]);
 assert.deepEqual(freedomDestinations('2'),[2]);
 assert.deepEqual(freedomDestinations('черный'),[4,8,32,40]);
 assert.deepEqual(freedomDestinations('АЭРОПОРТ'),[6,18,30,42]);
 assert.deepEqual(freedomDestinations('Санкт Петербург'),[15]);
 assert.deepEqual(freedomDestinations('48'),[]);
 assert.deepEqual(freedomDestinations('Москва'),[1]);
});

test('Свобода • по шесть клеток и без действия до подтверждения маршрута',()=>{
 const s=journey();
 s.players[0].name='Имя <пользователя>';
 const before=structuredClone(s);
 const html=freedomContent(s);
 assert.equal(html.match(/data-fr-cell=/g).length,6);
 assert.match(html,/data-fr-page="1"/);
 assert.match(html,/data-fr-way="forward"/);
 assert.match(html,/data-fr-way="backward"/);
 assert.match(html,/Вы на клетке 22/);
 assert.match(html,/data-fr-way="forward" aria-pressed="false" disabled/);
 assert.match(html,/class="fr-go"\s+disabled/);
 assert.doesNotMatch(html,/class="fr-directions"\s+hidden/);
 assert.match(html,/Имя &lt;пользователя&gt;/);
 assert.doesNotMatch(html,/data-action="cardChoice"/);
 assert.deepEqual(s,before);
});

test('Свобода • все 94 маршрута соответствуют движку, в том числе выплаты за круг',()=>{
 for(const from of [22,38,46]){
  const s=journey(from);
  assert.deepEqual(freedomRoutes(s,from),[]);
  const routes=freedomDestinations().flatMap(to=>freedomRoutes(s,to));
  assert.equal(routes.length,94);
  assert.deepEqual(routes.map(route=>route.value),cardChoice(s).map(choice=>choice.value));
  for(const route of routes){
   const next=reduce(s,{type:'CARD_CHOICE',value:route.value});
   assert.equal(next.transition.path.length,route.steps);
   assert.equal(next.transition.startPasses*lapIncome(s),route.income);
   assert.equal(route.income,route.direction==='forward'&&next.transition.to<from?1700:0);
  }
 }
});
