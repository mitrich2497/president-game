import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,canSwapAfterCourt,canSettleSwan,getVotes,SWAN} from '../web/engine.js';
import {botTurnAction} from '../web/ability-actions.js';
import {parseCampaign} from '../web/storage.js';
import {courtResult,deckEventContent,deckVerdictContent,lawyerSwapContent} from '../web/deck-ui.js';
import {endTurnLabel} from '../web/arrival-ui.js';
import {reviewCards,reviewPage} from '../web/card-review.js';
import {transferContent} from '../web/swan-transfer.js';

const pass={type:'SWAN_PASS',target:2},accept={type:'SWAN'},end={type:'END_TURN'};
const play=(s,...actions)=>actions.reduce((state,a)=>parseCampaign(JSON.stringify(reduce(state,a))),s);
function event(recipient,card='assignment',jailed=false){
 const s=newGame({players:['milyukov','kerensky',recipient].map(persona=>({persona,bot:false}))});
 // Force a reshuffle after the first verdict, with six distinct held cards.
 s.players[0].hand=['false-votes','double-fine'];
 s.players[1].hand=['court-draw','budget-leak'];
 s.players[2].hand=['clean','evidence'];
 if(jailed)Object.assign(s.players[2],{position:12,jail:3});
 s.decks={edition:2,lawyer:[],swan:[card],travel:['justice','flexibility']};
 return play(s,{type:'ROLL',dice:[1,3]});
}

test('Передача командировки под следствие не обещает поездку и не тратит колоду',()=>{
 for(const card of SWAN.filter(c=>c.effect==='travel')){
  const start=event('catherine',card.id,true);
  assert.match(transferContent(start),/Без поездки/);
  const given=play(start,pass);
  assert.match(deckEventContent(given),/Под следствием командировка недоступна/);
  const after=play(given,accept);
  assert.match(after.decision.text,/Под следствием/);
  assert.match(reviewPage(after,reviewCards(after),0),/Под следствием командировка недоступна/);
  assert.deepEqual(after.decks.travel,start.decks.travel);
  assert.equal(after.players[2].jail,3);
 }
});

test('«Общая победа» оставляет действующее следствие, даже когда у ответчика есть город для штаба',()=>{
 const s=newGame({mode:'manual'});
 Object.assign(s.players[1],{position:12,jail:2,hand:['common-victory','clean']});
 s.players[0].hand=['evidence','false-votes'];
 s.regions[1]={owner:1,level:'base'};
 const before=play(s,{type:'ROLL',dice:[1,1]}),action={type:'LAW_SUE',index:0,target:1};
 const after=play(before,action);
 assert.equal(after.players[1].jail,2);
 assert.match(after.decision.text,/Без нового следствия/);
 const verdict=deckVerdictContent(after,courtResult(before,after,action));
 assert.match(verdict,/Штаб сейчас недоступен/);
 assert.match(verdict,/Без нового следствия/);
});

test('Дубль в переданной командировке не обещает новый ход после выигранного обвинения',()=>{
 for(const hero of ['nicholas','catherine']){
  const won=play(event(hero),pass,accept,{type:'TRAVEL'},{type:'CARD_CHOICE',value:'1'},
   {type:'ROLL',dice:[3,3]},{type:'COURT_RESPONSE',accept:true,index:0},{type:'COURT_RESPONSE',accept:false});
  assert.ok(canSwapAfterCourt(won));
  assert.equal(new Set(won.players.flatMap(p=>p.hand)).size,6);
  const label=hero==='catherine'?'Следующая карта':'Завершить действие';
  assert.equal(endTurnLabel(won),label);
  assert.ok(lawyerSwapContent(won).includes(label));
  const swapped=play(won,{type:'LAW_SWAP',index:1});
  assert.equal(swapped.decision.kind,'end');
  assert.equal(canSwapAfterCourt(swapped),false);
  for(const s of [won,swapped]){
   const next=play(s,end);
   if(hero==='catherine')assert.equal(next.decision.card.id,'justice');
   else assert.equal(next.current,1);
  }
 }
});

test('Заимствованный ход не разрешает погасить старый штраф и победить раньше своей очереди',()=>{
 const settle={type:'SWAN_SETTLE',index:0},roll={type:'ROLL',dice:[1,2]};
 for(const card of ['suspicion','flexibility'])for(const double of [false,true]){
  const s=newGame({players:['milyukov','anna','nicholas'].map((persona,id)=>({persona,bot:id===2}))});
  s.players[0].swanDebts=['leak'];
  Object.assign(s.players[2],{swanDebts:['blizzard'],bonusVotes:41});
  s.decks.swan=['assignment'];s.decks.travel=[card];
  const trip=play(s,{type:'ROLL',dice:double?[2,2]:[1,3]},pass,accept,{type:'TRAVEL'});
  const beforeRoll=card==='flexibility';
  const delegated=beforeRoll?play(trip,{type:'CARD_CHOICE',value:'1'}):trip;
  delete delegated.cardChain.order; // В старых сохранениях нет порядка карт.
  const loaded=parseCampaign(JSON.stringify(delegated));
  assert.equal(loaded.current,2);
  assert.equal(getVotes(loaded,2),39);
  assert.equal(canSettleSwan(loaded,0),false);
  assert.throws(()=>reduce(loaded,settle),/в свой ход/);
  assert.notEqual(botTurnAction(loaded).type,'SWAN_SETTLE');
  let next=beforeRoll?play(loaded,roll,end):play(loaded,end);
  if(double){
   assert.equal(next.current,0);
   assert.ok(canSettleSwan(next,0));
   next=play(next,roll,end);
  }
  assert.equal(next.current,1);
  next=play(next,roll,end);
  if(!beforeRoll){
   assert.equal(next.current,0); // Получатель пропустил ход после «Подозрительности».
   assert.ok(canSettleSwan(next,0));
   next=play(next,roll,end,roll,end);
  }
  assert.equal(next.current,2);
  assert.equal(play(next,settle).winner,2);
 }
});
