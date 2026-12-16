import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignHistory,HISTORY_LIMIT,newGame,PERSONAS,reduce,voteTarget} from '../web/engine.js';
import {botTurnAction} from '../web/ability-actions.js';
import {parseCampaign} from '../web/storage.js';
import {RoomCore} from '../multiplayer-core.mjs';

const load=s=>parseCampaign(JSON.stringify(s));
const roll={type:'ROLL',dice:[1,2]},buy={type:'BUY'},end={type:'END_TURN'};
const play=(s,...actions)=>actions.reduce(reduce,s);
const start={round:0,votes:[0,0],cash:[2000,2000]};

test('public history captures the final rent payment and debts, including bot seats and negative cash',()=>{
 let s=play(newGame(),roll,buy,end);
 assert.equal(s.players[1].bot,true);
 s.players[1].cash=0;
 s.players[1].bonusVotes=5;
 s.players[1].swanDebts=['blizzard'];
 const random=[0,.2];
 s=reduce(s,botTurnAction(s,()=>random.shift()));
 s=reduce(s,botTurnAction(s));
 const first={round:1,votes:[2,3],cash:[1650,-150]};
 assert.equal(s.round,2);
 assert.deepEqual(campaignHistory(s),[start,first,{...first,round:2}]);
 assert.deepEqual(campaignHistory(load(s)),campaignHistory(s));
 const data=campaignHistory(s);
 data[1].cash[0]=0;
 s.players[1].cash+=500;
 assert.deepEqual(campaignHistory(s)[1],first);
});

test('additional rolls stay in one round and a fully skipped round still has a sample',()=>{
 let s=play(newGame(),roll,end,{type:'ROLL',dice:[1,1]},end);
 assert.equal(s.current,1);
 assert.equal(s.phase,'ready');
 assert.deepEqual(campaignHistory(s).map(x=>x.round),[0,1]);
 s=play(s,roll,buy);
 for(const p of s.players)p.skip=1;
 s=reduce(s,end);
 const samples=campaignHistory(s);
 assert.deepEqual(samples.map(x=>x.round),[0,1,2,3]);
 assert.deepEqual(samples[1].votes,samples[2].votes);
 assert.ok(samples[1].votes[1]>0);
});

test('a mid-round victory immediately includes the correct final public values for both victory conditions',()=>{
 const s=newGame();
 s.players[0].bonusVotes=voteTarget(s)-1;
 const votesWin=play(s,roll,buy);
 assert.equal(votesWin.winner,0);
 assert.deepEqual(campaignHistory(load(votesWin)),[start,{round:1,votes:[52,0],cash:[1500,2000]}]);
 const rich=play(newGame(),roll,buy,end);
 rich.players[0].cash=14999;
 const rentWin=reduce(rich,roll);
 assert.equal(rentWin.winner,0);
 assert.equal(rentWin.current,1);
 assert.deepEqual(campaignHistory(load(rentWin)),[start,{round:1,votes:[2,0],cash:[15149,1850]}]);
});

test('old and damaged saves keep the campaign without inventing results for earlier rounds',()=>{
 const s=newGame();
 s.round=8;
 delete s.history;
 s.players[0].cash=800;
 const current={round:8,votes:[0,0],cash:[800,2000]};
 for(const history of [undefined,{},[[0]],[[1,0,0,1,'bad']],[[3,0,0,1,1],[3,0,0,1,1]],[[8,0,0,1,1]],[[2,-1,0,1,1]]]){
  assert.deepEqual(campaignHistory(load({...s,history})),[current]);
 }
 for(const game of [s,load(s)]){
  const next=play(game,roll,end,roll,end);
  assert.deepEqual(campaignHistory(load(next)),[current,{...current,round:9}]);
 }
});

test('long six-seat campaigns retain actual round numbers and fit the save size limit',()=>{
 const players=Object.keys(PERSONAS).slice(0,6).map((persona,i)=>({persona,bot:i!==0}));
 const s=newGame({players});
 s.round=HISTORY_LIMIT;
 for(let r=1;r<s.round;r++)s.history.push([r,...players.map(()=>r%20),...players.map(()=>2000-r)]);
 s.current=5;
 const next=play(s,roll,end);
 const history=campaignHistory(load(next));
 assert.ok(next.history.length<=HISTORY_LIMIT);
 assert.equal(history[0].round,0);
 for(const row of history.slice(1,-2))assert.deepEqual(row.cash,players.map(()=>2000-row.round));
 assert.deepEqual(history.slice(-2).map(row=>row.round),[HISTORY_LIMIT,HISTORY_LIMIT+1]);
});

test('reconnected online players see the same numeric history and no opposing cards',()=>{
 const dice=[1,2,1,2],rooms=new RoomCore({die:()=>dice.shift()});
 const host=rooms.create('Первый'),{code}=host,guest=rooms.join(code,'Второй');
 function command(member,kind,extra={}){
  const {revision}=rooms.get(code);
  return rooms.command(code,member.token,{kind,revision,request:'history-'+revision,...extra});
 }
 for(const seat of [host,guest])command(seat,'ready',{ready:true});
 command(host,'start');
 for(const action of [roll,buy,end])command(host,'action',{action});
 for(const action of [roll,end])command(guest,'action',{action});
 const expected=campaignHistory(rooms.get(code).game);
 assert.deepEqual(expected[1],{round:1,votes:[2,0],cash:[1650,1850]});
 for(const seat of [host,guest]){
  const {game,you}=rooms.poll(code,seat.token);
  assert.deepEqual(campaignHistory(game),expected);
  assert.ok(game.history.every(row=>row.length===5&&row.every(Number.isSafeInteger)));
  assert.deepEqual(game.players[1-you].hand,[null,null]);
  assert.equal(game.decks,undefined);
 }
});
