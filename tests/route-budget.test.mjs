import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame, reduce, planMove, lapIncome, money, cityFee, CITY_BY_ID} from '../web/engine.js';
import {routeBudget} from '../web/city-budget.js';
import {maneuverPanel} from '../web/maneuver.js';
import {cityOffer} from '../web/city-offer.js';
import {renderScreen,icon} from '../web/view.js';

function campaign(cash=950,position=45){
 const s=newGame({players:[{persona:'kolchak',bot:false},{persona:'nicholas',bot:false}]});
 Object.assign(s.players[0],{cash,position});
 return s;
}
const choice=s=>reduce(s,{type:'ROLL',dice:[1,1]});
const move=(s,double)=>reduce(s,{type:'KOLCHAK_MOVE',double});

test('Свободный город • отказ от покупки обозначен до дубля и до следующей карты',()=>{
 const double=choice(campaign());
 const available=move(double,false),unaffordable=move(double,true);
 assert.match(cityOffer(available,{icon}),/data-action="end"[^>]*>Отказаться</);
 const ready=reduce(available,{type:'END_TURN'});
 assert.equal(ready.phase,'ready');
 assert.equal(ready.current,available.current);
 assert.equal(ready.regions[47],undefined);
 assert.match(cityOffer(unaffordable,{icon}),/data-action="end"[^>]*>Бросить ещё раз</);

 const s=newGame({players:['catherine','nicholas'].map(persona=>({persona,bot:false}))});
 s.decks.swan=['assignment'];s.decks.travel=['risk','freedom'];
 const at=[{type:'ROLL',dice:[1,3]},{type:'SWAN'},{type:'TRAVEL'},{type:'CARD_CHOICE',value:'5:forward'}].reduce(reduce,s);
 assert.match(cityOffer(at,{icon}),/data-action="end"[^>]*>Отказаться</);
 assert.equal(reduce(at,{type:'END_TURN'}).decision.card.id,'risk');
 at.players[0].cash=0;
 assert.match(cityOffer(at,{icon}),/data-action="end"[^>]*>Следующая карта</);
});

test('Манёвр • до выбора видны оба расчёта, после переезда на открытие может не хватать',()=>{
 const s=choice(campaign()),copy=structuredClone(s),html=maneuverPanel(s);
 assert.deepEqual(copy,s);
 assert.match(html,/Бюджет[\s\S]*950 млн ₽/);
 assert.match(html,/Нижний Новгород[\s\S]*900 млн ₽[\s\S]*Останется 50 млн ₽/);
 assert.match(html,/Москва[\s\S]*Старт \+1 млрд ₽[\s\S]*Открытие · 2 млрд ₽[\s\S]*Не хватает 50 млн ₽/);
 assert.doesNotMatch(html,/ disabled/);
 assert.equal(reduce(move(s,false),{type:'BUY'}).players[0].cash,50);
 const moscow=move(s,true),offer=cityOffer(moscow,{icon});
 assert.equal(moscow.players[0].cash,1950);
 assert.match(offer,/1,95 млрд ₽/);
 assert.match(offer,/Не хватает 50 млн ₽/);
 assert.match(offer,/data-action="buy"[^>]+disabled/);
 assert.doesNotMatch(offer,/data-action="end"[^>]+disabled/);
 assert.throws(()=>reduce(moscow,{type:'BUY'}),/Не хватает/);
});

test('Манёвр • точная цена, доход от завода, собственный город, платёж сопернику и победа по пути',()=>{
 const initial=campaign(1000);
 const exact=choice(initial);
 assert.match(maneuverPanel(exact),/Останется 0 млн ₽/);
 const capital=move(exact,true);
 assert.doesNotMatch(cityOffer(capital,{icon}),/Не хватает|data-action="buy"[^>]+disabled/);
 assert.equal(reduce(capital,{type:'BUY'}).players[0].cash,0);
 initial.players[0].retainedSwan={factory:1};
 const factory=choice(initial);
 assert.match(maneuverPanel(factory),/Старт \+1,2 млрд ₽[\s\S]*Останется 200 млн ₽/);
 assert.equal(reduce(move(factory,true),{type:'BUY'}).players[0].cash,200);
 initial.regions[1]={owner:0,level:'base'};
 initial.regions[47]={owner:1,level:'headquarters'};
 initial.players[0].cash=50;
 const rent=choice(initial);
 assert.match(maneuverPanel(rent),/Ваш город/);
 const cost=cityFee(rent,47);
 assert.ok(maneuverPanel(rent).includes('Плата сопернику · '+money(cost)));
 assert.equal(move(rent,false).players[0].cash,routeBudget(rent,47).balance);
 initial.players[0].cash=13800;
 const winner=choice(initial);
 assert.match(maneuverPanel(winner),/Победа по бюджету/);
 assert.equal(move(winner,true).phase,'finished');
});

test('Манёвр • прогноз совпадает с движком для всех исходных клеток и всех доступных дистанций',()=>{
 for(let from=0;from<48;from++)for(let steps=2;steps<6;steps++){
  const s=reduce(campaign(950,from),{type:'ROLL',dice:[1,steps-1]});
  const html=maneuverPanel(s);
  assert.equal(html.match(/class="maneuver-card /g).length,2);
  for(const double of [false,true]){
   const {to,startPasses}=planMove(from,steps*(double?2:1));
   const forecast=routeBudget(s,to,startPasses*lapIncome(s));
   const arrival=move(s,double);
   assert.equal(arrival.players[0].position,to);
   assert.equal(arrival.players[0].cash,forecast.cash);
   if(!CITY_BY_ID[to])continue;
   assert.ok(html.includes(forecast.label));
   if(forecast.short)assert.throws(()=>reduce(arrival,{type:'BUY'}),/Не хватает/);
   else assert.equal(reduce(arrival,{type:'BUY'}).players[0].cash,forecast.balance);
  }
 }
});

test('Аэропорт • прямой перелёт в Москву не приносит деньги за Старт',()=>{
 const s=campaign(950,42);
 s.players[0].airportPending=true;
 s.phase='airport';
 const selected=reduce(s,{type:'AIRPORT',value:8});
 const preview=renderScreen(selected,1,1,false);
 assert.match(preview,/Открытие · 2 млрд ₽<\/span>\s*<b class="flight-budget is-short">Не хватает 1,05 млрд ₽/);
 assert.equal(reduce(selected,{type:'AIRPORT_CHOOSE',position:1}).players[0].cash,950);
});
