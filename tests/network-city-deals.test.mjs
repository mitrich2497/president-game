import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {RoomService} from '../multiplayer.mjs';
import {createRoomClient} from '../web/multiplayer-client.js';
import {newGame,reduce,incomingCityOffer} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';

const offer=(position,buyer,price)=>({type:'CITY_OFFER',position,buyer,price});
const reply=(id,accept)=>({type:'CITY_REPLY',id,accept});
const cancel=id=>({type:'CITY_CANCEL',id});
const roll={type:'ROLL'},end={type:'END_TURN'};

// Play one full round. Seat 0 buys Yaroslavl, seat 1 buys Voronezh,
// seat 2 pays rent. Reopen the persisted room with the same seat tokens.
function room(t){
 const directory=mkdtempSync(join(tmpdir(),'president-city-'));
 t.after(()=>rmSync(directory,{recursive:true,force:true}));
 const dice=[2,3,1,2,1,2,1,3,1,3,1,3];
 const options={directory,now:()=>1000,die:()=>dice.shift()};
 let server=new RoomService(options),serial=0;
 const host=server.create('Первый'),{code}=host;
 const seats=[host,server.join(code,'Второй'),server.join(code,'Третий')];
 const poll=i=>server.poll(code,seats[i].token);
 const rejoin=i=>server.join(code,'Игрок',seats[i].token);
 const restart=()=>{server=new RoomService(options);};
 const command=(i,kind,fields)=>server.command(code,seats[i].token,{
  kind,request:'city-deal-'+(++serial),revision:server.get(code).revision,...fields
 });
 const act=(i,action,extra)=>command(i,'action',{action,...extra});
 seats.forEach((_,i)=>command(i,'ready',{ready:true}));
 command(0,'start');
 for(const i of [0,1,2]){
  act(i,roll);
  if(i<2)act(i,{type:'BUY'});
  act(i,end);
 }
 const observe=i=>{
  let changed;
  const saved=JSON.stringify({code,token:seats[i].token});
  const client=createRoomClient({
   storage:{getItem:k=>k==='president.room.v1'?saved:null,setItem(){}},
   fetcher:async()=>({ok:true,json:async()=>poll(i)}),
   onUpdate(data,flags){changed=flags.changed;data.game.network.revision=data.revision;}
  });
  t.after(()=>client.stop());
  return async()=>{
   changed=undefined;
   if(client.snapshot)await client.reconnect();else await client.resume();
   return changed;
  };
 };
 return {poll,rejoin,restart,act,dice,observe};
}

function hidden(snapshot){
 assert.equal(snapshot.event,null);
 assert.doesNotMatch(JSON.stringify(snapshot),/cityOffers?|cityInbox|replySeller|CITY_(OFFER|CANCEL|REPLY)|\b(977|439)\b/);
}

test('Отправка и отзыв скрыты от двух других мест даже при повторе запроса и переподключении',t=>{
 const {act,poll,restart,rejoin}=room(t);
 const baseline=[poll(0),poll(1),poll(2)];
 const action=offer(5,2,977),request={request:'lost-offer',revision:baseline[0].revision};
 const sent=act(0,{...action,id:92,seller:1},request);
 assert.deepEqual(sent.event.action,action);
 assert.deepEqual(sent.game.cityOffers,[{id:1,seller:0,position:5,buyer:2,price:977}]);
 assert.equal(sent.game.cityOfferSerial,undefined);
 assert.equal(sent.revision,request.revision+1);
 restart();
 assert.deepEqual(act(0,action,request),sent);
 assert.deepEqual(rejoin(0).game,sent.game);
 for(const i of [1,2]){
  hidden(poll(i));hidden(rejoin(i));
  assert.deepEqual(poll(i).game,baseline[i].game);
 }
 assert.throws(()=>act(1,cancel(1)),{status:403});
 assert.throws(()=>act(0,cancel(1),{revision:request.revision}),{status:409});
 assert.equal(act(0,cancel(1)).game.cityOffers,undefined);
 restart();
 for(const i of [1,2])hidden(rejoin(i));
 assert.equal(act(0,action).game.cityOffers[0].id,2);
 assert.throws(()=>act(0,cancel(1)),{status:422});
});

test('Несколько скрытых действий за один опрос не закрывают кабинет зрителя и не прячут состоявшуюся продажу',async t=>{
 const {act,poll,observe}=room(t),read=observe(1);
 await read();
 act(0,offer(5,2,500));act(0,cancel(1));
 assert.equal(await read(),false);
 act(0,offer(5,2,500));act(0,roll);act(0,end);act(1,roll);act(1,end);
 await read();
 act(2,reply(2,true));act(2,offer(5,0,600));
 hidden(poll(1));
 assert.equal(await read(),true);
 assert.equal(poll(1).game.regions[5].owner,2);
});
test('Два отказа за один опрос обновляют предложение первого продавца без раскрытия второго',async t=>{
 const {act,poll,observe}=room(t),seller=observe(0);
 act(0,offer(5,2,977));act(0,roll);act(0,end);
 act(1,offer(3,2,439));act(1,roll);act(1,end);
 await seller();
 const before=poll(0).game;
 act(2,reply(1,false));act(2,reply(2,false));
 const after=poll(0);
 hidden(after);
 assert.equal(after.game.serial,before.serial);
 assert.equal(await seller(),true);
});
test('Два продавца видят только свои сделки, а покупатель получает обе в начале хода и платит один раз',t=>{
 const {act,poll,restart,rejoin,dice}=room(t);
 const first=act(0,offer(5,2,977)).game.cityOffers[0];
 act(0,roll);act(0,end);
 for(const i of [1,2])assert.equal(poll(i).game.cityOffers,undefined);
 assert.throws(()=>act(1,cancel(first.id)),{status:422});
 const second=act(1,offer(3,2,439)).game.cityOffers[0];
 hidden(poll(2));
 act(1,roll);act(1,end);
 restart();
 for(const [i,own] of [first,second].entries()){
  const {game}=rejoin(i);
  assert.deepEqual(game.cityOffers,[own]);
  assert.equal(game.cityInbox,undefined);
 }
 const buyer=rejoin(2).game;
 assert.deepEqual(buyer.cityOffers,[first,second]);
 assert.deepEqual(buyer.cityInbox,[first.id,second.id]);
 const left=dice.length;
 assert.throws(()=>act(2,roll),{status:422});
 assert.equal(dice.length,left);
 assert.throws(()=>act(2,reply(second.id,true)),{status:422});
 assert.throws(()=>act(1,reply(first.id,true)),{status:403});
 const prior=poll(1).game;
 act(2,reply(first.id,false));
 restart();
 assert.deepEqual(poll(0).event.action,reply(first.id,false));
 assert.equal(rejoin(1).event,null);
 assert.deepEqual(poll(1).game,prior);
 assert.deepEqual(rejoin(2).game.cityInbox,[second.id]);
 const decision=reply(second.id,true),request={request:'lost-reply',revision:poll(2).revision};
 const paid=act(2,{...decision,price:1,seller:0},request);
 restart();
 assert.deepEqual(act(2,decision,request),paid);
 assert.throws(()=>act(2,decision),{status:422});
 assert.deepEqual(rejoin(1).event.action,decision);
 hidden(rejoin(0));
 for(const i of [0,1,2]){
  const {game}=poll(i);
  assert.equal(game.cityOffers,undefined);
  assert.equal(game.cityInbox,undefined);
  assert.deepEqual(game.news,buyer.news);
  assert.deepEqual(game.players.map(p=>p.cash),buyer.players.map((p,id)=>p.cash+[0,439,-439][id]));
  assert.deepEqual(game.regions[3],{owner:2,level:'base',rentCollected:0});
  assert.equal(game.regions[5].owner,0);
 }
});

test('Банк учитывает только полученную ренту и повторное подключение не удваивает выплату',t=>{
 const {act,poll,restart,rejoin}=room(t);
 assert.throws(()=>act(0,{type:'CITY_BANK',position:5}),{status:422});
 act(0,roll);act(0,end);
 const before=poll(1),action={type:'CITY_BANK',position:3};
 const request={request:'lost-bank',revision:before.revision};
 const sold=act(1,{...action,price:1000},request);
 restart();
 assert.deepEqual(act(1,action,request),sold);
 for(const i of [0,1,2]){
  const {game,event}=rejoin(i);
  assert.deepEqual(event.action,action);
  assert.equal(game.regions[3],undefined);
  assert.equal(game.players[1].cash,before.game.players[1].cash+before.game.regions[3].rentCollected/2);
 }
});

const restore=s=>parseCampaign(JSON.stringify(s));
const next=s=>reduce(reduce(s,{...roll,dice:[1,2]}),end);
function pending(){
 const s=newGame();
 s.regions[5]={owner:0,level:'headquarters',rentCollected:251};
 s.regions[15]={owner:0,level:'regional_office',rentCollected:400};
 return reduce(reduce(s,offer(5,1,977)),offer(15,1,439));
}

test('Загрузка сохраняет порядок ответов до обычного хода, аэропорта и выхода из-под следствия',()=>{
 for(const [phase,player] of [['ready',{}],['airport',{airportPending:true,position:6}],['jailed',{jail:3,position:12}]]){
  const waiting=restore(pending());
  Object.assign(waiting.players[1],player);
  const opened=restore(next(waiting));
  assert.equal(opened.phase,phase);
  assert.equal(incomingCityOffer(opened).id,1);
  const remaining=restore(reduce(opened,reply(1,false)));
  assert.equal(incomingCityOffer(remaining).id,2);
  const accepted=restore(reduce(remaining,reply(2,true)));
  assert.equal(accepted.phase,phase);
  assert.equal(accepted.cityInbox,undefined);
  assert.equal(accepted.cityOffers,undefined);
  assert.equal(accepted.cityOfferSerial,2);
  assert.deepEqual(accepted.regions[15],{owner:1,level:'regional_office',rentCollected:0});
  assert.throws(()=>reduce(accepted,reply(2,true)));
 }
});

test('Пропуск хода и переданная командировка не открывают письма при загрузке',()=>{
 const waiting=pending();
 waiting.players[1].skip=1;
 const skipped=restore(next(waiting));
 assert.equal(skipped.current,0);
 assert.equal(skipped.cityInbox,undefined);
 assert.deepEqual(restore(next(skipped)).cityInbox,[1,2]);

 let trip=newGame({players:[{persona:'milyukov',bot:false},{persona:'lenin',bot:true}]});
 trip.regions[5]={owner:0,level:'base'};
 trip.decks.swan=['relocation'];trip.decks.travel=['flexibility'];
 for(const action of [offer(5,1,14999),{...roll,dice:[1,3]},{type:'SWAN_PASS',target:1},
  {type:'SWAN',accept:true},{type:'TRAVEL'},{type:'CARD_CHOICE',value:'1'}]){
  trip=restore(reduce(trip,action));
  assert.equal(trip.cityInbox,undefined);
 }
 assert.equal(trip.current,1);
 assert.equal(trip.phase,'ready');
 assert.equal(restore({...trip,cityInbox:[1]}),null);
 assert.equal(incomingCityOffer(restore(next(trip))).price,14999);
});

test('Сохранение не позволяет подменить продавца, цену, город, номер или порядок предложений',()=>{
 const opened=next(pending());
 for(const change of [
  s=>delete s.cityOfferSerial,s=>s.cityOfferSerial=1,s=>s.cityOfferSerial='2',
  s=>s.cityOffers[0].seller=1,s=>s.cityOffers[0].buyer=2,s=>s.cityOffers[0].buyer=0,
  s=>s.cityOffers[0].id=0,s=>s.cityOffers[0].id=2,s=>s.cityOffers[1].position=5,
  s=>s.cityOffers[0].position='5',s=>s.regions[5].owner=1,s=>s.regions[5].infrastructure={1:1},
  s=>delete s.cityInbox,s=>s.cityInbox=[1],s=>s.cityInbox=[2,1],s=>s.cityInbox=[1,1],
  s=>s.extraRoll=true,s=>s.current=0,s=>s.cardChain={used:{swan:[],travel:[]},queue:[]},
  ...[0,-1,1.1,'1',15000].map(price=>s=>s.cityOffers[0].price=price)
 ]){
  const changed=structuredClone(opened);change(changed);
  assert.equal(restore(changed),null,String(change));
 }
 const extra=structuredClone(opened);extra.cityOffers[0].text='Подмена';
 assert.deepEqual(restore(extra).cityOffers,opened.cityOffers);
});

test('После последнего отзыва номер не повторяется, половина миллиона сохраняется в истории и на счёте',()=>{
 let s=restore(reduce(reduce(pending(),cancel(1)),cancel(2)));
 assert.equal(reduce(s,offer(15,1,1)).cityOffers[0].id,3);
 s=restore(reduce(s,{type:'CITY_BANK',position:5}));
 assert.equal(s.players[0].cash,2125.5);
 const later=restore(next(next(s)));
 assert.equal(later.history.at(-1)[3],2125.5);
 later.players[0].cash=2125.25;
 assert.equal(restore(later),null);
});
