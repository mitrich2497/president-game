import test from 'node:test';
import assert from 'node:assert/strict';
import {getVotes,newGame,PERSONAS,reduce,RuleViolation,scenario,travelRoute} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
import {renderScreen} from '../web/view.js';

const restore=s=>parseCampaign(JSON.stringify(s));
const roll=(a,b)=>({type:'ROLL',dice:[a,b]});
const end={type:'END_TURN'};

test('Штраф «Метели» уменьшает видимый прирост до оплаты, но не саму награду',()=>{
 for(const [id,reward] of [['chance',1],['hotline',4],['debates',2]]){
  const start=newGame({human:'nicholas'}),double=roll(2,2);
  start.decks.swan=[id,'blizzard'];
  const pending=[double,{type:'SWAN',accept:false},end,double,{type:'SWAN'}].reduce(reduce,start);
  const change='Награда +'+reward+'%. С учётом штрафа поддержка 0% → '+Math.max(0,reward-2)+'%';
  const die=id!=='debates';
  if(die)assert.ok(renderScreen(pending,8,1,true,[6]).includes(change));
  const result=restore(die?reduce(pending,{type:'CARD_CHOICE',value:'roll',die:6}):pending);
  assert.ok(result.decision.text.includes(change));
  assert.equal(getVotes(result,0),Math.max(0,reward-2));
  assert.equal(result.players[0].retainedSwan[id],reward);
  const paid=reduce(result,{type:'SWAN_SETTLE',index:0});
  assert.equal(getVotes(paid,0),reward);
  assert.equal(paid.players[0].cash,result.players[0].cash-1000);
 }
});

test('Потери при нуле и последующая награда не приписываются несуществующему долгу',()=>{
 const start=newGame({human:'nicholas'}),double=roll(2,2);
 start.decks.swan=['recognition','fire'];
 const loss=[double,{type:'SWAN'},{type:'CARD_CHOICE',value:'roll',die:1}].reduce(reduce,start);
 assert.match(loss.decision.text,/Штраф −2%.*0% → 0%/);
 const award=[end,double,{type:'SWAN'}].reduce(reduce,restore(loss));
 assert.match(award.decision.text,/Награда \+1%.*прошлых потерь.*0% → 0%/);
 assert.doesNotMatch(award.decision.text,/штрафа|долга/);
 assert.equal(getVotes(award,0),0);
});

test('Екатерина II · «Риск» выдаёт обе карты «Чёрный лебедь» до второй командировки',()=>{
 const start=newGame();
 start.decks.swan=['growth','treasury','assignment'];
 start.decks.travel=['industry','risk'];
 const swan={type:'SWAN'};
 const first=[roll(1,3),swan,{type:'TRAVEL'}].reduce(reduce,start);
 assert.equal(first.decision.card.id,'treasury');
 const second=reduce(restore(first),swan);
 assert.equal(second.decision.card.id,'growth');
 const next=reduce(restore(second),swan);
 assert.equal(next.decision.card.id,'industry');
 assert.equal(next.players[0].cash,4500);
 assert.deepEqual(next.cardChain.queue,[]);
});

test('Прогноз командировки учитывает иммунитет Ленина и наличие карт личности',()=>{
 for(const human of ['lenin','nicholas'])for(const card of ['suspicion','authority','charisma']){
  const start=newGame({human});
  start.players[0].position=19;
  start.decks.travel=[card];
  const trip=reduce(start,roll(1,2));
  const after=reduce(trip,{type:'TRAVEL'});
  assert.match(travelRoute(trip).note,after.players[0].skip?/пропустите следующий ход/:/Ленин не пропустит/);
  if(card==='charisma'){
   assert.equal(after.players[0].extraPersonas.length,1);
   trip.players[1].extraPersonas=Object.keys(PERSONAS).filter(id=>!trip.players.some(p=>p.persona===id));
   assert.match(travelRoute(trip).note,/Свободных карт личности нет/);
   assert.deepEqual(reduce(trip,{type:'TRAVEL'}).players[0].extraPersonas,[]);
  }
 }
});

test('Победная выплата за «Старт» отменяет пропуск хода и повторное открытие карты',()=>{
 for(const card of ['authority','freedom']){
  const start=newGame();
  Object.assign(start.players[0],{cash:14000,position:43});
  start.decks.travel=[card];
  const trip=reduce(start,roll(1,2));
  if(card==='authority')assert.match(travelRoute(trip).note,/победу/);
  const next=reduce(trip,{type:'TRAVEL'});
  const after=card==='freedom'?reduce(next,{type:'CARD_CHOICE',value:'24:forward'}):next;
  assert.deepEqual([after.winner,after.players[0].skip],[0,0]);
  for(const s of [after,restore(after)]){
   const html=renderScreen(s,24,1,false,null);
   assert.match(html,/data-action="results"/);
   assert.doesNotMatch(html,/data-action="eventCard"/);
  }
 }
});

test('Панель целей не округляет неполные 15 млрд ₽ до победы после продажи',()=>{
 const start=newGame({mode:'manual'});
 start.regions[5]={owner:0,level:'base',rentCollected:251};
 start.players[0].cash=14500;
 const sold=[{type:'CITY_OFFER',position:5,buyer:1,price:499},roll(1,2),end,
  {type:'CITY_REPLY',id:1,accept:true},roll(1,2),end].reduce(reduce,start);
 start.players[0].cash=14874;
 const bank=reduce(start,{type:'CITY_BANK',position:5});
 for(const [s,budget] of [[sold,'14,999'],[bank,'14,9995']]){
  assert.equal(s.winner,null);
  const goals=renderScreen(restore(s),3,1,false,null).split('class="rp-goals"')[1];
  assert.ok(goals.includes('<b>'+budget+'</b>'));
 }
});

test('Екатерина II · «Гибкость» сохраняет бросок сейчас и пропуск следующего хода после Президента',()=>{
 const start=newGame();
 start.decks.swan=['assignment'];
 start.decks.travel=['flexibility','authority'];
 const ready=[roll(1,3),{type:'SWAN'},{type:'TRAVEL'},end,{type:'TRAVEL'},{type:'CARD_CHOICE',value:'1'}].reduce(reduce,start);
 const saved=restore(ready);
 assert.ok(saved);
 assert.deepEqual([saved.current,saved.phase,saved.players[0].position,saved.players[0].skip],[0,'ready',6,1]);
 assert.equal(restore({...ready,cardChain:undefined}),null);
 assert.equal(restore({...ready,lastExit:undefined}),null);
 const move=reduce(saved,roll(1,2));
 assert.equal(move.players[0].position,9);
 const skipped=[end,roll(1,2),end].reduce(reduce,move);
 assert.deepEqual([skipped.round,skipped.current,skipped.players[0].skip],[2,1,0]);
 assert.equal([roll(1,3),end].reduce(reduce,skipped).current,0);
});

test('Анна и Столыпин · второе действие требует другого города и после перезагрузки',()=>{
 for(const [hero,action,other] of [
  ['anna',{type:'INFRA_REMOVE',position:3,target:1},1],
  ['stolypin',{type:'INFRA_PLACE',position:19},5]
 ]){
  const second=restore(reduce(scenario(hero),action));
  assert.equal(second.decision.followup.used,action.position);
  for(const position of [action.position,String(action.position),[action.position]]){
   assert.throws(()=>reduce(second,{...action,position}),RuleViolation);
  }
  assert.equal(reduce(second,{...action,position:other}).decision.kind,'end');
 }
});
