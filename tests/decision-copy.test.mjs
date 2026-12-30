import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,cardChoice,PERSONAS} from '../web/engine.js';
import {railPass} from '../web/rail-pass.js';
import {botTurnAction} from '../web/ability-actions.js';
import {deckEventContent,lawyerCards,lawyerSwapContent} from '../web/deck-ui.js';
import {airportModeContent} from '../web/airport-mode.js';
import {debateScreen} from '../web/debate-ui.js';

const party=(...ids)=>newGame({players:ids.map(persona=>({persona,bot:false}))});
const open=s=>reduce(s,{type:'SWAN',accept:true});
function swan(id,persona='lenin'){
 const s=party(persona,'nicholas');
 s.decks.swan=[id];
 return reduce(s,{type:'ROLL',dice:[1,3]});
}

test('Саботаж без штаба явно предлагает бесплатный выход. Бот сохраняет деньги',()=>{
 for(const cash of [0,250,2000]){
  const s=swan('sabotage');
  s.players[0].cash=cash;
  s.regions[1]={owner:0,level:'regional_office'};
  s.regions[3]={owner:1,level:'headquarters'};
  assert.match(deckEventContent(s),/нет штабов/i);
  const t=open(s);
  assert.equal(cardChoice(t)[0].value,'continue');
  assert.match(deckEventContent(t),/Продолжить бесплатно/);
  const a=botTurnAction(t);
  assert.deepEqual(a,{type:'CARD_CHOICE',value:'continue'});
  assert.equal(reduce(t,a).players[0].cash,cash);
 }
});

test('Саботаж со штабом сохраняет выбор, а Екатерина I получает свой бонус',()=>{
 const s=swan('sabotage');
 s.regions[3]={owner:0,level:'headquarters'};
 const t=open(s);
 assert.deepEqual(cardChoice(t).map(o=>o.value),['pay','3']);
 const paid=reduce(t,{type:'CARD_CHOICE',value:'pay'});
 assert.equal(paid.players[0].cash,s.players[0].cash-250);
 assert.equal(paid.regions[3].level,'headquarters');
 const bonus=open(swan('sabotage','catherine_i'));
 assert.deepEqual(cardChoice(bonus).map(o=>o.value),['pay']);
 assert.equal(reduce(bonus,botTurnAction(bonus)).players[0].cash,bonus.players[0].cash+250);
});

test('Карты указывают, кому должен принадлежать город и что мешает открыть штаб',()=>{
 for(const [id,own] of [['construction',false],['development',false],['reinforcement',true],['hq-boom',true]]){
  const s=swan(id);
  s.regions[1]={owner:0,level:'base',infrastructure:{1:1}};
  s.regions[3]={owner:0,level:'base'};
  s.regions[5]={owner:1,level:'base'};
  assert.match(deckEventContent(s),own?/в своём городе без построек и чужих объектов/:/городе соперника/);
  assert.deepEqual(cardChoice(open(s)).map(o=>o.value),[own?'3':'5']);
 }
 const s=party('lenin','kolchak');
 s.phase='decision';s.decision={kind:'lawyer'};
 s.players[0].hand=['common-victory','empty-claims'];
 for(const text of [lawyerCards(s.players[0]),lawyerSwapContent(s)]){
  assert.match(text,/в своём городе без чужих объектов/);
  assert.doesNotMatch(text,/в любом городе/);
 }
});

test('Командировка различает карту из коллекции и способность, предупреждает об исключении для Ленина',()=>{
 for(const persona of ['lenin','elizabeth']){
  const travel=id=>{
   const s=party(persona,'nicholas');
   s.players[0].position=19;s.decks.travel=[id];
   return reduce(s,{type:'ROLL',dice:[1,2]});
  };
  const skip=travel('suspicion');
  assert.match(deckEventContent(skip),/Ленин сохраняет ход/);
  assert.equal(!!reduce(skip,{type:'TRAVEL'}).players[0].skip,persona!=='lenin');
  const gift=travel('charisma');
  assert.match(deckEventContent(gift),/Второй способности она не даёт/);
  const recipient=reduce(gift,{type:'TRAVEL'}).players[0];
  assert.equal(recipient.extraPersonas.length,1);
  assert.equal(recipient.persona,persona);
 }
});

test('Командировка · наличие целей совпадает на билете и в окне карты, включая сетевого зрителя',()=>{
 function trip(id){
  const s=party('lenin','nicholas');
  s.players[0].position=19;
  s.decks.travel=[id];
  return reduce(s,{type:'ROLL',dice:[1,2]});
 }
 function check(s,expected,unexpected){
  const masked=structuredClone(s);
  delete masked.decks;
  masked.players[0].hand=masked.players[0].hand.map(()=>null);
  masked.network={viewer:1,connected:true};
  for(const state of [s,masked]){
   for(const html of [deckEventContent(state),railPass(state,{icon:()=>'',disabled:state===masked})]){
    assert.match(html,expected);
    assert.doesNotMatch(html,unexpected);
    assert.match(html,/data-action="travel"/);
    assert.equal(/data-action="travel"[^>]*disabled/.test(html),state===masked);
   }
  }
 }
 const visit=trip('audacity');
 visit.regions[1]={owner:0,level:'base'};
 check(visit,/У соперников пока нет городов[\s\S]*Продолжить/,/Выбрать маршрут/);
 const stay=reduce(visit,{type:'TRAVEL'});
 assert.equal(stay.decision.kind,'end');
 assert.equal(stay.players[0].position,22);
 visit.regions[1].owner=1;
 check(visit,/Выбрать маршрут/,/У соперников пока нет городов/);
 assert.equal(reduce(visit,{type:'TRAVEL'}).decision.purpose,'visit');
 const gift=trip('charisma');
 gift.players[1].extraPersonas=Object.keys(PERSONAS).filter(id=>!gift.players.some(p=>p.persona===id));
 check(gift,/Свободных карт личности нет/,/Возьмите случайную карту|Колчак/);
 const remove=trip('skepticism');
 check(remove,/Нет доступных действий/,/Уберите|Снимите/);
 remove.regions[3]={owner:1,level:'base'};
 check(remove,/В ваших городах нет чужих объектов/,/Уберите|Снимите/);
 remove.regions[1]={owner:0,level:'base',infrastructure:{1:1}};
 check(remove,/Снимите чужой объект/,/Нет доступных действий/);
 assert.equal(reduce(remove,{type:'TRAVEL'}).decision.purpose,'remove');
});

function debate(a,b){
 const s=party('lenin','kolchak');
 s.players[0].bonusVotes=a;s.players[1].bonusVotes=b;
 s.phase='airport';s.airportMode='political';
 return reduce(s,{type:'AIRPORT',value:9});
}
test('Дебаты показывают каждому участнику свой выигрыш и возможную потерю',()=>{
 assert.match(airportModeContent('political',false),/до 2% голосов/);
 const s=debate(5,1);
 const stakes=viewer=>{
  const screen=debateScreen({...s,network:{viewer,connected:true}});
  return [...screen.matchAll(/<span class="db-diff">([^<]+) <strong class="(db-up|db-down)">([^<]+)<\/strong><\/span>/g)]
   .map(row=>row.slice(1));
 };
 assert.deepEqual(stakes(0),[['Победа','db-up','+1%'],['Проигрыш','db-down','−2%']]);
 assert.deepEqual(stakes(1),[['Победа','db-up','+2%'],['Проигрыш','db-down','−1%']]);
 assert.match(debateScreen(debate(1,1)),/На кону <strong>1%/);
 assert.match(debateScreen(debate(0,0)),/На кону <strong>0%/);
 for(const b of [0,1,2,4]){
  const pick=t=>reduce(t,{type:'DEBATE_PICK',strategy:'attack'});
  const t=reduce(pick(pick(debate(5,b))),{type:'DEBATE_ROLL',dice:[6,1]});
  assert.equal(t.decision.transfer,Math.min(2,b));
  assert.doesNotMatch(debateScreen(t),/На кону/);
  assert.ok(debateScreen(t).includes(b?'+'+Math.min(2,b)+'% голосов':'Без перемен'));
 }
});
