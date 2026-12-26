import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,PERSONAS,SWAN,isDieCard,cardChoice,getVotes} from '../web/engine.js';
import {botTurnAction} from '../web/ability-actions.js';
import {parseCampaign} from '../web/storage.js';
import {turnDice} from '../web/turn-flow.js';
import {renderScreen} from '../web/view.js';
import {RoomCore} from '../multiplayer-core.mjs';

function land(id='hotline',persona='stolypin',dice=[4,1]){
 const game=newGame({players:[persona,persona==='nicholas'?'stalin':'nicholas'].map(persona=>({persona,bot:false}))});
 game.players[0].position=40-dice[0]-dice[1];
 game.decks.swan=[id];
 const moved=reduce(game,{type:'ROLL',dice});
 return moved.decision?.kind==='moveChoice'?reduce(moved,{type:'KOLCHAK_MOVE',double:false}):moved;
}
const choose=s=>reduce(s,{type:'SWAN',accept:true});
const roll=value=>({type:'CARD_CHOICE',value:'roll',die:value});
const restore=s=>parseCampaign(JSON.stringify(s));
const screen=(s,dice=null)=>renderScreen(s,s.players[s.current].position,1,!!dice,dice);
const faces=html=>[...html.matchAll(/aria-label="Кубик: (\d)"/g)].map(m=>Number(m[1]));

test('Hotline presents only its own face before and after reload, without another movement',()=>{
 const pending=choose(land());
 assert.deepEqual(pending.lastRoll.dice,[4,1]);
 assert.deepEqual(faces(screen(pending)),[]);
 for(const face of [2,4]){
  const action=roll(face),result=reduce(pending,action);
  const dice=turnDice(action,result);
  assert.deepEqual(dice,[face]);
  const during=screen(pending,dice);
  assert.deepEqual(faces(during),[face]);
  assert.match(during,/card-cube/);
  assert.doesNotMatch(during,/NaN|ДУБЛЬ|шагов|шага</);
  for(const game of [result,restore(result)]){
   assert.deepEqual(game.cardRoll,{player:0,cardId:'hotline',value:face});
   assert.equal(game.players[0].position,40);
   assert.equal(game.players[0].cash,1500);
   assert.equal(game.players[0].bonusVotes,face===2?0:4);
   assert.deepEqual(faces(screen(game)),[face]);
   assert.match(screen(game),new RegExp('Выпало '+face));
   assert.doesNotMatch(screen(game),/dice-theatre/);
  }
  const old=structuredClone(result);
  delete old.cardRoll;
  assert.deepEqual(faces(screen(restore(old))),[face]);
 }
});

test('Swan 10 awards Kolchak one point on 4–6, independent of the movement double',()=>{
 for(const [persona,reward] of [['kolchak',1],['catherine',2]]){
  const pending=choose(land('chance',persona,[2,2]));
  assert.equal(pending.decision.card.number,10);
  assert.equal(cardChoice(pending).find(o=>o.value==='roll').details,'4–6 на кубике · +'+reward+'% поддержки');
  for(let face=1;face<=6;face++){
   const result=restore(reduce(pending,roll(face)));
   const expected=face>=4?reward:0;
   assert.equal(getVotes(result,0)-getVotes(pending,0),expected);
   assert.equal(result.players[0].retainedSwan?.chance,expected||undefined);
   const html=screen(result);
   assert.deepEqual(faces(html),[face]);
   assert.ok(html.includes('Выпало '+face+'. '+(expected?'+'+reward+'% поддержки.':'Поддержка не начислена.')));
   assert.ok(html.includes(expected?'Награда за 4–6 · карта сохранена':'Для награды нужно 4–6 на кубике'));
   assert.match(html,/Ход за дубль/);
   const again=reduce(result,{type:'END_TURN'});
   assert.equal(again.phase,'ready');
   assert.equal(again.current,0);
   assert.equal(getVotes(again,0),getVotes(result,0));
  }
 }
});

test('all five Swan checks use one face for all heroes, including reversed losses and doubled awards',()=>{
 const cards=SWAN.filter(isDieCard);
 assert.deepEqual(cards.map(c=>c.id),['chance','debts','fire','hotline','network']);
 for(const persona of Object.keys(PERSONAS))for(const card of cards){
  const pending=choose(land(card.id,persona));
  const factor=persona==='catherine'?2:1;
  for(let face=1;face<=6;face++){
   const action=roll(face),after=restore(reduce(pending,action));
   const expected=card.threshold?(face>=card.threshold?card.votes*factor:0)
    :(face<=3?card.votes*(persona==='catherine_i'?1:-1):0);
   assert.deepEqual(turnDice(action,after),[face]);
   assert.equal(after.players[0].cash,2000-(card.cost||0)*factor);
   assert.equal(after.players[0].bonusVotes,expected);
   assert.equal(after.players[0].position,40);
   assert.equal(after.extraRoll,false);
   assert.match(after.decision.text,new RegExp('^Выпало '+face));
  }
 }
});

test('declining or paying instead of rolling never shows the previous pair or invokes a roll',()=>{
 for(const [card,value] of [['hotline','continue'],['fire','pay'],['debts','pay']]){
  const action={type:'CARD_CHOICE',value};
  const result=reduce(choose(land(card)),action);
  assert.equal(turnDice(action,result),null);
  assert.equal(result.cardRoll,undefined);
  assert.deepEqual(faces(screen(restore(result))),[]);
 }
});

test('bots use the resolved face, and a card cannot consume or create movement doubles',()=>{
 const pending=choose(land('chance','stolypin',[3,3]));
 pending.players[0].bot=true;
 const action=botTurnAction(pending);
 assert.equal(action.value,'roll');
 const result=reduce(pending,action);
 assert.deepEqual(turnDice(action,result),[result.cardRoll.value]);
 assert.equal(result.extraRoll,true);
 const again=reduce(result,{type:'END_TURN'});
 assert.equal(again.current,0);
 assert.equal(again.cardRoll,undefined);
 assert.deepEqual(faces(screen(again)),[]);
 const move={type:'ROLL',dice:[2,5]};
 assert.deepEqual(turnDice(move,reduce(again,move)),[2,5]);
 assert.deepEqual(turnDice({type:'JAIL_TRY',dice:[5,5]},{}),[5,5]);
});

test('a passed card credits and names the recipient and the next queued card does not reroll it',()=>{
 const delegated=reduce(land('hotline','milyukov'),{type:'SWAN_PASS',target:1});
 const pending=choose(delegated);
 const result=reduce(pending,roll(4));
 assert.equal(result.players[0].cash,2000);
 assert.equal(result.players[1].cash,1500);
 assert.equal(result.cardRoll.player,1);
 const toss=screen(pending,[4]).split('class="toss-player">')[1].split('</div>')[0];
 assert.match(toss,/data-actor="1"/);
 assert.match(toss,/<strong>Николай II<\/strong>/);
 const sequence=choose(land('chance'));
 sequence.cardChain.queue.push({actor:0,deck:'swan'});
 sequence.decks.swan=['network'];
 const next=reduce(sequence,roll(5));
 assert.equal(next.decision.card.id,'network');
 assert.deepEqual(turnDice(roll(5),next),[5]);
 assert.equal(choose(next).cardRoll,undefined);
});

test('both seats see the same server roll even on retry and reconnect',()=>{
 let draws=0;
 const server=new RoomCore({die:()=>{draws++;return 6;}});
 const host=server.create('A'),guest=server.join(host.code,'B'),room=server.get(host.code);
 room.game=choose(land());
 const input={kind:'action',revision:room.revision,request:'hotline-once',action:roll(1)};
 for(const data of [server.command(host.code,host.token,input),server.command(host.code,host.token,input),server.poll(host.code,guest.token,-1)]){
  assert.deepEqual(turnDice(data.event.action,data.game),[6]);
  assert.deepEqual(faces(screen(data.game)),[6]);
  assert.equal(data.game.players[0].cash,1500);
  assert.equal(data.game.players[0].bonusVotes,4);
 }
 assert.equal(draws,1);
});
