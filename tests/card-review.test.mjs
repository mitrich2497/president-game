import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomCore} from '../multiplayer-core.mjs';
import {newGame,reduce,TRAVEL} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
import {reviewButton,reviewCards,reviewPage} from '../web/card-review.js';
import {infrastructurePanel} from '../web/infrastructure-ui.js';
import {deckEventContent} from '../web/deck-ui.js';
import {cityDetails,renderScreen} from '../web/view.js';
import {turnMast,updateTurnMast} from '../web/turn-roster.js';

function setup(travel,persona='nicholas'){
 const game=newGame({players:[persona,'lenin'].map(persona=>({persona,bot:false}))});
 game.players[0].position=19;
 game.players[1].position=28;
 game.regions[5]={owner:1,level:'base'};
 game.decks.travel=travel;
 return game;
}
const draw=game=>reduce(game,{type:'ROLL',dice:[1,2]});
const trip=game=>reduce(game,{type:'TRAVEL'});
const choose=(game,value)=>reduce(game,{type:'CARD_CHOICE',value});
const restore=game=>parseCampaign(JSON.stringify(game));
const ids=game=>reviewCards(game).map(x=>x.card.id);
const read=game=>reviewPage(game,reviewCards(game),ids(game).length-1);

test('Окно города сохраняет исходную карту после перехода, размещения объекта и смены уровня',()=>{
 const direct=choose(trip(draw(setup(['freedom']))),'3:forward');
 const placed=reduce(trip(draw(setup(['industry']))),{type:'INFRA_PLACE',position:5});
 for(const [game,position,title] of [[direct,3,'Свобода'],[placed,5,'Трудолюбие']]){
  const s=restore(game),before=structuredClone(s);
  for(const previewLevel of ['base','headquarters']){
   const html=cityDetails(s,position,{previewLevel});
   assert.equal(html.match(/data-action="reviewCard"/g)?.length,1);
   assert.ok(html.includes('Перечитать карту «'+title+'»'));
  }
  assert.doesNotMatch(cityDetails(s,position,{atlas:true}),/reviewCard/);
  assert.doesNotMatch(cityDetails({...s,phase:'finished'},position),/reviewCard/);
  assert.deepEqual(s,before);
 }
});

test('Повторная отрисовка не заменяет кнопку перечитывания между нажатием и отпусканием',()=>{
 const game=trip(draw(setup(['industry']))),visuals={icon:()=>''};
 const initial=turnMast(game,{},visuals);
 const writes=[];
 const link={dataset:{cardKey:initial.match(/data-card-key="([^"]+)"/)?.[1]},set innerHTML(html){writes.push(html);}};
 const nodes={
  '.mast-review':link,'.round b':{},'.scene-actor':{},
  '.mast-cards':{querySelector:()=>({}),setAttribute(){}},'.mast-sound':{getAttribute:()=>'true'}
 };
 const update=s=>updateTurnMast({querySelector:k=>nodes[k]},s,{},visuals);
 update(structuredClone(game));
 assert.deepEqual(writes,[]);
 update(trip(draw(setup(['practical']))));
 assert.match(writes[0],/reviewCard/);
 update(setup([]));
 assert.deepEqual(writes.slice(1),['']);
});

test('Командировка остаётся доступной из мастерской и с поля до конца хода, просмотр не повторяет действие',()=>{
 for(const id of ['industry','practical','resolve','diplomacy','freedom','skepticism']){
  const start=setup([id]);
  const drawn=draw(start);
  assert.equal(reviewButton(drawn),'');
  let s=trip(drawn);
  if(id==='diplomacy')s=choose(s,'1');
  if(id==='freedom')s=choose(s,'28:forward');
  s=restore(s);
  assert.equal(s.decision.kind,'infrastructure');
  const before=structuredClone(s);
  assert.deepEqual(ids(s),[id]);
  assert.match(infrastructurePanel(s,'place',5),/data-action="reviewCard"/);
  assert.match(renderScreen(s,28,1,false,null),/data-action="reviewCard"/);
  assert(read(s).includes(TRAVEL.find(c=>c.id===id).text));
  assert.doesNotMatch(read(s),/data-action=/);
  if(id==='skepticism')assert.match(read(s),/нет чужих объектов/);
  assert.deepEqual(s,before);
  const placed=reduce(s,{type:'INFRA_PLACE',position:5});
  assert.equal(placed.regions[5].infrastructure[0],1);
  assert.deepEqual(ids(placed),[id]);
  assert.deepEqual(ids(reduce(placed,{type:'END_TURN'})),[]);
 }
});

test('Проезд через «Старт» в командировке сохраняет точную сумму и не начисляет её повторно',()=>{
 const g=setup(['industry'],'brezhnev');
 g.players[0].position=43;
 const s=restore(trip(draw(g)));
 assert.equal(s.players[0].cash,3500);
 assert.match(read(s),/уже начислено \+1,5 млрд ₽/);
 assert.equal(reviewCards(s)[0].income,1500);
 assert.equal(s.players[0].cash,3500);
 assert.doesNotMatch(read(trip(draw(setup(['industry'])))),/уже начислено/);
});

test('Скептицизм объясняет снятие и отделяет его от дополнительного действия Витте',()=>{
 const s=setup(['skepticism'],'witte');
 s.regions[1]={owner:0,level:'base',infrastructure:{1:1}};
 const required=trip(draw(s));
 assert.match(deckEventContent(required),/data-action="reviewCard"/);
 assert.match(read(required),/Снятие объекта считается действием/);
 const second=restore(choose(required,'1:1'));
 assert.equal(second.decision.followup.mode,'place');
 assert.match(read(second),/Сергей Витте/);
 assert.doesNotMatch(read(second),/нет чужих объектов/);
 assert.match(infrastructurePanel(second),/data-action="reviewCard"/);
});

test('Перемежающиеся колоды сохраняют порядок. Ожидающие и ещё не сыгранные карты не показываются',()=>{
 const s=setup(['industry','persistence','risk']);
 s.decks.swan=['treasury','relocation'];
 const swan=trip(draw(s));
 assert.deepEqual(ids(swan),['risk']);
 const next=reduce(swan,{type:'SWAN',accept:true});
 assert.deepEqual(ids(next),['risk','relocation']);
 assert.equal(next.decision.card.id,'treasury');
 const departure=reduce(next,{type:'SWAN',accept:true});
 assert.deepEqual(ids(departure),['risk','relocation','treasury']);
 const infra=restore(trip(trip(departure)));
 assert.deepEqual(ids(infra),['risk','relocation','treasury','persistence','industry']);
 assert.equal(infra.decision.kind,'infrastructure');
 assert.deepEqual(ids(reduce(infra,{type:'END_TURN'})),[]);
});

test('Сохранения без порядка карт и обычное попадание на клетку',()=>{
 const s=trip(draw(setup(['industry'])));
 for(const order of [undefined,['wrong'],['travel','travel']]){
  s.cardChain.order=order;
  assert.deepEqual(ids(restore(s)),['industry']);
 }
 const ordinary=setup(['industry']);
 ordinary.players[0].position=25;
 assert.doesNotMatch(infrastructurePanel(draw(ordinary)),/data-action="reviewCard"/);
});

test('После переподключения показывается только открытая карта. Колоды и чужая рука не нужны',()=>{
 const dice=[1,2],server=new RoomCore({die:()=>dice.shift()});
 const a=server.create('А'),b=server.join(a.code,'Б');
 const room=server.get(a.code);
 room.game=setup(['luck','industry']);
 for(const [i,type] of ['ROLL','TRAVEL'].entries()){
  server.command(a.code,a.token,{kind:'action',revision:server.get(a.code).revision,request:'read-card-'+i,action:{type}});
 }
 server.save(structuredClone(server.get(a.code)));
 for(const seat of [a,b]){
  const {game,you}=server.join(a.code,'Игрок',seat.token);
  assert.equal(game.decks,undefined);
  assert.deepEqual(game.players[1-you].hand,[null,null]);
  assert.deepEqual(ids(game),['industry']);
  assert.match(read(game),/Трудолюбие/);
  assert.doesNotMatch(read(game),/Удача|Юрист/);
 }
});

test('Обмен по «Справедливости» открывает исходное правило. Судебное решение показывает только оглашённую карту',()=>{
 const exchange=trip(draw(setup(['justice'])));
 assert.match(deckEventContent(exchange),/data-action="reviewCard"/);
 assert.deepEqual(ids(exchange),['justice']);
 const s=setup([]);
 s.players[0].position=7;
 s.players[1].hand=['border-dispute','clean'];
 const lawsuit=reduce(draw(s),{type:'LAW_SUE',target:1,index:0});
 assert.equal(lawsuit.decision.purpose,'legal-infra');
 assert.deepEqual(ids(lawsuit),['border-dispute']);
 assert.match(read(lawsuit),/Нарушение границ/);
});

test('«Чёрный лебедь» учитывает способность получателя, включая передачу Милюкова',()=>{
 for(const [persona,id,expected] of [
  ['catherine','construction',/2 объекта в городе соперника/],
  ['catherine','relocation',/две карты «Командировка»/],
  ['catherine_i','sabotage',/Получите 250 млн ₽ или постройте бесплатный штаб/],
  ['catherine_i','blizzard',/бонус вместо штрафа/]
 ]){
  const game=setup(['industry'],'milyukov');
  game.players[1].persona=persona;
  game.players[1].name=persona==='catherine_i'?'Екатерина I':'Екатерина II';
  game.players[0].position=1;
  game.regions[1]={owner:0,level:'base'};
  game.decks.swan=[id];
  const sent=reduce(draw(game),{type:'SWAN_PASS',target:1});
  assert.deepEqual(ids(sent),[]);
  const played=restore(reduce(sent,{type:'SWAN',accept:true}));
  assert.deepEqual(ids(played),[id]);
  assert.match(read(played),expected);
 }
});

test('В старой партии можно вернуться от события к отправившей на него командировке',()=>{
 const game=setup(['vigilance']);
 game.decks.swan=['growth'];
 const result=reduce(trip(draw(game)),{type:'SWAN',accept:true});
 delete result.cardChain.order;
 assert.deepEqual(ids(restore(result)),['vigilance','growth']);
});
