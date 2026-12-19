import test from 'node:test';
import assert from 'node:assert/strict';
import {EXITS,newGame,reduce,randomAirport,randomAirportAction,airportForTicket,cardChoice,actionPlayerId} from '../web/engine.js';
import {botTurnAction} from '../web/ability-actions.js';
import {parseCampaign} from '../web/storage.js';
import {RoomCore} from '../multiplayer-core.mjs';

const restore=s=>parseCampaign(JSON.stringify(s));
const end={type:'END_TURN'},roll={type:'ROLL',dice:[1,2]};
function atAirport(human='nicholas'){
 const s=newGame({human,mode:'manual'});
 s.phase='airport';s.players[0].airportPending=true;s.players[0].position=6;
 return s;
}
const move={type:'AIRPORT_MOVE'};
const spin=(value,human,dice=[1,2])=>reduce(atAirport(human),{type:'AIRPORT',value,...(value<=4?{dice}:{})});

test('Аэропорт — каждый из ста билетов даёт один и тот же сектор на сервере, у бота и у игрока',()=>{
 const chances=[20,20,20,20,8,4,4,4];
 assert.deepEqual(EXITS.map(e=>e.chance),chances);
 const tickets=chances.flatMap((chance,i)=>Array(chance).fill(i+1));
 assert.equal(tickets.length,100);
 const s=atAirport();s.players[0].bot=true;
 for(const [ticket,value] of tickets.entries()){
  const sample=(ticket+.5)/100,random=()=>sample;
  assert.equal(airportForTicket(ticket),value);
  assert.equal(randomAirport(random),value);
  for(const draw of [randomAirportAction,rng=>botTurnAction(s,rng)]){
   const samples=[sample,0,.999];
   const action=draw(()=>samples.shift());
   assert.deepEqual(action,{type:'AIRPORT',value,...(value<=4?{dice:[1,6]}:{})});
   assert.equal(samples.length,value<=4?0:2);
  }
 }
 for(const bad of [-1,100,1.5,NaN,'55'])assert.throws(()=>airportForTicket(bad),RangeError);
 for(const bad of [0,9,1.5,NaN,'6',undefined])assert.throws(()=>spin(bad),/Неверный сектор/);
});

test('Округ и кубики сохраняются вместе. Повторный бросок и повторное движение запрещены',()=>{
 for(const [i,position] of [6,18,30,42].entries()){
  const s=spin(i+1);
  assert.equal(s.players[0].position,position);
  assert.equal(s.lastRoll,null);
  assert.equal(s.extraRoll,false);
  assert.equal(s.transition,null);
  const reloaded=restore(s);
  assert.deepEqual(reloaded.airportDice,[1,2]);
  assert.deepEqual(reloaded.lastDice,[1,2]);
  assert.equal(reloaded.notice,s.notice);
  assert.throws(()=>reduce(reloaded,roll));
  assert.throws(()=>reduce(reloaded,{type:'AIRPORT',value:1,dice:[4,4]}));
  assert.throws(()=>reduce(reloaded,end));
  assert.deepEqual(botTurnAction(reloaded,()=>assert.fail('Повторный бросок')),move);
  const after=reduce(reloaded,{...move,dice:[6,6]});
  assert.deepEqual(after.lastRoll.dice,[1,2]);
  assert.equal(after.airportDice,undefined);
  assert.equal(after.players[0].position,position+3);
  assert.deepEqual(after.transition.path,[position+1,position+2,position+3]);
  assert.throws(()=>reduce(after,move));
 }
 assert.throws(()=>reduce(newGame(),move));
});

test('Нельзя сохранить некорректный результат или потерять кости между вращением и движением',()=>{
 for(const dice of [[],[1],[1,2,3],['1',2],[0,2],[4,7],[1.5,2],Array(2),null,undefined]){
  assert.throws(()=>reduce(atAirport(),{type:'AIRPORT',value:1,dice}),/кубики/);
  if(dice!==undefined)assert.equal(restore({...spin(1),airportDice:dice}),null);
 }
 for(const change of [{lastExit:{value:5}},{lastExit:{value:2}},{extraRoll:true},{lastDice:[2,1]},{phase:'decision'}]){
  assert.equal(restore({...spin(1),...change}),null);
 }
 for(const value of [5,6,7,8]){
  const s=reduce(atAirport(),{type:'AIRPORT',value,dice:[6,6]});
  assert.equal(s.airportDice,undefined);
  assert.equal(s.lastRoll,null);
  assert.equal(s.extraRoll,false);
  assert.throws(()=>reduce(s,move));
 }
});

test('Дубль, пересадка, проход Старта и манёвр Колчака работают с выпавшими на колесе костями',()=>{
 const pair=reduce(spin(1,'nicholas',[2,2]),move);
 assert.equal(pair.extraRoll,true);
 const again=reduce(pair,end);
 assert.equal(again.phase,'ready');
 assert.equal(again.current,0);
 assert.equal(again.airportDice,undefined);
 assert.throws(()=>reduce(again,move));
 assert.doesNotThrow(()=>reduce(again,roll));
 const transfer=reduce(spin(1,'nicholas',[6,6]),move);
 assert.equal(transfer.players[0].airportPending,true);
 assert.equal(transfer.extraRoll,false);
 const crossing=reduce(spin(4,'brezhnev',[3,4]),move);
 assert.equal(crossing.players[0].cash,3500);
 assert.equal(crossing.players[0].position,1);
 const choice=restore(reduce(spin(2,'kolchak',[2,3]),move));
 assert.equal(choice.decision.kind,'moveChoice');
 assert.equal(choice.decision.steps,5);
 for(const double of [false,true]){
  const after=reduce(choice,{type:'KOLCHAK_MOVE',double});
  assert.equal(after.players[0].position,double?28:23);
  assert.equal(after.lastRoll.steps,double?10:5);
 }
});

test('Старое сохранение с уже выбранным округом допускает обычный бросок и получает текущие веса',()=>{
 for(const [i,position] of [6,18,30,42].entries()){
  const s=spin(i+1);
  delete s.airportDice;
  s.lastExit={value:i+1}; // Legacy save without percentages.
  const reloaded=restore(s);
  assert.deepEqual(reloaded.lastExit,EXITS[i]);
  assert.equal(reloaded.phase,'ready');
  assert.equal(reloaded.players[0].airportPending,false);
  assert.equal(reloaded.players[0].position,position);
  assert.equal(reduce(reloaded,roll).players[0].position,position+3);
 }
});

test('Президент — пропуск одного собственного хода, у Ленина без пропуска',()=>{
 for(const hero of ['nicholas','lenin']){
  const s=restore(spin(5,hero));
  assert.equal(s.players[0].position,24);
  assert.equal(s.players[0].skip,hero==='lenin'?0:1);
  const next=reduce(reduce(reduce(s,end),roll),end);
  assert.equal(next.current,hero==='lenin'?0:1);
  assert.equal(next.players[0].skip,0);
 }
});

test('Только судебный сектор с задержанием отправляет под следствие. Обычный визит по кубикам по-прежнему даёт право на иск',()=>{
 for(const value of [6,7]){
  const s=restore(spin(value));
  assert.equal(s.lastExit.value,value);
  assert.equal(s.players[0].position,12);
  assert.equal(s.players[0].jail,value===6?3:0);
  assert.equal(s.players[0].skip,0);
  assert.equal(s.players[0].airportPending,false);
  assert.equal(s.decision.kind,'end');
  assert.equal(actionPlayerId(s),0);
  const next=reduce(reduce(reduce(s,end),roll),end);
  assert.equal(next.current,0);
  assert.equal(next.phase,value===6?'jailed':'ready');
  if(value===7)assert.equal(reduce(next,roll).players[0].position,15);
 }
 const ordinary=newGame();ordinary.players[0].position=9;
 assert.equal(reduce(ordinary,roll).decision.kind,'courtAccusation');
 const detained=restore(spin(6,'lenin'));
 assert.match(detained.decision.text,/бесплатно/);
 const next=reduce(reduce(reduce(detained,end),roll),end);
 const released=reduce(next,{type:'LENIN_CONTINUE'});
 assert.equal(released.players[0].cash,detained.players[0].cash);
 assert.equal(released.phase,'ready');
});

test('Командировка «Гибкость» предлагает ровно четыре округа и обходит колесо',()=>{
 const s=newGame();s.players[0].position=19;s.decks.travel=['flexibility'];
 const choices=restore(reduce(reduce(s,roll),{type:'TRAVEL'}));
 assert.deepEqual(cardChoice(choices).map(c=>c.value),['1','2','3','4']);
 for(const value of ['1','2','3','4']){
  const picked=reduce(choices,{type:'CARD_CHOICE',value});
  assert.equal(picked.phase,'ready');
  assert.equal(picked.players[0].position,EXITS[+value-1].position);
  assert.equal(picked.airportDice,undefined);
  assert.doesNotThrow(()=>reduce(restore(picked),roll));
 }
});

test('Сервер определяет маршрут один раз независимо от запроса клиента. Переподключение даёт обоим тот же исход',()=>{
 for(const [ticket,value] of [[19,1],[20,2],[40,3],[60,4],[80,5],[87,5],[88,6],[91,6],[92,7],[95,7],[96,8],[99,8]]){
  let draws=0,diceDraws=0;
  const service=new RoomCore({airportTicket:()=>{draws++;return ticket;},die:()=>++diceDraws});
  const a=service.create('А'),{code}=a,b=service.join(code,'Б');
  const room=()=>service.get(code);
  const cmd=(seat,kind)=>service.command(code,seat.token,{revision:room().revision,request:'airport-'+room().revision,kind,ready:true});
  cmd(a,'ready');cmd(b,'ready');cmd(a,'start');
  const game=room().game;game.phase='airport';game.players[0].airportPending=true;game.players[0].position=18;
  const request={kind:'action',request:'airport-repeat',revision:room().revision,action:{type:'AIRPORT',value:value===1?2:1,dice:[6,6]}};
  const first=service.command(code,a.token,request);
  assert.equal(service.command(code,a.token,request).revision,first.revision);
  assert.equal(draws,1);
  for(const seat of [a,b]){
   const {game:g,event}=service.poll(code,seat.token);
   assert.deepEqual(event.action,{type:'AIRPORT',value,...(value<=4?{dice:[1,2]}:{})});
   assert.deepEqual(g.airportDice,value<=4?[1,2]:undefined);
   assert.equal(g.lastExit.value,value);
   assert.equal(g.players[0].position,value===8?18:EXITS[value-1].position);
   if(value===8)assert.equal(g.decision.kind,'airportChoice');
   assert.equal(g.players[0].jail,value===6?3:0);
   assert.equal(g.players[0].skip,value===5?1:0);
  }
  if(value<=4){
   const confirm={kind:'action',request:'confirm-repeat',revision:room().revision,action:{type:value===4?'ROLL':'AIRPORT_MOVE',dice:[6,6]}};
   assert.throws(()=>service.command(code,b.token,confirm),/другой/);
   const result=service.command(code,a.token,confirm);
   assert.equal(service.command(code,a.token,confirm).revision,result.revision);
   for(const seat of [a,b]){
    const {game:g,event}=service.poll(code,seat.token);
    assert.deepEqual(event.action,move);
    assert.deepEqual(g.lastRoll.dice,[1,2]);
    assert.equal(g.players[0].position,EXITS[value-1].position+3);
   }
  }
  assert.equal(draws,1);
  assert.equal(diceDraws,value<=4?2:0);
 }
});

test('the board confirms the saved flight instead of offering a second dice roll',async()=>{
 const {flightPlan,renderScreen}=await import('../web/view.js');
 const {turnDice}=await import('../web/turn-flow.js');
 const s=restore(spin(2,'nicholas',[2,3]));
 const panel=renderScreen(s,18,1,false,null);
 assert.match(panel,/data-action="airportMove"/);
 assert.match(panel,/Пройти 5 шагов/);
 assert.match(panel,/Омск → Красноярск/);
 assert.doesNotMatch(panel,/data-action="(?:roll|forecast)"/);
 assert.equal(turnDice(move,reduce(s,move)),null);
 assert.equal(flightPlan(EXITS[0],[1,1],'nicholas').label,'Пройти 2 шага');
 assert.equal(flightPlan(EXITS[3],[2,2],'kolchak').label,'Выбрать манёвр');
 assert.equal(flightPlan(EXITS[1],[2,4],'kolchak').label,'Пройти 6 шагов');
});
