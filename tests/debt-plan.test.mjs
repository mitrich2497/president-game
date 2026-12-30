import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,getVotes,voteTarget,winningSwanPayments} from '../web/engine.js';
import {botTurnAction} from '../web/ability-actions.js';
import {officeAdvice} from '../web/office-advice.js';
import {parseCampaign} from '../web/storage.js';

function game(cash,bonusVotes,swanDebts,count=2){
 const players=['lenin','brezhnev','anna','witte','nicholas','kolchak'].slice(0,count).map((persona,i)=>({persona,bot:!i}));
 const s=newGame({players});
 Object.assign(s.players[0],{cash,bonusVotes,swanDebts});
 s.decks.swan=s.decks.swan.filter(id=>!swanDebts.includes(id));
 return s;
}
const step=s=>reduce(s,botTurnAction(s));

test('Для победы нужны две «двойки», самый крупный штраф оставляем на руках',()=>{
 for(const count of [2,3,6]){
  const goal=voteTarget(count),s=game(2000,goal+3,['collapse','blizzard','strike'],count);
  assert.deepEqual(winningSwanPayments(s),{cost:2000,indices:[2,1],after:goal});
  assert.deepEqual(officeAdvice(s,0).rows,[['«Мои карты»','2×2%'],['Оплатить 2 млрд ₽',goal-4+'% → '+goal+'%']]);
  const first=step(s),saved=parseCampaign(JSON.stringify(first)),final=step(saved);
  assert.equal(final.winner,0);
  assert.deepEqual(final.players[0].swanDebts,['collapse']);
  assert.equal(final.players[0].cash,0);
 }
});

test('Две малые оплаты дешевле «Краха», но недоступная победа не обнуляет бюджет',()=>{
 const s=game(1500,54,['leak','gossip','collapse']);
 assert.equal(winningSwanPayments(s).cost,1000);
 assert.equal(step(step(s)).players[0].cash,500);
 for(const [cash,votes] of [[999.5,54],[1500,52]]){
  Object.assign(s.players[0],{cash,bonusVotes:votes});
  assert.equal(winningSwanPayments(s),null);
  assert.notEqual(officeAdvice(s,0).title,'Победа по голосам');
  let at=s;
  while(botTurnAction(at).type==='SWAN_SETTLE')at=step(at);
  assert.ok(at.players[0].cash>=400);
  assert.equal(at.winner,null);
 }
});

test('Победную оплату «Метели» можно сохранить, отклонив сделку или покупку при дубле',()=>{
 for(const inbox of [false,true]){
  const s=game(1000,51,['blizzard']);
  s.players[0].position=17;
  if(inbox){
   s.regions[19]={owner:1,level:'base',rentCollected:0};
   s.cityOffers=[{id:1,position:19,seller:1,buyer:0,price:500}];s.cityInbox=[1];s.cityOfferSerial=1;
  }
  const at=inbox?s:reduce(s,{type:'ROLL',dice:[1,1]});
  assert.equal(winningSwanPayments(at),null);
  if(!inbox)assert.equal(officeAdvice(at,0).short,'Победа после дубля');
  const ready=step(at);
  assert.equal(ready.players[0].cash,1000);
  assert.equal(getVotes(ready,0),49);
  assert.equal(step(ready).winner,0);
 }
});
