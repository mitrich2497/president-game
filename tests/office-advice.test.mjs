import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_BY_ID, newGame, scenario, reduce, getVotes, money, voteTarget} from '../web/engine.js';
import {officeAdvice, officePurchaseVotes} from '../web/office-advice.js';

function game(...people){
 return newGame({players:people.map(persona=>({persona,bot:false}))});
}
function fork(cash,bonusVotes=46){
 const s=game('kolchak','nicholas');
 Object.assign(s.players[0],{cash,position:45,bonusVotes});
 return reduce(s,{type:'ROLL',dice:[1,1]});
}
const move=(s,double)=>reduce(s,{type:'KOLCHAK_MOVE',double});

test('Кабинет • в начале кампании город доступен при указанной сумме кубиков',()=>{
 const s=newGame();
 const tip=officeAdvice(s);
 assert.equal(tip.action,'map');
 const n=Number(tip.rows[0][0].split(' ').at(-1));
 const arrival=reduce(s,{type:'ROLL',dice:[1,n-1]});
 assert.equal(arrival.players[0].position,tip.target);
 const after=reduce(arrival,{type:'BUY'});
 assert.equal(tip.rows[0][1],'0% → '+getVotes(after,0)+'%');
 assert.equal(tip.rows[1][1],money(s.players[0].cash-after.players[0].cash));
});

test('Кабинет • в Омске прогнозирует реальную поддержку и стоимость штаба',()=>{
 const s=game('kolchak','nicholas');
 s.round=3;
 Object.assign(s.players[0],{position:13,cash:1500});
 s.regions[19]={owner:0,level:'base'};
 const arrived=reduce(s,{type:'ROLL',dice:[2,4]});
 const note=officeAdvice(arrived);
 assert.deepEqual(note,{title:'Штаб в Омске',rows:[['Поддержка города','1% → 3%'],['Стоимость','250 млн ₽']],
  action:'city',actionLabel:'Открыть Омск',target:19,short:'Штаб в Омске',late:false});
 assert.deepEqual(officeAdvice(s),note);
 const built=reduce(arrived,{type:'HQ',position:19});
 assert.equal(getVotes(built,0),3);
 assert.equal(built.players[0].cash,1250);
 arrived.players[0].cash=150;
 assert.deepEqual(officeAdvice(arrived).rows[1],['Не хватает','100 млн ₽']);
 arrived.regions[19].infrastructure={1:1};
 assert.doesNotMatch(JSON.stringify(officeAdvice(arrived)),/Штаб|Не хватает/);
});

test('Кабинет • манёвр из Казани сохраняет бросок и учитывает доход на старте',()=>{
 const s=fork(2000),snapshot=structuredClone(s);
 assert.deepEqual(officeAdvice(s),{title:'Победа в Москве',rows:[['При покупке','46% → 51%'],['Останется','1 млрд ₽']],
  action:'back',actionLabel:'Сравнить маршруты',target:1,short:'Покупка Москвы даст победу',late:true});
 assert.deepEqual(s,snapshot);
 for(const [double,to] of [[false,47],[true,1]]){
  const next=reduce(move(s,double),{type:'BUY'});
  assert.equal(officePurchaseVotes(s,to),getVotes(next,0));
  assert.equal(next.players[0].cash,double?1000:1100);
  assert.equal(next.winner,double?0:null);
 }
 // Either route now wins, so keep the extra 100 million.
 assert.equal(officeAdvice(fork(2000,49)).target,47);
 assert.equal(officeAdvice(fork(950)).target,47);
 assert.equal(officeAdvice(fork(1000)).rows[1][1],money(0));
 const factory=fork(800);factory.players[0].retainedSwan={factory:1};
 assert.equal(officeAdvice(factory).target,1);
 const rich=fork(14000);
 assert.equal(officeAdvice(rich).short,'Победа по бюджету');
 assert.equal(move(rich,true).winner,0);
 const fee=fork(50);fee.regions[47]={owner:1,level:'headquarters'};
 assert.deepEqual(officeAdvice(fee).rows[1],['Долг после визита',money(-move(fee,false).players[0].cash)]);
});

test('Кабинет • после штрафа прогноз всех 24 городов учитывает порог нуля и личные способности',()=>{
 for(const hero of ['elizabeth','nicholas']){
  const s=game(hero,'catherine','kolchak');
  s.players[0].swanDebts=['blizzard'];
  for(const city of Object.values(CITY_BY_ID)){
   const pos=city.position;
   s.players[0].position=pos;
   s.phase='decision';s.decision={kind:'city',position:pos};
   const after=reduce(s,{type:'BUY'});
   assert.equal(officePurchaseVotes(s,pos),getVotes(after,0));
   assert.equal(officeAdvice(s).rows[0][1],'0% → '+getVotes(after,0)+'%');
  }
 }
 const n=game('nicholas','kolchak');
 Object.assign(n.players[0],{position:1});n.regions[1]={owner:0,level:'base'};
 n.phase='decision';n.decision={kind:'owncity',position:1};
 assert.equal(officeAdvice(n).title,'Отделение в Москве');
 assert.equal(officeAdvice(n).rows[0][1],'5% → '+getVotes(reduce(n,{type:'OFFICE',position:1}),0)+'%');
});

test('Кабинет • перехват, защита и прямой перелёт без бонуса за старт',()=>{
 assert.equal(officeAdvice(scenario('trotsky')).rows[0][1],'1 из 2');
 assert.equal(officeAdvice(scenario('anna')).target,3);
 const airport=scenario('airport');airport.players[0].cash=1000;
 const choice=reduce(airport,{type:'AIRPORT',value:8});
 const tip=officeAdvice(choice);
 assert.notEqual(tip.target,1);
 const purchased=reduce(reduce(choice,{type:'AIRPORT_CHOOSE',position:tip.target}),{type:'BUY'});
 assert.equal(tip.rows[1][1],money(purchased.players[0].cash));
});

test('Кабинет • участник комнаты видит свою цель, карты и случайность не используются',t=>{
 const s=fork(2000),choosing=officeAdvice(s);
 const many=game('kolchak','nicholas','elizabeth','kirov','lenin');
 t.mock.method(Math,'random',()=>assert.fail('Advice sampled the next roll'));
 for(const player of s.players)Object.defineProperty(player,'hand',{get(){assert.fail('Private hand read')}});
 Object.defineProperty(s,'decks',{get(){assert.fail('Future card read')}});
 assert.deepEqual(officeAdvice(s),choosing);
 s.network={viewer:1,connected:true};
 assert.equal(officeAdvice(s,0).rows[0][1],voteTarget(s)+'%');
 assert.equal(officeAdvice(s).target,null);
 assert.equal(officeAdvice(many,2).rows[0][1],'31%');
});

test('Кабинет • у Колчака выделяет проигрышную плату, даже если первая остановка безопасна',()=>{
 const s=game('kolchak','nicholas','lenin');
 s.players[0].position=35;
 s.regions={37:{owner:1,level:'base'},39:{owner:2,level:'base'}};
 s.players[2].cash=14750;
 const fork=reduce(s,{type:'ROLL',dice:[1,1]});
 assert.equal(move(fork,false).winner,null);
 assert.equal(move(fork,true).winner,2);
 assert.equal(officeAdvice(fork).target,39);
 assert.equal(officeAdvice(fork).rows[1][1],money(move(fork,true).players[2].cash));
 fork.players[1].cash=14800;
 assert.match(officeAdvice(fork).short,/Оба хода/);
 fork.players[2].cash-=.5;
 assert.equal(officeAdvice(fork).target,37);
});

test('Кабинет • перехват через инфраструктуру даёт победу при манёвре и прямом перелёте',()=>{
 for(const air of [true,false]){
  const s=game(air?'trotsky':'kolchak','nicholas');
  Object.assign(s.players[0],{cash:air?0:2000,bonusVotes:48,position:air?6:10,airportPending:air});
  if(air)s.phase='airport';
  s.regions[45]={owner:1,level:'base',infrastructure:{0:air?1:2}};
  const fork=reduce(s,air?{type:'AIRPORT',value:8}:{type:'ROLL',dice:[1,2]});
  const tip=officeAdvice(fork);
  assert.equal(tip.target,45);
  assert.match(tip.title,/Инфраструктура/);
  const stop=air?reduce(fork,{type:'AIRPORT_CHOOSE',position:14}):move(fork,true);
  assert.ok(tip.title.endsWith(String(stop.players[0].position)));
  assert.equal(officeAdvice(stop).target,tip.target);
  const win=reduce(stop,{type:'INFRA_PLACE',position:tip.target});
  assert.equal(win.winner,0);
  assert.equal(tip.rows[1][1],'48% → '+getVotes(win,0)+'%');
  delete fork.regions[45].infrastructure;
  assert.notEqual(officeAdvice(fork).target,45);
 }
});

test('Кабинет • перед выигрышным проходом старта не предлагает тратить деньги после дубля',()=>{
 const s=game('brezhnev','kolchak');
 Object.assign(s.players[0],{cash:13500,position:45});
 const city=reduce(s,{type:'ROLL',dice:[1,1]}),again=reduce(city,{type:'END_TURN'});
 for(const state of [city,again])assert.equal(officeAdvice(state).short,'Победа по бюджету');
 assert.equal(reduce(again,{type:'ROLL',dice:[1,1]}).winner,0);
 s.players[0].cash-=.5;
 s.players[0].bonusVotes=46;
 assert.equal(officeAdvice(s).target,1);
 const moscow=reduce(s,{type:'ROLL',dice:[1,3]});
 assert.equal(reduce(moscow,{type:'BUY'}).winner,0);
});

test('Кабинет • победа после оплаты долга доступна только при достаточном бюджете',()=>{
 const s=game('nicholas','lenin');
 Object.assign(s.players[0],{cash:1000,bonusVotes:51,swanDebts:['blizzard']});
 const paid=reduce(s,{type:'SWAN_SETTLE',index:0});
 assert.equal(paid.winner,0);
 assert.deepEqual(officeAdvice(s).rows,[['«Мои карты»','Метель'],['Оплатить 1 млрд ₽','49% → 51%']]);
 s.players[0].swanDebts=['leak','gossip'];
 const settle={type:'SWAN_SETTLE',index:0};
 assert.equal(reduce(reduce(s,settle),settle).winner,0);
 assert.deepEqual(officeAdvice(s).rows,[['«Мои карты»','Все штрафы'],['Оплатить 1 млрд ₽','49% → 51%']]);
 s.players[0].cash-=.5;
 assert.doesNotMatch(JSON.stringify(officeAdvice(s)),/Все штрафы/);
});

test('Кабинет • выкуп после дубля не открывает сделку раньше времени',()=>{
 const s=game('lenin','kolchak');
 Object.assign(s.players[0],{cash:14500,position:1});
 s.regions[19]={owner:0,level:'base',rentCollected:1000};
 const city=reduce(s,{type:'ROLL',dice:[1,1]}),tip=officeAdvice(city);
 assert.equal(tip.target,19);
 assert.equal(tip.action,'back');
 const next=reduce(city,{type:'END_TURN'});
 assert.equal(officeAdvice(next).action,'deals');
 assert.equal(reduce(next,{type:'CITY_BANK',position:19}).winner,0);
 const spent=reduce(reduce(city,{type:'BUY'}),{type:'END_TURN'});
 assert.notEqual(officeAdvice(spent).action,'deals');
});

test('Кабинет • два победных штаба сравниваются по цене до броска и при размещении',()=>{
 const s=game('lenin','kolchak');
 Object.assign(s.players[0],{position:10,bonusVotes:43});
 s.regions={1:{owner:0,level:'base'},19:{owner:0,level:'base'}};
 const infra=reduce(s,{type:'ROLL',dice:[2,2]});
 for(const position of [1,19])assert.equal(reduce(infra,{type:'HQ',position}).winner,0);
 for(const stage of [s,infra]){
  assert.equal(officeAdvice(stage).target,19);
  assert.deepEqual(officeAdvice(stage).rows,[['Победа','49% → 51%'],['Стоимость','250 млн ₽']]);
 }
});

test('Кабинет • Николай II может выиграть дешевле. Проверка нехватки не читает руку и колоды',()=>{
 const s=game('nicholas','lenin');
 Object.assign(s.players[0],{position:46,bonusVotes:41});
 s.regions[1]={owner:0,level:'base'};
 const city=reduce(s,{type:'ROLL',dice:[1,2]});
 for(const type of ['HQ','OFFICE'])assert.equal(reduce(city,{type,position:1}).winner,0);
 assert.equal(officeAdvice(city).title,'Штаб в Москве');
 city.players[0].bonusVotes=40;
 assert.equal(officeAdvice(city).title,'Отделение в Москве');
 city.players[0].cash=1200;
 city.regions[1].level='headquarters';
 Object.defineProperty(city.players[0],'hand',{get(){assert.fail('Private hand read')}});
 Object.defineProperty(city,'decks',{get(){assert.fail('Future card read')}});
 assert.deepEqual(officeAdvice(city).rows[1],['Не хватает','800 млн ₽']);
});
