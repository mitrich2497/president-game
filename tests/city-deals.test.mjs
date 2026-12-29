import test from 'node:test';
import assert from 'node:assert/strict';
import {
 bankPrice,canSettleSwan,canTradeCities,citySaleBlock,getVotes,incomingCityOffer,
 money,newGame,reduce,RuleViolation,voteTarget
} from '../web/engine.js';

function campaign(...personas){
 const s=newGame({players:personas.map(persona=>({persona,bot:false}))});
 s.regions={
  1:{owner:0,level:'regional_office',rentCollected:2000},
  5:{owner:0,level:'headquarters',rentCollected:251,rentPartial:true},
  19:{owner:0,level:'base',rentCollected:0},
  21:{owner:0,level:'regional_office'}
 };
 return s;
}
const bank=(s,position)=>reduce(s,{type:'CITY_BANK',position});
const offer=(s,position,buyer,price)=>reduce(s,{type:'CITY_OFFER',position,buyer,price});
const cancel=(s,id)=>reduce(s,{type:'CITY_CANCEL',id});
const reply=(s,id,accept)=>reduce(s,{type:'CITY_REPLY',id,accept});
const roll=(s,...dice)=>reduce(s,{type:'ROLL',dice});
const end=s=>reduce(s,{type:'END_TURN'});
const next=s=>end(roll(s,1,2));

test('Суммы рядом с порогом победы и половины миллиона отображаются без округления',()=>{
 assert.equal(money(14999),'14,999 млрд ₽');
 assert.equal(money(15000),'15 млрд ₽');
 assert.equal(money(1234),'1,234 млрд ₽');
 assert.equal(money(1250),'1,25 млрд ₽');
 assert.equal(money(2125.5),'2,1255 млрд ₽');
 assert.equal(money(-125.5),'-125,5 млн ₽');
});

test('Банк выплачивает ровно половину учтённых поступлений, все постройки исчезают',()=>{
 const s=campaign('nicholas','lenin');
 assert.equal(canTradeCities(s),true);
 assert.equal(bankPrice(s,5),125.5);
 assert.equal(bankPrice(s,1),1000);
 for(const pos of [19,21]){
  assert.equal(bankPrice(s,pos),0);
  assert.equal(citySaleBlock(s,pos),'');
  assert.throws(()=>bank(s,pos),RuleViolation);
  assert.ok(offer(s,pos,1,1).cityOffers);
 }
 const sold=bank(bank(s,1),5);
 assert.equal(sold.players[0].cash,3125.5);
 assert.equal(getVotes(sold,0),getVotes(s,0)-17);
 assert.equal(sold.phase,'ready');
 assert.equal(sold.regions[1],undefined);
 assert.equal(sold.regions[5],undefined);
 assert.throws(()=>bank(sold,5),RuleViolation);
 const again=reduce(roll(sold,2,3),{type:'BUY'});
 assert.deepEqual(again.regions[5],{owner:0,level:'base',rentCollected:0});
});

test('Продать можно только свой город до броска, без чужих объектов или другого предложения',()=>{
 const s=campaign('nicholas','stalin');
 s.regions[1].infrastructure={1:1};
 s.regions[3]={owner:1,level:'base',rentCollected:100};
 for(const pos of [1,3,7,6,0,-1,'5',[5],null,'toString']){
  assert.ok(citySaleBlock(s,pos));
  assert.throws(()=>bank(s,pos),RuleViolation);
  assert.throws(()=>offer(s,pos,1,50),RuleViolation);
 }
 const sent=offer(s,5,1,50);
 assert.ok(citySaleBlock(sent,5));
 assert.throws(()=>bank(sent,5),RuleViolation);
 assert.throws(()=>offer(sent,5,1,100),RuleViolation);
 for(const locked of [roll(sent,1,2),{...sent,airportDice:[2,3]},{...sent,cardChain:{}}]){
  assert.equal(canTradeCities(locked),false);
  assert.ok(citySaleBlock(locked,19));
  assert.throws(()=>offer(locked,19,1,50),RuleViolation);
  assert.throws(()=>cancel(locked,1),RuleViolation);
 }
});

test('Цена и адресат проверяются строго, отказ и отзыв не раскрывают условий и не переиспользуют номер',()=>{
 const s=campaign('nicholas','elizabeth','brezhnev');
 for(const price of [0,-5,1.5,NaN,Infinity,'5',15000,Number.MAX_SAFE_INTEGER+1,null,{},true]){
  assert.throws(()=>offer(s,1,1,price),RuleViolation);
 }
 for(const buyer of [0,-1,3,0.5,'1',null,[1],false])assert.throws(()=>offer(s,1,buyer,5),RuleViolation);
 const sent=offer(s,1,2,14999);
 assert.deepEqual(sent.cityOffers,[{id:1,seller:0,buyer:2,position:1,price:14999}]);
 assert.throws(()=>cancel(sent,'1'),RuleViolation);
 assert.throws(()=>cancel(next(sent),1),RuleViolation);
 assert.throws(()=>reply(sent,1,true),RuleViolation);
 const withdrawn=cancel(sent,1);
 assert.equal(withdrawn.cityOffers,undefined);
 assert.equal(withdrawn.serial,s.serial);
 assert.deepEqual(withdrawn.log,s.log);
 const again=next(offer(withdrawn,1,1,2001));
 assert.equal(incomingCityOffer(again).id,2);
 for(const bad of [1,'2',-1,3,undefined])assert.throws(()=>reply(again,bad,true),RuleViolation);
 for(const bad of [0,1,'true',null,undefined])assert.throws(()=>reply(again,2,bad),RuleViolation);
 assert.throws(()=>reply(again,2,true),/Не хватает/);
 const declined=reply(again,2,false);
 assert.equal(incomingCityOffer(declined),null);
 assert.equal(declined.serial,again.serial);
 assert.deepEqual(declined.log,again.log);
 assert.deepEqual(declined.players,again.players);
 assert.deepEqual(declined.regions,again.regions);
 assert.throws(()=>reply(declined,2,false),RuleViolation);
});

test('Письма открываются адресату по порядку, покупка сохраняет отделение и пересчитывает голоса',()=>{
 let s=campaign('nicholas','elizabeth','brezhnev');
 s.players[1].swanDebts=['blizzard'];
 s=offer(offer(offer(s,21,1,1234),19,2,25),5,1,766);
 assert.equal(incomingCityOffer(s),null);
 assert.equal(s.cityInbox,undefined);
 s=next(s);
 assert.deepEqual(s.cityInbox,[1,3]);
 assert.equal(canTradeCities(s),false);
 assert.equal(canSettleSwan(s,0),false);
 for(const a of [{type:'ROLL',dice:[2,3]},{type:'SWAN_SETTLE',index:0},{type:'CITY_CANCEL',id:1},{type:'END_TURN'},{type:'NEW_GAME'}]){
  assert.throws(()=>reduce(s,a),/ответьте/);
 }
 assert.throws(()=>reply(s,3,true),RuleViolation);
 const first=reply(s,1,true);
 assert.deepEqual(first.regions[21],{owner:1,level:'regional_office',rentCollected:0});
 assert.equal(getVotes(first,0),getVotes(s,0)-5);
 assert.equal(getVotes(first,1),8); // 5 × 2 за Сибирь, минус 2 за «Метель».
 assert.deepEqual(first.players.map(p=>p.cash),[3234,766,2000]);
 assert.equal(first.log[0].text,'Город Новосибирск сменил владельца.');
 assert.equal(incomingCityOffer(first).id,3);
 assert.throws(()=>roll(first,2,3),RuleViolation);
 const second=reply(first,3,true);
 assert.deepEqual(second.regions[5],{owner:1,level:'headquarters',rentCollected:0});
 assert.deepEqual(second.players.map(p=>p.cash),[4000,0,2000]);
 assert.equal(canTradeCities(second),true);
 assert.equal(bankPrice(second,5),0);
 assert.equal(incomingCityOffer(next(second)).id,2);
});

test('Настоящий ход после дубля и пропуска начинается с ответа, в том числе у бота',()=>{
 let s=newGame();
 s.regions[5]={owner:0,level:'base',rentCollected:0};
 s.players[1].skip=1;
 s=end(roll(offer(s,5,1,150),1,1));
 assert.equal(s.current,0);
 assert.equal(incomingCityOffer(s),null);
 s=next(s);
 assert.equal(s.current,0);
 assert.equal(incomingCityOffer(s),null);
 assert.equal(cancel(s,1).cityOffers,undefined);
 s=end(roll(s,1,3));
 assert.equal(s.players[s.current].bot,true);
 assert.equal(incomingCityOffer(s).id,1);
});

test('Командировка по переданной карте не считается началом хода покупателя',()=>{
 let s=campaign('milyukov','lenin');
 s.decks.swan=['relocation'];
 s.decks.travel=['flexibility'];
 s=roll(offer(s,1,1,200),1,3);
 s=reduce(s,{type:'SWAN_PASS',target:1});
 s=reduce(s,{type:'SWAN',accept:true});
 s=reduce(s,{type:'TRAVEL'});
 s=reduce(s,{type:'CARD_CHOICE',value:'1'});
 assert.equal(s.current,1);
 assert.equal(s.phase,'ready');
 assert.equal(incomingCityOffer(s),null);
 assert.equal(canTradeCities(s),false);
 assert.throws(()=>reply(s,1,true),RuleViolation);
 assert.equal(incomingCityOffer(next(s)).id,1);
});

test('Ответ обязателен до колеса аэропорта и выхода из-под следствия, фаза сохраняется',()=>{
 for(const airport of [true,false]){
  const s=campaign('nicholas','lenin');
  Object.assign(s.players[1],airport?{position:6,airportPending:true}:{position:12,jail:3});
  const turn=next(offer(s,1,1,500));
  const action=airport?{type:'AIRPORT',value:1,dice:[2,3]}:{type:'LENIN_CONTINUE'};
  assert.equal(turn.phase,airport?'airport':'jailed');
  assert.throws(()=>reduce(turn,action),/ответьте/);
  const answered=reply(turn,1,airport);
  assert.equal(answered.phase,turn.phase);
  const after=reduce(answered,action);
  assert.equal(canTradeCities(after),!airport);
 }
});

test('Появление инфраструктуры и перехват по карте отменяют только затронутое предложение',()=>{
 for(const card of [false,true]){
  let s=campaign('nicholas','trotsky','lenin');
  s.players[1].position=card?0:13;
  s.decks.swan=['development'];
  s=next(offer(offer(s,5,2,50),1,2,100));
  if(card){
   s=reduce(roll(s,1,3),{type:'SWAN',accept:true});
   s=reduce(s,{type:'CARD_CHOICE',value:'5'});
   assert.equal(s.regions[5].owner,1);
  }else{
   s=reduce(roll(s,1,2),{type:'INFRA_PLACE',position:5});
   assert.equal(s.regions[5].infrastructure[1],1);
  }
  assert.deepEqual(s.cityOffers.map(o=>o.id),[2]);
  assert.deepEqual(end(s).cityInbox,[2]);
 }
});

test('Победа закрывает все предложения. Одновременная победа решается в пользу продавца независимо от места',()=>{
 const s=campaign('nicholas','lenin');
 s.players[0].cash=14000;
 const won=bank(offer(s,19,1,5),1);
 assert.equal(won.phase,'finished');
 assert.equal(won.winner,0);
 assert.equal(won.cityOffers,undefined);
 for(const seller of [0,1])for(const cash of [14000,13999]){
  const match=campaign('nicholas','elizabeth'),buyer=1-seller;
  match.current=seller;
  for(const city of Object.values(match.regions))city.owner=seller;
  match.players[seller].cash=cash;
  match.players[buyer].bonusVotes=voteTarget(match)-1;
  const result=reply(next(offer(offer(match,1,buyer,1000),5,buyer,20)),1,true);
  assert.equal(result.phase,'finished');
  assert.equal(result.winner,cash===14000?seller:buyer);
  assert.equal(result.cityOffers,undefined);
  assert.equal(result.cityInbox,undefined);
  assert.equal(result.cityOfferSerial,undefined);
  assert.equal(result.regions[1].owner,buyer);
  assert.equal(result.players[seller].cash,cash+1000);
 }
});
