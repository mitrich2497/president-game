import test from 'node:test';
import assert from 'node:assert/strict';
import {EXITS,newGame,reduce,randomAirport,airportForTicket,cardChoice,actionPlayerId} from '../web/engine.js';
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
const spin=(value,human)=>reduce(atAirport(human),{type:'AIRPORT',value});

test('Аэропорт — каждый из ста билетов даёт один и тот же сектор на сервере, у бота и у игрока',()=>{
 const chances=[20,20,20,20,8,4,4,4];
 assert.deepEqual(EXITS.map(e=>e.chance),chances);
 const tickets=chances.flatMap((chance,i)=>Array(chance).fill(i+1));
 assert.equal(tickets.length,100);
 const s=atAirport();s.players[0].bot=true;
 for(const [ticket,value] of tickets.entries()){
  const random=()=>(ticket+.5)/100;
  assert.equal(airportForTicket(ticket),value);
  assert.equal(randomAirport(random),value);
  assert.deepEqual(botTurnAction(s,random),{type:'AIRPORT',value});
 }
 for(const bad of [-1,100,1.5,NaN,'55'])assert.throws(()=>airportForTicket(bad),RangeError);
 for(const bad of [0,9,1.5,NaN,'6',undefined])assert.throws(()=>spin(bad),/Неверный сектор/);
});

test('У каждого округа свой выход и обычный бросок в этом же ходу. Старые сохранения получают текущие веса',()=>{
 for(const [i,position] of [6,18,30,42].entries()){
  const s=spin(i+1);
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
 }
});

test('Сервер определяет маршрут один раз независимо от запроса клиента. Переподключение даёт обоим тот же исход',()=>{
 for(const [ticket,value] of [[19,1],[20,2],[40,3],[60,4],[80,5],[87,5],[88,6],[91,6],[92,7],[95,7],[96,8],[99,8]]){
  let draws=0;
  const service=new RoomCore({airportTicket:()=>{draws++;return ticket;},die:()=>assert.fail('Кубик не нужен')});
  const a=service.create('А'),{code}=a,b=service.join(code,'Б');
  const room=()=>service.get(code);
  const cmd=(seat,kind)=>service.command(code,seat.token,{revision:room().revision,request:'airport-'+room().revision,kind,ready:true});
  cmd(a,'ready');cmd(b,'ready');cmd(a,'start');
  const game=room().game;game.phase='airport';game.players[0].airportPending=true;game.players[0].position=18;
  const request={kind:'action',request:'airport-repeat',revision:room().revision,action:{type:'AIRPORT',value:value===1?2:1}};
  const first=service.command(code,a.token,request);
  assert.equal(service.command(code,a.token,request).revision,first.revision);
  assert.equal(draws,1);
  for(const seat of [a,b]){
   const {game:g,event}=service.poll(code,seat.token);
   assert.deepEqual(event.action,{type:'AIRPORT',value});
   assert.equal(g.lastExit.value,value);
   assert.equal(g.players[0].position,value===8?18:EXITS[value-1].position);
   if(value===8)assert.equal(g.decision.kind,'airportChoice');
   assert.equal(g.players[0].jail,value===6?3:0);
   assert.equal(g.players[0].skip,value===5?1:0);
  }
 }
});
