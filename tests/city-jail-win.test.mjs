import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,voteTarget} from '../web/engine.js';
import {botTurnAction} from '../web/ability-actions.js';
import {parseCampaign} from '../web/storage.js';

const play=(s,...actions)=>actions.reduce((state,a)=>parseCampaign(JSON.stringify(reduce(state,a))),s);
function inbox(persona,cash,rent){
 const s=newGame({players:[{persona:'anna',bot:false},{persona,bot:true}]});
 s.regions={5:{owner:0,level:'base',rentCollected:250},21:{owner:1,level:'base',rentCollected:rent}};
 Object.assign(s.players[1],{position:12,jail:2,cash});
 return play(s,{type:'CITY_OFFER',position:5,buyer:1,price:150},{type:'ROLL',dice:[1,2]},{type:'END_TURN'});
}
const bot=s=>play(s,botTurnAction(s));

test('Бот сохраняет победную продажу после выхода из-под следствия с учётом цены выхода',()=>{
 for(const [hero,rent,exit] of [['lenin',200,'LENIN_CONTINUE'],['nicholas',700,'JAIL_PAY']]){
  const s=inbox(hero,14900,rent);
  assert.deepEqual(botTurnAction(s),{type:'CITY_REPLY',id:1,accept:false});
  const jail=bot(s);
  assert.equal(botTurnAction(jail).type,exit);
  const released=bot(jail);
  assert.deepEqual(botTurnAction(released),{type:'CITY_BANK',position:21});
  const won=bot(released);
  assert.equal(won.winner,1);
  assert.equal(won.players[1].cash,15000);
  assert.equal(botTurnAction(inbox(hero,14900,rent-1)).accept,true);
  s.players[1].bonusVotes=voteTarget(s)-2;
  assert.equal(bot(s).winner,1); // The offer itself now wins, with no release needed.
 }
});

test('Выкуп из-под следствия должен оставить деньги на победное погашение штрафа',()=>{
 for(const cash of [1250,1249.5]){
  const s=inbox('nicholas',cash,0);
  s.players[1].bonusVotes=voteTarget(s)-1;
  s.players[1].swanDebts=['blizzard'];
  s.decks.swan=s.decks.swan.filter(id=>id!=='blizzard');
  assert.equal(botTurnAction(s).accept,cash<1250);
  if(cash===1250)assert.equal(bot(bot(bot(s))).winner,1);
 }
});

test('Последние 250 млн идут на выход только при гарантированной победе',()=>{
 for(const [cash,rent,action] of [[250,30000,'JAIL_PAY'],[249.5,30000,'JAIL_TRY'],[250,29999,'JAIL_TRY']]){
  const s=inbox('nicholas',cash,rent);
  const jail=play(s,{type:'CITY_REPLY',id:1,accept:false});
  assert.equal(botTurnAction(jail,()=>0).type,action);
  if(action==='JAIL_PAY')assert.equal(bot(bot(jail)).winner,1);
 }
});
