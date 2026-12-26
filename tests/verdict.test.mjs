import assert from 'node:assert/strict';
import test from 'node:test';
import {newGame, reduce, scenario, SWAN, getVotes, money} from '../web/engine.js';
import {deckEventContent, deckVerdictContent, courtResult} from '../web/deck-ui.js';
import {renderScreen} from '../web/view.js';
import {parseCampaign} from '../web/storage.js';

const panel=s=>renderScreen(s,s.players[s.current].position,1,false).match(/<div class="turn-copy"[^>]*>(.*?)<\/div>/s)[1];
const party=(...names)=>newGame({players:names.map(persona=>({persona,bot:false}))});
function swan(persona,id){
 const before=party(persona,'nicholas');
 before.decks.swan=[id];return reduce(before,{type:'ROLL',dice:[1,3]});
}
test('Екатерина I видит свои бонусы на поле и в событии для каждой карты с отсрочкой',()=>{
 for(const {id,penalty} of SWAN.filter(c=>c.penalty)){
  const s=swan('catherine_i',id);
  for(const view of [panel(s),deckEventContent(s)]){
   assert.ok(view.includes('+'+money(penalty.cash)),id);
   assert.ok(view.includes('+'+penalty.votes+'%'),id);
   assert.doesNotMatch(view,/Заплатите|потеряйте|до уплаты|Поздняя оплата/);
  }
  assert.match(renderScreen(s,4,1,false),/Выбрать бонус/);
 }
 for(const id of ['fire','debts','sabotage'])assert.doesNotMatch(panel(swan('catherine_i',id)),/Заплатите|потеряйте/);
});
test('Милюков передаёт карту Екатерине II — цена и эффект применяются уже при просмотре',()=>{
 const s=reduce(scenario('milyukov'),{type:'SWAN_PASS',target:1});
 for(const view of [deckEventContent(s),panel(s)]){
  assert.match(view,/1 млрд ₽ за \+4% поддержки/);
  assert.doesNotMatch(view,/500 млн ₽|\+2%/);
 }
 const next=reduce(s,{type:'SWAN',accept:true});
 assert.equal(next.players[1].cash,s.players[1].cash-1000);
 assert.equal(getVotes(next,1)-getVotes(s,1),4);
});
test('Екатерина II видит удвоенные положительные эффекты и обычные штрафы',()=>{
 for(const [id,pattern] of [['hotline',/1 млрд ₽.+\+8%/],['chance',/4–6.+\+2%/],['blizzard',/500 млн ₽.+2%/],['factory',/400 млн ₽/],['treasury',/500 млн ₽/],['work',/1,5 млрд ₽ за \+6%/]]){
  const s=swan('catherine',id);
  for(const view of [deckEventContent(s),panel(s)])assert.match(view,pattern);
 }
 const fire=swan('catherine','fire');
 assert.doesNotMatch(deckEventContent(fire),/×2/);
});
test('Оплата «Метели» меняет сообщение вместе с бюджетом и фактической поддержкой',()=>{
 for(const [start,gain] of [[0,0],[1,1],[9,2]]){
  const s=swan('lenin','blizzard');s.players[0].bonusVotes=start;
  const unpaid=reduce(s,{type:'SWAN',accept:false});
  const paid=reduce(unpaid,{type:'SWAN_SETTLE',index:0});
  assert.equal(paid.players[0].cash,1000);
  assert.equal(getVotes(paid,0)-getVotes(unpaid,0),gain);
  const restored=parseCampaign(JSON.stringify(paid));
  assert.ok(restored);
  assert.match(panel(restored),/Долг погашен · −1 млрд ₽/);
  assert.doesNotMatch(panel(restored),/до уплаты|Откройте «Карты»/);
  if(gain)assert.ok(panel(restored).includes('+'+gain+'% поддержки'));
  else assert.doesNotMatch(panel(restored),/\+\d+%/);
  assert.throws(()=>reduce(paid,{type:'SWAN_SETTLE',index:0}));
 }
});
test('Оплата старой карты не затирает результат нового события',()=>{
 const s=swan('lenin','treasury');s.players[0].swanDebts=['blizzard'];
 const before=reduce(s,{type:'SWAN',accept:true});
 const after=reduce(before,{type:'SWAN_SETTLE',index:0});
 assert.deepEqual(after.decision,before.decision);
});
function verdict(id,hasCity=true,second='nicholas'){
 const before=party('lenin',second);
 before.phase='decision';before.players[0].position=2;
 before.decision={kind:'lawyer',title:'Юрист',text:''};before.players[1].hand[0]=id;
 if(hasCity)before.regions[3]={owner:1,level:'base'};
 const action={type:'LAW_SUE',index:0,target:1};
 const s=reduce(before,action),r=courtResult(before,s,action);
 return viewer=>deckVerdictContent({...s,network:{viewer,connected:true}},r);
}
test('Вердикт приводит в выбор города только того участника, которому он доступен',()=>{
 const html=verdict('border-dispute');
 assert.match(html(0),/Истец бесплатно размещает объект в городе ответчика/);
 assert.match(html(0),/data-action="eventCard"[^>]*>Выбрать город/);
 assert.doesNotMatch(html(1),/Выбрать город/);
 const unavailable=verdict('border-dispute',false)(0);
 assert.match(unavailable,/нет подходящего города/);
 assert.doesNotMatch(unavailable,/Выбрать город/);
 const hq=verdict('common-victory');
 assert.match(hq(1),/Выбрать город/);assert.doesNotMatch(hq(0),/Выбрать город/);
});
test('Судебная ничья показывает переход на Старт и реальные суммы, в том числе при удвоении',()=>{
 const plain=verdict('court-draw')(0);
 assert.match(plain,/Оба участника переходят на «Старт»/);
 assert.equal(plain.match(/\+850 млн ₽/g)?.length,2);
 assert.doesNotMatch(plain,/Казна →/);
 const doubled=verdict('court-draw',true,'stalin')(0);
 assert.equal(doubled.match(/\+1,7 млрд ₽/g)?.length,2);
 assert.match(doubled,/Под следствием · Иосиф Сталин/);
 assert.doesNotMatch(doubled,/Оба участника переходят/);
});
