import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,PERSONAS} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
import {appointment,audiencePanel} from '../web/audience.js';
import {momentFor} from '../web/experience.js';
import {resourceDeltas} from '../web/visual-director.js';

const end={type:'END_TURN'};
const roll={type:'ROLL',dice:[1,2]};
function walk(s){
 const result=reduce(s,roll);
 return result.decision?.kind==='moveChoice'?reduce(result,{type:'KOLCHAK_MOVE',double:false}):result;
}
const restore=s=>parseCampaign(JSON.stringify(s));
function visit(hero='catherine',gift=false,noGifts=false){
 const people=[hero,...['nicholas','lenin','kolchak'].filter(id=>id!==hero)].slice(0,3);
 const s=newGame({players:people.map(persona=>({persona,bot:false}))});
 s.players[0].position=gift?19:21;
 if(!gift)return walk(s);
 s.decks.travel=['charisma'];
 if(noGifts)s.players[2].extraPersonas=Object.keys(PERSONAS).filter(id=>!people.includes(id));
 return reduce(walk(s),{type:'TRAVEL'});
}
const panel=s=>audiencePanel(s,{icon:()=>'',busy:false});
test('Календарь встречи соответствует фактическому возвращению всех 16 кандидатов после загрузки',()=>{
 for(const id of Object.keys(PERSONAS)){
  const s=restore(visit(id));
  assert.equal(s.decision.kind,'president');
  const {rounds,result}=appointment(s);
  assert.equal(rounds.length,id==='lenin'?2:3);
  assert.match(result,id==='lenin'?/сохраняет/:/пропустите/);
  let next=reduce(s,end);
  for(let turn=0;turn<6&&next.current!==0;turn++){
   // Land on the other two players' unoccupied city and pass.
   next.players[next.current].position=0;
   next=reduce(walk(next),end);
  }
  assert.equal(next.current,0);
  assert.equal(rounds.at(-1)[1],next.round);
  assert.match(panel(s),/data-action="end"/);
 }
});

test('«Харизма» сохраняет имя полученной карты или сообщение о пустой колоде',()=>{
 for(const hero of ['lenin','kerensky'])for(const empty of [true,false]){
  const s=restore(visit(hero,true,empty));
  const name=empty?'Свободных карт личности нет':PERSONAS[s.players[0].extraPersonas.at(-1)].name;
  assert.ok(appointment(s).gift.includes(name));
  assert.ok(panel(s).includes(name));
  assert.equal(appointment(s).rounds.length,hero==='lenin'?2:3);
 }
});

test('Чужая встреча, заимствованное действие и ожидающая карта не обещают неверную дату или действие',()=>{
 const s=visit();
 s.network={viewer:1,connected:true};
 assert.doesNotMatch(panel(s),/Вы пропустите/);
 assert.match(panel(s),/data-action="end" disabled/);
 s.cardChain={queue:[],borrowed:{current:1,extraRoll:false}};
 assert.deepEqual(appointment(s).rounds,[]);
 s.cardChain={queue:[{actor:0,deck:'travel'}]};
 assert.equal(appointment(s).next,'Следующая карта');
 assert.deepEqual(appointment(s).rounds,[]);
 assert.doesNotMatch(panel(s),/aud-rounds/);
});

test('Объявление смены хода использует наблюдателя и получателя события, не завершает «Строительство» раньше выбора',()=>{
 const s=visit(),next=reduce(s,end);
 for(const viewer of [0,1]){
  const notice=momentFor(s,{...next,network:{viewer,connected:true}},end);
  assert.equal(notice.kind,'turn');
  assert.match(notice.text,viewer===0?/Ход соперника/:/Ваш ход/);
  assert.ok(notice.text.includes(next.players[1].name));
 }
 const game=newGame({players:['milyukov','lenin'].map(persona=>({persona,bot:false}))});
 game.decks.swan=['construction'];
 game.regions[19]={owner:0,level:'base'};
 game.regions[21]={owner:0,level:'base'};
 const swan=reduce(game,{type:'ROLL',dice:[1,3]});
 const pass={type:'SWAN_PASS',target:1};
 const offered=reduce(swan,pass);
 assert.match(momentFor(swan,offered,pass).text,/Решение игрока 2.*Ленин/);
 const a={type:'SWAN'};
 const stage=reduce(offered,a);
 assert.equal(stage.decision.kind,'cardChoice');
 assert.notEqual(momentFor(offered,stage,a)?.kind,'reward');
});

test('После платежа обеим сторонам доступна фактическая разница и имя получателя',()=>{
 const s=newGame({human:'kerensky'});
 s.regions[3]={level:'base',owner:1};
 const after=reduce(s,roll);
 const deltas=resourceDeltas(s,after);
 assert.equal(deltas.length,2);
 assert.equal(deltas[0].cash,-deltas[1].cash);
 assert.ok(deltas[0].cash<0);
 assert.equal(deltas[1].name,s.players[1].name);
});
