import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomCore} from '../multiplayer-core.mjs';
import {actionPlayerId,campaignHistory,getVotes,voteTarget} from '../web/engine.js';
import {botTurnAction} from '../web/ability-actions.js';
import {CAMPAIGN_COLORS,presentationPlayerId} from '../web/campaign-ui.js';
import {electionResult,finaleMarkup} from '../web/finale.js';
import {chartSeries,resultBudget,victoryReason} from '../web/round-chart.js';

function startRoom(size,die){
 const core=new RoomCore({die,airportTicket:()=>Math.floor(Math.random()*100)});
 const host=core.create('Host'),{code}=host;
 const seats=[host,...Array.from({length:size-1},(_,i)=>core.join(code,'Guest '+(i+1)))];
 const room=()=>core.get(code);
 function command(id,kind,extra={}){
  const revision=room().revision;
  return core.command(code,seats[id].token,{kind,revision,request:'result-'+revision,...extra});
 }
 seats.forEach((_,id)=>command(id,'ready',{ready:true}));
 command(0,'start');
 return {
  game:()=>room().game,
  play:action=>command(actionPlayerId(room().game),'action',{action}),
  // A fresh tab uses the saved seat, and only has the public JSON response.
  reload:id=>JSON.parse(JSON.stringify(core.poll(code,seats[id].token))).game
 };
}
function totals(s,round=s.round){
 return {round,cash:s.players.map(p=>p.cash),votes:s.players.map(p=>getVotes(s,p.id))};
}
function verifyResults(room,expected){
 const full=room.game();
 assert.equal(full.phase,'finished');
 const winner=full.players[full.winner];
 assert.ok(winner.cash>=15000||getVotes(full,winner.id)>=voteTarget(full));
 for(const player of full.players){
  const s=room.reload(player.id);
  const projected=electionResult(s);
  assert.equal(s.network.viewer,player.id);
  assert.equal(presentationPlayerId(s),winner.id);
  assert.equal(projected.player.id,player.id);
  assert.equal(projected.winner.id,winner.id);
  assert.equal(projected.won,player.id===winner.id);
  const html=finaleMarkup(s);
  assert.ok(html.includes(player.id===winner.id?'Победа на выборах':'Поражение на выборах'));
  assert.ok(html.includes(winner.name)&&html.includes(player.name));
  assert.ok(html.includes(resultBudget(player.cash)));
  assert.ok(html.includes(getVotes(full,player.id)+'% поддержки'));
  assert.match(html,/data-action="roundChart"/);
  const rows=campaignHistory(s);
  assert.deepEqual(rows,expected);
  const reason=winner.cash>=15000?'бюджет '+resultBudget(winner.cash):getVotes(full,winner.id)+'% поддержки';
  assert.equal(victoryReason(rows.at(-1).votes[winner.id],rows.at(-1).cash[winner.id]),reason);
  if(!projected.won)assert.ok(html.includes(reason));
  const series=chartSeries(s.players,rows,s.network.viewer);
  assert.equal(series.filter(p=>p.mine).length,1);
  for(const [id,line] of series.entries()){
   assert.equal(line.name,full.players[id].name);
   assert.equal(line.mine,id===player.id);
   assert.equal(line.color,CAMPAIGN_COLORS[id]);
   assert.deepEqual(line.support,expected.map(row=>row.votes[id]));
   assert.deepEqual(line.finance,expected.map(row=>row.cash[id]));
  }
 }
}

for(const size of [2,4,6]){
 test('A complete '+size+'-seat room keeps the same results and charts for every returning viewer',t=>{
  let seed=size;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  t.mock.method(Math,'random',random);
  const room=startRoom(size,()=>1+Math.floor(random()*6));
  const records=[totals(room.game(),0)];
  for(let turn=0;turn<4000&&room.game().phase!=='finished';turn++){
   const before=room.game();
   const actor=actionPlayerId(before);
   const action=botTurnAction(room.reload(actor),random);
   const response=room.play(action);
   const s=room.game();
   // An automatically skipped round still has unchanged public totals.
   for(let r=before.round;r<s.round;r++)records.push(totals(s,r));
   if(before.round!==s.round){
    assert.deepEqual(campaignHistory(response.game).slice(0,-1),records);
    assert.deepEqual(campaignHistory(room.reload((actor+1)%size)).slice(0,-1),records);
   }
  }
  verifyResults(room,[...records,totals(room.game())]);
 });
}

test('A city payment can elect someone other than the player who rolled the dice',()=>{
 const dice=[1,2,1,2],room=startRoom(2,()=>dice.shift());
 const start=totals(room.game(),0);
 for(const type of ['ROLL','BUY','END_TURN'])room.play({type});
 room.game().players[0].cash=14999;
 room.game().players[1].bonusVotes=38;
 room.play({type:'ROLL'});
 assert.equal(room.game().winner,0);
 assert.equal(room.game().current,1);
 verifyResults(room,[start,{round:1,cash:[15149,1850],votes:[2,38]}]);
 assert.equal(electionResult(room.reload(1)).place,2);
});

test('A private sale can elect the seller on the buyer’s turn, with the same charts after reload',()=>{
 const dice=[2,3,1,2,1,2,1,3,1,3],room=startRoom(3,()=>dice.shift());
 const records=[totals(room.game(),0)];
 const turn=()=>{room.play({type:'ROLL'});room.play({type:'END_TURN'});};
 for(const type of ['ROLL','BUY','END_TURN'])room.play({type});
 turn();turn();
 records.push(totals(room.game(),1));
 room.game().players[0].cash=14500;
 room.play({type:'CITY_OFFER',position:5,buyer:2,price:500});
 assert.equal(room.reload(2).cityOffers,undefined);
 turn();turn();
 const [id]=room.reload(2).cityInbox;
 room.play({type:'CITY_REPLY',id,accept:true});
 assert.equal(room.game().winner,0);
 assert.equal(room.game().current,2);
 assert.equal(room.game().regions[5].owner,2);
 assert.deepEqual(room.game().players.map(p=>p.cash),[15000,2000,1500]);
 for(const seat of [0,1,2]){
  assert.equal(room.reload(seat).cityInbox,undefined);
  assert.equal(room.reload(seat).cityOffers,undefined);
 }
 verifyResults(room,[...records,totals(room.game())]);
});
