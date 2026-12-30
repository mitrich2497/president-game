import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,swapResponder,LAWYERS,PERSONAS} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
import {counselPanel} from '../web/counsel.js';
import {renderScreen} from '../web/view.js';

const intro=s=>counselPanel(s,{icon:()=>'',busy:false});
function visit(persona='nicholas',rival='kerensky',jailed=0,cell=34){
 const candidates=[persona,rival,...['lenin','kolchak','stalin'].filter(id=>id!==persona&&id!==rival)].slice(0,4);
 const s=newGame({players:candidates.map(persona=>({persona,bot:false}))});
 s.players[0].position=(cell+48-3)%48;
 if(jailed)Object.assign(s.players[1],{position:12,jail:jailed});
 const move=reduce(s,{type:'ROLL',dice:[2,1]});
 const landed=move.decision?.kind==='moveChoice'?reduce(move,{type:'KOLCHAK_MOVE',double:false}):move;
 const state=parseCampaign(JSON.stringify(landed));assert.equal(state.decision.kind,'lawyer');return state;
}
test('Предупреждение об ответном иске совпадает с исходом обмена на всех клетках юриста',()=>{
 for(const n of [2,10,26,34])for(const id of Object.keys(PERSONAS))for(const jailed of [0,2]){
  const expected=id!=='kerensky'&&!jailed;
  const s=visit(id,id==='kerensky'?'catherine':'kerensky',jailed,n);
  const html=intro(s);
  assert.equal(!!swapResponder(s),expected);
  assert.equal(html.includes('Керенский может'),expected);
  assert.equal(html.includes('двум соперникам'),id==='khrushchev');
  assert.match(html,new RegExp('data-position="'+n+'"'));
  const next=reduce(s,{type:'LAW_SWAP',index:0});
  assert.equal(next.decision.kind==='reaction',expected);
  if(expected){
   const response=intro(next);
   assert.match(response,/data-action="reactionNo"/);
   assert.doesNotMatch(response,/data-action="swap"/);
   assert.equal(next.decision.actor,1);
   const declined=reduce(next,{type:'KERENSKY_RESPONSE',accept:false});
   assert.equal(declined.current,0);assert.equal(declined.decision.kind,'end');
  }
 }
});
test('Панель не читает закрытые карты даже для зрителя. Решение принимает только владелец хода',()=>{
 const s=visit();s.network={connected:true,viewer:2};
 const spectator=intro(s);
 assert.match(spectator,/data-action="sue" disabled/);
 assert.match(spectator,/data-action="swap" disabled/);
 assert.match(spectator,/data-action="end"[^>]+disabled/);
 for(const p of s.players)Object.defineProperty(p,'hand',{get(){throw Error('Closed hand')}});
 assert.equal(intro(s),spectator);
 s.network.viewer=0;
 const own=intro(s);
 for(const card of LAWYERS)assert.ok(!own.includes('«'+card.name+'»'));
 assert.doesNotMatch(own,/data-action="sue" disabled/);
});
test('Бросок, очередь и двойной иск остаются привязаны к своей фазе',()=>{
 const s=visit('khrushchev','catherine');
 const screen=()=>renderScreen(s,34,1,false,null);
 assert.match(screen(),/data-arrival-kind="lawyer"/);
 s.extraRoll=true;
 assert.match(intro(s),/Бросить ещё раз/);
 s.cardChain={queue:[{actor:0}]};
 assert.match(intro(s),/Следующая карта/);
 delete s.cardChain;s.players[1].hand[0]='unproven';
 const second=reduce(s,{type:'LAW_SUE',index:0,target:1});
 assert.equal(second.decision.kind,'lawyerSecond');
 const html=renderScreen(second,34,1,false,null);
 assert.match(html,/Второй иск/);
 assert.doesNotMatch(html,/class="counsel"/);
});
