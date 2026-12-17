import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomCore} from '../multiplayer-core.mjs';
import {AIRPORTS, CITY_BY_ID, EXITS, TILE_BY_ID, actionPlayerId, canChooseAirportTile, canSwapAfterCourt, newGame, reduce} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
import {botTurnAction} from '../web/ability-actions.js';
import {ROOM_ACTIONS} from '../web/multiplayer-ui.js';

const spin={type:'AIRPORT',value:8}, end={type:'END_TURN'};
const flight=position=>({type:'AIRPORT_CHOOSE',position});
const restore=s=>parseCampaign(JSON.stringify(s));
function airport(persona='brezhnev',gate=42,bot=false){
 const s=newGame({players:[{persona,bot},{persona:'nicholas',bot:false}]});
 Object.assign(s.players[0],{position:gate,airportPending:true});
 s.phase='airport';
 return s;
}

test('Свободный выбор доступен только после сектора 8, его нельзя пропустить, повторить или выбрать сам аэропорт',()=>{
 for(const gate of AIRPORTS){
  const pending=restore(airport('brezhnev',gate));
  assert.throws(()=>reduce(pending,flight(1)));
  const s=restore(reduce(pending,spin));
  assert.equal(s.phase,'decision');
  assert.equal(s.decision.kind,'airportChoice');
  assert.equal(actionPlayerId(s),0);
  assert.equal(s.players[0].position,gate);
  assert.equal(s.players[0].airportPending,false);
  for(const a of [end,spin,{type:'ROLL',dice:[3,4]},{type:'BUY'},{type:'LAW_SWAP',index:0}]){
   assert.throws(()=>reduce(s,a));
  }
  for(const bad of [...AIRPORTS,-1,48,1.25,'0',null,NaN,{},[1],undefined]){
   assert.equal(canChooseAirportTile(s,bad),false);
   assert.throws(()=>reduce(s,flight(bad)));
  }
  const arrived=reduce(s,flight(0));
  assert.equal(arrived.players[0].cash,2000);
  assert.equal(canChooseAirportTile(arrived,1),false);
  assert.throws(()=>reduce(arrived,flight(1)));
  assert.equal(reduce(arrived,end).current,1);
 }
});

test('Все 44 клетки активируются сразу, без промежуточных остановок, оплаты за круг и дополнительного броска',()=>{
 const choice=reduce(airport(),spin);
 assert.equal(Object.keys(TILE_BY_ID).length,44);
 for(const {n,kind} of Object.values(TILE_BY_ID)){
  assert.ok(canChooseAirportTile(choice,n));
  const arrival=reduce(choice,flight(n));
  assert.deepEqual(arrival.transition.path,[n]);
  assert.equal(arrival.transition.startPasses,0);
  const s=restore(arrival);
  assert.equal(s.players[0].position,n);
  assert.equal(s.players[0].cash,2000);
  assert.equal(s.extraRoll,false);
  assert.equal(s.lastRoll,null);
  assert.equal(s.decision.kind,({start:'end',court:'courtAccusation',infra:'infrastructure'})[kind]||kind);
  assert.equal(s.players[0].skip,n===24?1:0);
  assert.equal(actionPlayerId(s),n===12?1:0);
  assert.throws(()=>reduce(s,{type:'ROLL',dice:[4,4]}));
 }
});

test('Города, способности и победа в суде действуют так же, как при обычной остановке',()=>{
 const s=reduce(airport('lenin'),spin);
 assert.equal(reduce(s,flight(24)).players[0].skip,0);
 s.regions[3]={owner:1,level:'headquarters'};
 s.regions[5]={owner:0,level:'base'};
 const payment=CITY_BY_ID[3].levels.headquarters.money_million_rub;
 assert.deepEqual(reduce(s,flight(3)).players.map(p=>p.cash),[2000-payment,2000+payment]);
 assert.equal(reduce(s,flight(5)).decision.kind,'owncity');
 assert.equal(reduce(reduce(s,flight(15)),{type:'BUY'}).regions[15].owner,0);
 s.players[0].hand[0]='clean';
 const court=reduce(s,flight(12));
 assert.equal(court.players[0].jail,0);
 const win=restore(reduce(court,{type:'COURT_RESPONSE',accept:true,index:0}));
 assert.equal(canSwapAfterCourt(win),true);
 assert.equal(canSwapAfterCourt(reduce(win,{type:'LAW_SWAP',index:1})),false);
});

test('Прямой перелёт и перелёт через командировку позволяют Столыпину разместить два объекта',()=>{
 const s=reduce(airport('stolypin'),spin);
 s.regions={3:{owner:1,level:'base'},5:{owner:1,level:'base'}};
 s.decks.travel=['industry'];
 for(const arrival of [reduce(s,flight(28)),reduce(reduce(s,flight(22)),{type:'TRAVEL'})]){
  assert.equal(arrival.players[0].position,28);
  const first=restore(reduce(arrival,{type:'INFRA_PLACE',position:3}));
  const second=reduce(first,{type:'INFRA_PLACE',position:5});
  for(const n of [3,5])assert.equal(second.regions[n].infrastructure[0],1);
  assert.equal(reduce(second,end).current,1);
 }
});

test('Восстановление обычной остановки из старой версии и только корректного ожидания нового перелёта',()=>{
 const old=reduce(airport(),{type:'AIRPORT',value:7});
 old.lastExit={...old.lastExit,chance:5};
 const resumed=restore(old);
 assert.deepEqual(resumed.lastExit,EXITS[6]);
 assert.equal(resumed.decision.kind,'end');
 assert.equal(resumed.players[0].jail,0);
 const s=reduce(airport(),spin);
 const altered={...s,decision:{...s.decision,title:'Испорчено'}};
 assert.deepEqual(restore(altered).decision,s.decision);
 for(const change of [state=>state.players[0].position=15,state=>state.players[0].airportPending=true,
  state=>state.lastExit.value=7,state=>state.extraRoll=true,state=>state.decision.actor=1,state=>state.decision.recipient=1]){
  const copy=structuredClone(s);change(copy);
  assert.equal(restore(copy),null);
 }
});

test('Бот выбирает доступный город или использует бесплатную инфраструктуру, если денег нет',()=>{
 for(const cash of [2000,0]){
  const s=airport('elizabeth',6,true);s.players[0].cash=cash;s.regions[3]={owner:1,level:'base'};
  const choice=restore(reduce(s,botTurnAction(s,()=>.99)));
  const action=botTurnAction(choice);
  assert.equal(action.type,'AIRPORT_CHOOSE');
  const arrived=reduce(choice,action);
  const move=botTurnAction(arrived);
  assert.equal(move.type,cash?'BUY':'INFRA_PLACE');
  const done=reduce(arrived,move);
  assert.equal(reduce(done,botTurnAction(done)).current,1);
 }
});

test('В комнате выбирает только активный игрок. Повтор запроса и возврат обоих участников сохраняют один перелёт',()=>{
 assert.ok(ROOM_ACTIONS.has('airportChoose'));
 let draws=0;
 const service=new RoomCore({airportTicket:()=>{draws++;return 99;},die:()=>assert.fail('Кубик не нужен')});
 const a=service.create('А'),{code}=a,b=service.join(code,'Б');
 const room=()=>service.get(code);
 const command=(seat,kind,action)=>service.command(code,seat.token,{revision:room().revision,request:'flight-'+room().revision,kind,ready:true,action});
 command(a,'ready');command(b,'ready');command(a,'start');
 const game=room().game;game.phase='airport';game.players[0].airportPending=true;game.players[0].position=18;
 command(a,'action',{type:'AIRPORT',value:1,position:24});
 for(const seat of [a,b])assert.equal(service.poll(code,seat.token).game.decision.kind,'airportChoice');
 assert.throws(()=>command(b,'action',flight(12)),{status:403});
 for(const bad of [flight(6),flight('1'),flight(48),end,spin])assert.throws(()=>command(a,'action',bad),{status:422});
 const request={kind:'action',request:'flight-repeat',revision:room().revision,action:{...flight(12),actor:1,dice:[6,6]}};
 const first=service.command(code,a.token,request);
 assert.equal(service.command(code,a.token,request).revision,first.revision);
 for(const seat of [a,b]){
  const {event,game:g}=service.join(code,seat.name,seat.token);
  assert.deepEqual(event.action,flight(12));
  assert.equal(g.players[0].position,12);
  assert.equal(g.decision.kind,'courtAccusation');
  assert.equal(actionPlayerId(g),1);
  assert.deepEqual(g.players[seat===a?1:0].hand,[null,null]);
 }
 command(b,'action',{type:'COURT_RESPONSE',accept:false});
 assert.throws(()=>command(a,'action',flight(1)),{status:422});
 assert.equal(draws,1);
});
