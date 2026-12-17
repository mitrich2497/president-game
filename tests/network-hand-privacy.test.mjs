import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomCore} from '../multiplayer-core.mjs';
import {LAWYERS,actionPlayerId,campaignHistory} from '../web/engine.js';
import {campaignHand} from '../web/campaign-hand.js';
import {receivedLawyerCard} from '../web/deck-ui.js';

function setup(n,kerensky=false){
 const dice=[1,2],server=new RoomCore({now:()=>1000,die:()=>dice.shift()});
 const host=server.create('Хозяин'),code=host.code,seats=[host];
 for(let i=1;i<n;i++)seats.push(server.join(code,'Гость '+i));
 let serial=0;
 const room=()=>server.get(code);
 const poll=i=>server.poll(code,seats[i].token);
 const send=(i,kind,fields={})=>server.command(code,seats[i].token,{revision:room().revision,request:'privacy-'+(++serial),kind,...fields});
 if(kerensky)send(1,'hero',{persona:'kerensky'});
 seats.forEach((_,i)=>send(i,'ready',{ready:true}));
 send(0,'start');
 const s=room().game;
 const ids=LAWYERS.map(c=>c.id);
 for(const p of s.players)p.hand=ids.splice(0,2);
 s.decks.lawyer=ids;
 const act=action=>send(actionPlayerId(room().game),'action',{action});
 const restore=saved=>server.save(JSON.parse(JSON.stringify(saved)));
 return {room,seats,poll,act,restore};
}

// Verify the serialized reply, including the news, event, decisions and logs,
// with a fresh deck (no publicly spent card has been recycled).
function checkView(snapshot,s){
 const {game,you}=snapshot;
 assert.equal(game.network.viewer,you);
 assert.equal(game.decks,undefined);
 assert.equal(snapshot.event?.swapOwner,undefined);
 assert.deepEqual(campaignHand(game).cards.filter(c=>c.kind==='lawyer').map(c=>c.id),s.players[you].hand);
 for(const p of s.players)assert.deepEqual(game.players[p.id].hand,p.id===you?p.hand:[null,null]);
 const json=JSON.stringify(snapshot);
 const hidden=s.players.filter(p=>p.id!==you).flatMap(p=>p.hand).concat(s.decks.lawyer);
 for(const id of hidden){
  assert.ok(!json.includes(JSON.stringify(id)),'unexpected private id '+id);
  assert.ok(!json.includes(LAWYERS.find(c=>c.id===id).name),'unexpected private title '+id);
 }
}

test('Each seat sees only its two cards throughout the deal, swap, turn change and rejoin (2–6 players)',()=>{
 for(let n=2;n<=6;n++){
  const {room,seats,poll,act,restore}=setup(n);
  const check=()=>seats.forEach((_,i)=>checkView(poll(i),room().game));
  check();
  const s=room().game;
  s.players[0].position=2;
  s.phase='decision';s.decision={kind:'lawyer'};
  const owner=poll(0).game;
  const swapped=act({type:'LAW_SWAP',index:0});
  checkView(swapped,room().game);
  assert.equal(receivedLawyerCard(owner,swapped.game,swapped.event.action).id,swapped.game.players[0].hand[0]);
  assert.equal(poll(1).game.decision.text,'Кандидат заменил одну закрытую карту «Юрист».');
  check();
  restore(room());
  check();
  act({type:'END_TURN'});
  assert.equal(room().game.current,1);
  check();
 }
});

test('Neither exchange leaks the replaced slot, even to Kerensky or after a restart',()=>{
 for(const mode of ['ordinary','reaction','trip']){
  const {room,poll,act,restore}=setup(3,mode==='reaction');
  const s=room().game;
  s.current=2;
  if(mode==='trip'){
   s.players[2].position=19;s.decks.travel=['justice'];
   act({type:'ROLL'});act({type:'TRAVEL'});
   assert.equal(room().game.decision.purpose,'swap');
  }else{
   s.players[2].position=2;s.phase='decision';s.decision={kind:'lawyer'};
  }
  const saved=room(),before=poll(2).game;
  function replace(index){
   restore(saved);
   const action=mode==='trip'?{type:'CARD_CHOICE',value:String(index)}:{type:'LAW_SWAP',index};
   const owner=act(action);
   assert.deepEqual(owner.event.action,action);
   assert.equal(receivedLawyerCard(before,owner.game,action).id,owner.game.players[2].hand[index]);
   if(mode==='reaction')assert.equal(actionPlayerId(owner.game),1);
   restore(room());
   const visible=[poll(0),poll(1)];
   for(const snapshot of visible){
    assert.deepEqual(snapshot.event.action,{type:action.type});
    checkView(snapshot,room().game);
   }
   delete room().event.swapOwner; // Previous server's saved event.
   assert.deepEqual([poll(0),poll(1)],visible);
   return visible;
  }
  assert.deepEqual(replace(0),replace(1));
  if(mode==='reaction'){
   act({type:'KERENSKY_RESPONSE',accept:false});
   assert.match(poll(0).game.decision.text,/Ответный иск не предъявлен/);
  }
 }
});

test('A decisive lawsuit releases only the spent card and not the new or remaining card',()=>{
 const {room,seats,poll,act,restore}=setup(4);
 const s=room().game;
 s.players[0].cash=14999;s.players[0].position=2;
 s.phase='decision';s.decision={kind:'lawyer'};
 const spent=s.players[1].hand[0];
 act({type:'LAW_SUE',target:1,index:0});
 assert.equal(room().game.phase,'finished');
 assert.equal(room().game.winner,0);
 assert.notEqual(room().game.players[1].hand[0],spent);
 // Even a persisted legacy verdict with copies of both participants must
 // be projected afresh before any member opens the room.
 room().event.court.plaintiff=s.players[0];
 room().event.court.defendant=s.players[1];
 restore(room());
 for(let i=0;i<seats.length;i++){
  const result=poll(i);
  checkView(result,room().game);
  assert.equal(result.event.court.card.id,spent);
  for(const role of ['plaintiff','defendant']){
   assert.deepEqual(Object.keys(result.event.court[role]).sort(),['id','name','persona']);
  }
  assert.equal(result.event.action.index,i<2?0:undefined);
  assert.deepEqual(campaignHistory(result.game),campaignHistory(room().game));
 }
});
