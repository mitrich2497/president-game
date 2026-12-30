import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,botInfrastructureAction,canPlaceInfrastructure} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
import {routeBudget} from '../web/city-budget.js';
import {rollForecast,forecastPanel} from '../web/tactics.js';
import {maneuverPanel} from '../web/maneuver.js';
import {officeAdvice} from '../web/office-advice.js';
import {infrastructurePanel} from '../web/infrastructure-ui.js';
import {arrivalHint,routeTickets} from '../web/route-tickets.js';
import {travelPreview} from '../web/deck-ui.js';
import {renderScreen} from '../web/view.js';

const game=(...people)=>newGame({players:people.map(persona=>({persona,bot:false}))});
const roll=(s,...dice)=>reduce(s,{type:'ROLL',dice});
const move=(s,double=false)=>reduce(s,{type:'KOLCHAK_MOVE',double});
const restore=s=>parseCampaign(JSON.stringify(s));
const route=(s,n)=>rollForecast(s).find(f=>f.sum===n);

test('Старт решает партию до оплаты и пересадки, в том числе при удвоении пути',()=>{
 const s=game('kolchak','lenin');
 Object.assign(s.players[0],{cash:14000,position:45});
 s.players[1].cash=14500;
 s.regions[1]={owner:1,level:'base'};
 for(const sum of [4,9]){
  assert.match(route(s,sum).detail,/Победа по бюджету/);
  assert.doesNotMatch(forecastPanel(s,sum),/Плата|Сопернику|Пересадка/);
  const end=sum===4?move(roll(s,1,3)):roll(s,4,5);
  assert.equal(end.winner,0);
  assert.equal(end.players[1].cash,14500);
  assert.ok(!end.players[0].airportPending);
 }
 assert.equal(route(s,2).compact,'Победа при ×2');
 assert.equal(move(roll(s,1,1),true).winner,0);
 s.players[0].cash-=0.5;
 assert.equal(route(s,2).compact,'Проигрыш при ×2');
 assert.ok(routeBudget(s,1,1000).rivalWins);
 const fork=restore(roll(s,1,1));
 assert.match(maneuverPanel(fork),/Победа соперника/);
 assert.equal(move(fork,true).winner,1);
 assert.equal(move(fork).winner,null);
});

test('Бесплатный визит не отдаёт победу сопернику, обычное следование за ним оплачивается',()=>{
 for(const id of ['audacity','diplomacy']){
  const s=game('lenin','kolchak');
  Object.assign(s.players[0],{position:43,cash:13999.5});
  Object.assign(s.players[1],{position:1,cash:14500});
  s.regions[1]={owner:1,level:'base'};
  s.decks.travel=[id];
  const choice=restore(reduce(roll(s,1,2),{type:'TRAVEL'})),free=id==='audacity';
  assert.equal(arrivalHint(choice,1,1000),free?'Остановка бесплатна':'Победа соперника');
  assert.match(routeTickets(choice,''),free?/Остановка бесплатна/:/Победа соперника/);
  assert.equal(reduce(choice,{type:'CARD_CHOICE',value:'1'}).winner,free?null:1);
 }
});

test('Старое сохранение • объекты в защищённом городе Кирова не вытесняют реальную угрозу',()=>{
 const s=game('kirov','lenin','trotsky');
 s.players[0].position=10;
 s.regions={15:{owner:0,level:'regional_office',infrastructure:{1:2}},3:{owner:0,level:'base',infrastructure:{2:1}}};
 const legacy=roll(s,2,2);
 legacy.decision.kind='hq';
 delete legacy.decks.edition;delete legacy.history;delete legacy.airportMode;
 const both=restore(legacy);
 assert.equal(both.decision.kind,'infrastructure');
 assert.equal(botInfrastructureAction(both).position,3);
 assert.equal(officeAdvice(both).target,3);
 delete legacy.regions[3];
 const single=restore(legacy);
 assert.equal(officeAdvice(single).short,'Защита Кирова');
 assert.equal(reduce(single,botInfrastructureAction(single)).regions[15].infrastructure[1],1);
});

test('Инфраструктура • полёт и бросок различают защиту, доступный впритык штаб и решающий перехват',()=>{
 for(const [city,region,expect] of [[15,{owner:1,level:'base'},/Киров/],[19,{owner:0,level:'base'},/штаб.*250 млн ₽/i],
  [19,{owner:1,level:'headquarters',infrastructure:{0:1}},/Перехват даст победу/]]){
  const s=game('trotsky','kirov');
  Object.assign(s.players[0],{position:10,cash:250,bonusVotes:region.infrastructure?48:0});
  s.regions[city]=region;
  assert.match(route(s,4).detail,expect);
  assert.match(arrivalHint({...s,decision:{actor:0}},14),expect);
  s.phase='airport';Object.assign(s.players[0],{position:6,airportPending:true});
  const choice=restore(reduce(s,{type:'AIRPORT',value:8}));
  const preview=renderScreen(choice,14,1,false).match(/class="destination-switch".*?class="turn-copy"><span>([^<]*)/s);
  assert.match(preview[1],expect);
  const at=reduce(choice,{type:'AIRPORT_CHOOSE',position:14});
  if(city===15){
   assert.ok(!canPlaceInfrastructure(at,15));
   assert.match(infrastructurePanel(at),/Киров защищает/);
  }else if(!region.owner){
   assert.equal(officeAdvice(at).target,19);
   assert.equal(reduce(at,{type:'HQ',position:19}).players[0].cash,0);
  }
  else assert.equal(reduce(at,{type:'INFRA_PLACE',position:19}).winner,0);
 }
});

test('Короткий прогноз на телефоне сохраняет предупреждение о пропуске и исключение Ленина',()=>{
 for(const hero of ['lenin','trotsky']){
  const s=game(hero,'kirov');
  s.players[0].position=19;
  const stop=roll(s,2,3);
  const label=stop.players[0].skip?'Пропуск хода':'Без пропуска хода';
  assert.ok(forecastPanel(s,5).includes('class="rp-compact">'+label));
 }
});

test('Способности на инфраструктуре требуют второго доступного города',()=>{
 for(const hero of ['stolypin','anna','witte'])for(const available of [false,true]){
  const s=game(hero,'kirov','trotsky'),place=hero==='stolypin';
  s.players[0].position=10;
  s.regions={15:{owner:1,level:'base'},3:{owner:0,level:'base',infrastructure:{1:1,2:1}}};
  if(place)s.regions[19]={owner:1,level:'base'};
  if(available)s.regions[1]=hero==='anna'?{owner:0,level:'base',infrastructure:{1:1}}:{owner:1,level:'base'};
  const at=roll(s,2,2);
  assert.equal(/двух разных|затем поставьте/.test(infrastructurePanel(at,place?'place':'remove')),available);
  const after=reduce(at,place?{type:'INFRA_PLACE',position:19}:{type:'INFRA_REMOVE',position:3,target:2});
  assert.equal(!!after.decision.followup,available);
 }
});

test('Екатерина II • на инфраструктуре следующая карта идёт раньше дубля или передачи хода',()=>{
 for(const dice of [[1,3],[2,2]]){
  const s=game('catherine','kolchak');
  s.decks.swan=['assignment'];s.decks.travel=['risk','industry'];
  const at=restore([{type:'ROLL',dice},{type:'SWAN'},{type:'TRAVEL'}].reduce(reduce,s));
  for(const html of [infrastructurePanel(at),renderScreen(at,14,1,false)])
   assert.match(html,/data-action="end"[^>]*><\w+>Следующая карта/);
  assert.equal(reduce(at,{type:'END_TURN'}).decision.card.id,'risk');
 }
});

test('Командировка • инфраструктура учитывает доступность действий после прохода старта',()=>{
 for(const [card,city,cash,note] of [['skepticism',null,0,/Нет доступных/],['industry',15,0,/Киров защищает/],
  ['practical',19,-750.5,/Не хватает/],['resolve',19,-750,/Можно построить/],['industry',15,14000,/принесёт победу/]]){
  const s=game('trotsky','kirov');
  Object.assign(s.players[0],{position:43,cash});
  s.decks.travel=[card];
  if(city)s.regions[city]={owner:city===15?1:0,level:'base'};
  const draw=restore(roll(s,1,2));
  assert.match(travelPreview(draw).note,note);
  const at=reduce(draw,{type:'TRAVEL'});
  if(cash===14000)assert.equal(at.winner,0);
  else if(cash===-750)assert.equal(reduce(at,{type:'HQ',position:19}).players[0].cash,0);
  else{
   const html=infrastructurePanel(at);
   assert.match(html,/Нет доступных действий/);
   if(city===19)assert.match(html,/не хватает 0,5 млн ₽/);
   assert.doesNotMatch(renderScreen(at,14,1,false),/>Выбрать действие</);
  }
 }
});
