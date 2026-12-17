import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomCore} from '../multiplayer-core.mjs';
import {LAWYERS,newGame,reduce,actionPlayerId,canSwapAfterCourt} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
import {receivedLawyerCard} from '../web/deck-ui.js';
import {botTurnAction} from '../web/ability-actions.js';

const accuse=index=>({type:'COURT_RESPONSE',accept:true,index});
const pass={type:'COURT_RESPONSE',accept:false},end={type:'END_TURN'};
const swap=index=>({type:'LAW_SWAP',index});
const restore=s=>{const saved=parseCampaign(JSON.stringify(s));assert.ok(saved,'Сохранение должно открываться');return saved;};
function deal(s,cards){
 const ids=LAWYERS.filter(c=>!cards.includes(c.id)).map(c=>c.id);
 for(const p of s.players)p.hand=p.id===s.current?cards:ids.splice(0,2);
 s.decks.lawyer=ids;s.players[s.current].position=9;
}
function visit(cards=['clean','secret-pact'],others=['nicholas']){
 const s=newGame({players:['catherine',...others].map(persona=>({persona,bot:false}))});
 deal(s,cards);
 return reduce(s,{type:'ROLL',dice:[1,2]});
}

test('После победы ответчик может заменить любую одну свою карту или завершить ход без замены',()=>{
 const s=restore(reduce(visit(),accuse(0)));
 assert.equal(s.decision.kind,'end');
 assert.equal(canSwapAfterCourt(s),true);
 assert.equal(s.decision.courtWin,'clean');
 assert.equal(actionPlayerId(s),0);
 assert.notEqual(s.players[0].hand[0],'clean'); // Автоматическая сдача взамен вскрытой карты.
 assert.deepEqual(reduce(s,end).players[0].hand,s.players[0].hand);
 assert.throws(()=>reduce(s,swap(2)));
 assert.throws(()=>reduce(s,{type:'LAW_SUE',index:0,target:1}));
 for(const i of [0,1]){
  const t=restore(reduce(s,swap(i)));
  assert.equal(canSwapAfterCourt(t),false);
  assert.equal(t.players[0].hand[i],s.decks.lawyer.at(-1));
  assert.equal(t.players[0].hand[1-i],s.players[0].hand[1-i]);
  assert.deepEqual(t.players[1].hand,s.players[1].hand);
  assert.equal(t.decks.lawyer.length,s.decks.lawyer.length-1);
  assert.throws(()=>reduce(t,swap(1-i)));
  assert.equal(reduce(t,end).current,1);
 }
});

test('Обмен открывается только после всех ответов и не накапливается за несколько побед',()=>{
 for(const last of [pass,accuse(1)]){
  let s=restore(reduce(visit(['clean','empty-claims'],['nicholas','anna','witte']),accuse(0)));
  assert.equal(actionPlayerId(s),2);
  assert.equal(canSwapAfterCourt(s),false);
  assert.throws(()=>reduce(s,swap(0)));
  s=restore(reduce(s,pass));
  assert.equal(actionPlayerId(s),3);
  assert.equal(s.decision.courtWin,'clean');
  assert.throws(()=>reduce(s,swap(1)));
  s=restore(reduce(s,last));
  const t=restore(reduce(s,swap(1)));
  assert.throws(()=>reduce(t,swap(0)));
 }
});

test('Все десять карт победы дают обмен, в том числе при участии Керенского без нового иска',()=>{
 for(const card of LAWYERS.filter(c=>c.number>=11&&c.number<=20)){
  const won=restore(reduce(visit([card.id,'secret-pact'],['kerensky']),accuse(0)));
  assert.equal(won.decision.courtWin,card.id);
  assert.equal(canSwapAfterCourt(won),true);
  const after=restore(reduce(won,swap(1)));
  assert.equal(after.decision.kind,'end');
  assert.equal(actionPlayerId(after),0);
  assert.equal(canSwapAfterCourt(after),false);
 }
});

test('Отказ, проигрыш и общий вердикт не дают обмена. Следствие и перенос на старт отменяют прежнюю награду',()=>{
 for(const card of ['secret-pact','no-consequences','compromise','common-victory']){
  const s=restore(reduce(visit(['clean',card]),accuse(1)));
  assert.equal(s.players[0].jail,0);
  assert.throws(()=>reduce(s,swap(0)));
 }
 assert.throws(()=>reduce(restore(reduce(visit(),pass)),swap(1)));
 for(const card of ['false-votes','court-draw']){
  const s=restore(reduce(reduce(visit(['clean',card],['nicholas','anna']),accuse(0)),accuse(1)));
  assert.ok(s.players[0].jail||s.players[0].position===0);
  assert.throws(()=>reduce(s,swap(0)));
 }
 const stalin=restore(reduce(visit(['clean','secret-pact'],['stalin']),accuse(0)));
 assert.equal(stalin.players[0].jail,3);
 assert.throws(()=>reduce(stalin,swap(0)));
});

test('Право победителя сохраняется, пока участники решают вопрос о штабе по следующему делу',()=>{
 const s=visit(['clean','common-victory'],['nicholas','anna']);
 s.regions={1:{owner:0,level:'base'},3:{owner:2,level:'base'}};
 let t=reduce(reduce(s,accuse(0)),accuse(1));
 for(const actor of [2,0]){
  t=restore(t);
  assert.equal(t.decision.purpose,'legal-hq');
  assert.equal(actionPlayerId(t),actor);
  assert.throws(()=>reduce(t,swap(0)));
  t=reduce(t,{type:'CARD_CHOICE',value:'continue'});
 }
 const done=restore(t);
 assert.equal(done.decision.kind,'end');
 assert.doesNotThrow(()=>reduce(done,swap(0)));
});

test('Бот меняет одну рискованную карту после оправдания и завершает ход, а безопасную руку оставляет',()=>{
 for(const card of ['secret-pact','empty-claims']){
  const s=visit(['clean',card]);s.players[0].bot=true;s.mode='bot';
  let t=restore(reduce(s,accuse(0)));
  if(card==='secret-pact'){
   const action=botTurnAction(t);
   assert.deepEqual(action,swap(1));
   t=restore(reduce(t,action));
   assert.notEqual(t.players[0].hand[1],card);
  }
  assert.deepEqual(botTurnAction(t),end);
  assert.equal(reduce(t,end).current,1);
 }
});

test('В комнате обмен и его результат принадлежат только оправданному, в том числе после переподключения',()=>{
 const dice=[1,2],server=new RoomCore({die:()=>dice.shift()}),host=server.create('А'),{code}=host;
 const seats=[host,server.join(code,'Б'),server.join(code,'В')];
 const room=()=>server.get(code),poll=i=>server.poll(code,seats[i].token);
 let serial=0;
 const send=(i,kind,extra={})=>server.command(code,seats[i].token,{request:'court-bonus-'+ ++serial,revision:room().revision,kind,...extra});
 const act=(i,action)=>send(i,'action',{action});
 const reload=()=>server.save(JSON.parse(JSON.stringify(room())));
 seats.forEach((_,i)=>send(i,'ready',{ready:true}));send(0,'start');
 room().game.current=2;deal(room().game,['clean','secret-pact']);
 act(2,{type:'ROLL'});act(0,accuse(0));reload();
 assert.throws(()=>act(2,swap(1)),e=>e.status===403);
 act(1,pass);reload();
 const before=seats.map((_,i)=>poll(i).game);
 assert.throws(()=>act(1,swap(1)),e=>e.status===403);
 const saved=JSON.stringify(room());
 function exchange(index){
  server.save(JSON.parse(saved));
  const command={request:'court-bonus-swap-'+index,revision:room().revision,kind:'action',action:swap(index)};
  const owner=server.command(code,seats[2].token,command);
  assert.deepEqual(owner.event.action,swap(index));
  const card=receivedLawyerCard(before[2],owner.game,owner.event.action);
  assert.equal(card.id,owner.game.players[2].hand[index]);
  reload();
  assert.equal(server.command(code,seats[2].token,command).revision,owner.revision);
  assert.deepEqual(poll(2).game.players[2].hand,owner.game.players[2].hand);
  assert.throws(()=>act(2,swap(1-index)),e=>e.status===422);
  return [0,1].map(i=>{
   const snapshot=poll(i);
   assert.deepEqual(snapshot.game.players[2].hand,[null,null]);
   assert.deepEqual(snapshot.event.action,{type:'LAW_SWAP'});
   assert.ok(!JSON.stringify(snapshot).includes(card.name));
   assert.ok(!JSON.stringify(snapshot).includes(JSON.stringify(card.id)));
   assert.equal(receivedLawyerCard(before[i],snapshot.game,snapshot.event.action),null);
   return snapshot;
  });
 }
 assert.deepEqual(exchange(0),exchange(1));
});
