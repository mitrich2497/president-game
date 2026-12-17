import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomCore} from '../multiplayer-core.mjs';
import {botTurnAction} from '../web/ability-actions.js';
import {CITY_BY_ID, TRAVEL, actionPlayerId, newGame, reduce} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
import {infrastructurePanel} from '../web/infrastructure-ui.js';

const travel={type:'TRAVEL'}, place={type:'INFRA_PLACE',position:5};
const choose=value=>({type:'CARD_CHOICE',value});
const remove=position=>({type:'INFRA_REMOVE',position,target:1});
const restore=s=>parseCampaign(JSON.stringify(s));

function setup(number,{from=22,persona='nicholas',bot=false}={}){
 const s=newGame({players:[{persona,bot},{persona:'lenin',bot:false}]});
 s.players[0].position=from-3;
 s.players[1].position=28;
 s.regions[5]={owner:1,level:'base'};
 s.decks.travel=[TRAVEL.find(c=>c.number===number).id];
 return s;
}
function takeTrip(s){
 const drawn=reduce(s,{type:'ROLL',dice:[1,2]});
 assert.equal(drawn.decision.kind,'travel');
 return reduce(drawn,s.players[0].bot?botTurnAction(drawn):travel);
}

test('№ 1, 6, 16 и № 4 без цели — игрок и бот сразу используют ближайшую инфраструктуру один раз',()=>{
 for(const [number,from,to] of [[1,22,28],[6,38,44],[16,46,14],[4,22,28]])for(const bot of [false,true]){
  const arrived=restore(takeTrip(setup(number,{from,bot})));
  assert.equal(arrived.players[0].position,to);
  assert.equal(arrived.decision.kind,'infrastructure','№ '+number);
  const done=reduce(arrived,bot?botTurnAction(arrived):place);
  assert.deepEqual(done.regions[5].infrastructure,{0:1});
  assert.equal(done.players[0].cash,from>to?3000:2000);
  assert.equal(done.decision.kind,'end');
  assert.throws(()=>reduce(done,place),/инфраструктуру/);
  if(bot)assert.equal(botTurnAction(done).type,'END_TURN');
 }
});

test('№ 11 и № 14 — после выбора маршрута можно сразу построить платный штаб',()=>{
 for(const [number,value,to] of [[11,'1',28],[14,'28:forward',28],[14,'20:backward',20]]){
  const s=setup(number);
  s.regions[1]={owner:0,level:'base'};
  const arrived=reduce(takeTrip(s),choose(value));
  assert.equal(arrived.players[0].position,to);
  assert.equal(arrived.decision.kind,'infrastructure');
  const done=reduce(arrived,{type:'HQ',position:1});
  assert.equal(done.players[0].cash,2000-CITY_BY_ID[1].headquarters_cost_million_rub);
  assert.equal(done.regions[1].level,'headquarters');
  assert.equal(done.decision.kind,'end');
 }
});

test('Окно сразу показывает доступное действие, а при пустом поле позволяет продолжить',()=>{
 for(const [city,mode] of [[{owner:0,level:'base'},'headquarters'],[{owner:0,level:'base',infrastructure:{1:1}},'remove'],[null,null]]){
  const s=setup(1);
  s.regions=city?{1:city}:{};
  const arrived=takeTrip(s);
  const html=infrastructurePanel(arrived);
  if(mode){
   assert.match(html,new RegExp('data-mode="'+mode+'"[^>]*aria-pressed="true"'));
   assert.match(html,/data-action="infraTarget"/);
   assert.doesNotMatch(html,/data-city-command="true"/);
  }else{
   assert.match(html,/data-action="end"/);
   assert.doesNotMatch(html,/data-action="infraTarget"/);
   assert.equal(reduce(arrived,{type:'END_TURN'}).current,1);
  }
 }
});

test('№ 4 с целью — обязательное снятие, затем только бонус Анны или Витте',()=>{
 for(const persona of ['nicholas','anna','witte'])for(const bot of [false,true]){
  const s=setup(4,{persona,bot});
  s.regions[1]={owner:0,level:'base',infrastructure:{1:2}};
  s.regions[3]={owner:0,level:'base',infrastructure:{1:1}};
  const arrived=restore(takeTrip(s));
  assert.equal(arrived.decision.kind,'cardChoice');
  assert.equal(arrived.decision.purpose,'remove');
  assert.throws(()=>reduce(arrived,place),/инфраструктуру/);
  assert.throws(()=>reduce(arrived,{type:'END_TURN'}),/Сначала выполните карту/);
  let done=restore(reduce(arrived,bot?botTurnAction(arrived):choose('1:1')));
  assert.equal(done.regions[1].infrastructure[1],1);
  assert.throws(()=>reduce(done,remove(1)),/убрать/);
  if(persona!=='nicholas'){
   const anna=persona==='anna';
   assert.deepEqual(done.decision.followup,{mode:anna?'remove':'place',used:1});
   assert.throws(()=>reduce(done,anna?place:remove(3)),/инфраструктуру|убрать/);
   done=reduce(done,bot?botTurnAction(done):anna?remove(3):place);
   assert.equal(done.regions[3].infrastructure?.[1],anna?undefined:1);
   assert.equal(done.regions[5].infrastructure?.[0],anna?undefined:1);
  }
  assert.equal(done.decision.kind,'end');
  assert.throws(()=>reduce(done,place),/инфраструктуру/);
 }
});

test('Комната — после возврата выбор остаётся за участником, карты закрыты, второй объект запрещён',()=>{
 const dice=[1,2],server=new RoomCore({die:()=>dice.shift()});
 const host=server.create('Первый'),{code}=host,guest=server.join(code,'Второй');
 server.get(code).game=setup(4);
 let id=0;
 const send=(seat,action)=>server.command(code,seat.token,{kind:'action',revision:server.get(code).revision,request:'trip-infra-'+(++id),action});
 send(host,{type:'ROLL'});
 send(host,travel);
 server.save(JSON.parse(JSON.stringify(server.get(code))));
 const back=server.join(code,'Первый',host.token),other=server.poll(code,guest.token);
 assert.equal(back.you,actionPlayerId(back.game));
 assert.equal(back.game.decision.kind,'infrastructure');
 for(const {game,you} of [back,other]){
  assert.equal(game.decks,undefined);
  assert.deepEqual(game.players[you].hand,server.get(code).game.players[you].hand);
  assert.deepEqual(game.players[1-you].hand,[null,null]);
 }
 assert.throws(()=>send(guest,place),{status:403});
 send(host,place);
 assert.throws(()=>send(host,place),{status:422});
 assert.deepEqual(server.poll(code,guest.token).game.regions[5].infrastructure,{0:1});
 assert.equal(send(host,{type:'END_TURN'}).game.current,guest.you);
});
