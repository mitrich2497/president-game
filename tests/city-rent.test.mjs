import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,scenario} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
import {RoomCore} from '../multiplayer-core.mjs';

const campaign=()=>newGame({players:['nicholas','lenin','stalin'].map(persona=>({persona,bot:false}))});
const roll=(s,...dice)=>reduce(s,{type:'ROLL',dice});
const end=s=>reduce(s,{type:'END_TURN'});
const choose=(s,value)=>reduce(s,{type:'CARD_CHOICE',value});
function restore(s){
 const result=parseCampaign(JSON.stringify(s));
 assert.ok(result,'Партия должна загружаться после сохранения');
 return result;
}

test('Ярославль суммирует реальные платежи разных соперников до и после постройки штаба',()=>{
 let s=restore(reduce(roll(campaign(),2,3),{type:'BUY'}));
 assert.equal(s.regions[5].rentCollected,0);
 s=restore(roll(end(s),2,3));
 assert.equal(s.regions[5].rentCollected,250);
 assert.equal(s.players[1].cash,1750);
 s=roll(end(s),1,2); // Третий игрок остаётся в Воронеже.
 s=reduce(roll(end(s),4,5),{type:'HQ',position:5});
 assert.equal(s.regions[5].rentCollected,250);
 s=roll(end(s),2,3);
 s=restore(roll(end(s),1,1));
 assert.equal(s.regions[5].rentCollected,750);
 assert.equal(s.regions[5].rentPartial,undefined);
 assert.equal(s.players[0].cash,2000); // −500 за город, −250 за штаб, +750 за остановки.
 assert.equal(s.players[2].cash,1500);
});

test('Остановка владельца не приносит денег, отделение сохраняет прошлые поступления',()=>{
 const initial=campaign();
 initial.players[0].position=initial.players[1].position=12;
 initial.regions[15]={owner:0,level:'headquarters',rentCollected:800};
 const own=roll(initial,1,2);
 assert.equal(own.players[0].cash,2000);
 assert.equal(own.regions[15].rentCollected,800);
 const office=reduce(own,{type:'OFFICE',position:15});
 assert.equal(office.regions[15].rentCollected,800);
 assert.equal(restore(roll(end(office),1,2)).regions[15].rentCollected,2400);
});

test('Командировка отличает бесплатное приобретение и визит от платной остановки',()=>{
 for(const [id,value,expected] of [['luck',null,0],['audacity','23',200],['freedom','23:forward',400]]){
  const s=campaign();
  s.players[0].position=19;
  s.decks.travel=[id];
  if(id!=='luck')s.regions[23]={owner:1,level:'base',rentCollected:200};
  const trip=reduce(roll(s,1,2),{type:'TRAVEL'});
  const after=restore(value?choose(trip,value):trip);
  assert.equal(after.players[0].position,23);
  assert.equal(after.regions[23].rentCollected,expected,id);
  assert.equal(after.players[1].cash,id==='freedom'?2200:2000,id);
 }
});

test('Перехват обычным действием и картой начинает отдельный счёт нового владельца',()=>{
 for(const viaCard of [false,true]){
  const s=viaCard?campaign():scenario('infrastructure');
  s.players[1].position=2;
  s.regions[5]={owner:1,level:'headquarters',rentCollected:1000,rentPartial:true,infrastructure:{0:viaCard?1:2}};
  s.decks.swan=['development'];
  const taken=viaCard?choose(reduce(roll(s,1,3),{type:'SWAN',accept:true}),'5')
   :reduce(s,{type:'INFRA_PLACE',position:5});
  const city=restore(taken).regions[5];
  assert.equal(city.owner,0);
  assert.equal(city.rentCollected,0);
  assert.equal(city.rentPartial,undefined);
  assert.equal(roll(end(taken),1,2).regions[5].rentCollected,500);
 }
});

test('В старой партии учитываются только новые платежи, отметка сохраняется после перезагрузки',()=>{
 const s=campaign();
 s.regions[5]={owner:2,level:'base'};
 const old=restore(s);
 assert.ok(!Object.hasOwn(old.regions[5],'rentCollected'));
 const first=restore(roll(old,2,3));
 assert.equal(first.regions[5].rentCollected,250);
 assert.equal(first.regions[5].rentPartial,true);
 const second=restore(roll(end(first),2,3));
 assert.equal(second.regions[5].rentCollected,500);
 assert.equal(second.regions[5].rentPartial,true);
});

test('Загрузка отвергает повреждённую сумму или отметку о неполной статистике',()=>{
 const s=campaign();
 const amounts=[-1,0.5,'250',null,Number.MAX_SAFE_INTEGER+1].map(rentCollected=>({rentCollected}));
 for(const invalid of [...amounts,{rentPartial:true},{rentCollected:250,rentPartial:'true'}]){
  s.regions[5]={owner:1,level:'base',...invalid};
  assert.equal(parseCampaign(JSON.stringify(s)),null);
 }
});

test('В комнате оба игрока видят один платёж при повторе команды и восстановлении связи',()=>{
 const dice=[2,3],server=new RoomCore({die:()=>dice.shift()});
 const host=server.create('Первый'),{code}=host,guest=server.join(code,'Второй');
 const room=server.get(code);
 room.game=newGame({mode:'manual'});
 room.game.regions[5]={owner:1,level:'headquarters',rentCollected:250};
 const request={kind:'action',revision:room.revision,request:'rent-transfer-01',action:{type:'ROLL'}};
 const first=server.command(code,host.token,request),retry=server.command(code,host.token,request);
 server.save(JSON.parse(JSON.stringify(server.get(code))));
 for(const {game} of [first,retry,server.poll(code,guest.token),server.join(code,'Первый',host.token)]){
  assert.equal(game.regions[5].rentCollected,750);
  assert.deepEqual(game.players.map(p=>p.cash),[1500,2500]);
 }
});
