import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,scenario,getVotes,actionPlayerId,RuleViolation,airportForTicket,randomAirportAction,POLITICAL_EXITS,campaignHistory} from '../web/engine.js';
import {botTurnAction} from '../web/ability-actions.js';
import {parseCampaign} from '../web/storage.js';
import {RoomCore} from '../multiplayer-core.mjs';

const restore=s=>parseCampaign(JSON.stringify(s));
function airport(players=['nicholas','kolchak'],current=0){
 const s=newGame({airportMode:'political',players:players.map(persona=>({persona,bot:false}))});
 s.current=current;s.phase='airport';
 Object.assign(s.players[current],{position:18,airportPending:true});
 return s;
}
const spin=value=>({type:'AIRPORT',value});
const target=id=>({type:'DEBATE_TARGET',target:id});
const pick=strategy=>({type:'DEBATE_PICK',strategy});
const roll=(a,b)=>({type:'DEBATE_ROLL',dice:[a,b]});
const proceed={type:'DEBATE_CONTINUE'},move={type:'ROLL',dice:[1,2]},end={type:'END_TURN'};
const swap=index=>({type:'POLITICAL_SWAP',index});
const play=(s,...actions)=>actions.reduce(reduce,s);
const votes=s=>s.players.map(p=>getVotes(s,p.id));

test('The political draw is opt-in. All 100 tickets agree for humans and bots, without movement dice',()=>{
 const s=airport(),legacy=airport();
 delete legacy.airportMode;
 assert.equal(restore(legacy).airportMode,'classic');
 assert.deepEqual(POLITICAL_EXITS.map(e=>e.chance),[25,25,25,25]);
 for(let ticket=0;ticket<100;ticket++){
  const value=9+Math.floor(ticket/25),random=()=>(ticket+.5)/100;
  assert.equal(airportForTicket(ticket,'political'),value);
  assert.deepEqual(randomAirportAction(random,'political'),spin(value));
  assert.deepEqual(botTurnAction(s,random),spin(value));
  assert.throws(()=>reduce(legacy,spin(value)),RuleViolation);
 }
 for(let value=1;value<=8;value++)assert.throws(()=>reduce(s,{...spin(value),dice:[1,2]}),RuleViolation);
 assert.throws(()=>newGame({airportMode:'invalid'}),RuleViolation);
 assert.equal(restore({...s,airportMode:'invalid'}),null);
});

test('All political outcomes except President resume movement at the same gate, without granting an extra turn',()=>{
 const s=airport();
 const election=reduce(s,{...spin(10),dice:[6,6]});
 assert.deepEqual(votes(election),[1,0]);
 const lawyer=reduce(s,spin(12));
 assert.deepEqual(restore(lawyer).decision,lawyer.decision);
 for(const a of [end,move,{type:'LAW_SWAP',index:0},swap(-2),swap(2),swap('0'),swap(null)])assert.throws(()=>reduce(lawyer,a),RuleViolation);
 const pass=reduce(lawyer,swap(-1)),changed=reduce(lawyer,swap(1));
 assert.deepEqual(pass.players[0].hand,s.players[0].hand);
 assert.equal(changed.players[0].hand[0],s.players[0].hand[0]);
 assert.notEqual(changed.players[0].hand[1],s.players[0].hand[1]);
 const debate=play(s,spin(9),pick('attack'),pick('defense'),roll(1,1),proceed);
 for(const result of [election,pass,changed,debate]){
  const ready=restore(result);
  assert.deepEqual([ready.phase,ready.current,ready.players[0].position,ready.players[0].airportPending,ready.extraRoll,ready.decision,ready.lastRoll,ready.airportDice],['ready',0,18,false,false,null,null,undefined]);
  for(const a of [swap(0),{type:'AIRPORT_MOVE'},spin(9),end,proceed])assert.throws(()=>reduce(ready,a),RuleViolation);
  assert.equal(reduce(ready,move).players[0].position,21);
 }
 for(const hero of ['lenin','nicholas']){
  const result=restore(reduce(airport([hero,'kolchak']),spin(11)));
  assert.equal(result.players[0].position,24);
  assert.equal(result.players[0].skip,hero==='lenin'?0:1);
  assert.equal(result.decision.kind,'president');
 }
 s.players[0].bonusVotes=50;
 assert.equal(reduce(s,spin(10)).winner,0);
});

test('Challenger selects a rival only with 3+ players. Choices alternate and stages cannot be skipped',()=>{
 let s=reduce(airport(['nicholas','lenin','kolchak'],2),spin(9));
 assert.equal(restore(s).decision.stage,'target');
 for(const a of [target(2),target(-1),target(3),target('1'),target(null),pick('attack'),roll(2,2),proceed,move,end])assert.throws(()=>reduce(s,a),RuleViolation);
 s=reduce(s,target(0));
 assert.equal(actionPlayerId(s),2);
 assert.equal(s.decision.target,0);
 for(const strategy of ['constructor','__proto__','Attack','',null,['attack']])assert.throws(()=>reduce(s,pick(strategy)),RuleViolation);
 s=reduce(s,pick('persuasion'));
 assert.equal(actionPlayerId(s),0);
 for(const a of [roll(1,2),proceed,target(1),end,move,swap(0)])assert.throws(()=>reduce(s,a),RuleViolation);
 s=reduce(restore(s),pick('attack'));
 assert.equal(s.current,2);assert.equal(actionPlayerId(s),2);
 assert.deepEqual(s.decision.choices,{2:'persuasion',0:'attack'});
 for(const a of [pick('attack'),end,move,target(1),proceed,roll(0,1),roll(4,7),roll(5,1.5),roll('4',2),{type:'DEBATE_ROLL',dice:[1]}])assert.throws(()=>reduce(s,a),RuleViolation);
 assert.equal(reduce(s,roll(2,2)).decision.winner,0);
 assert.equal(reduce(airport(undefined,1),spin(9)).decision.target,0);
});

test('All nine strategy matchups score dice independently and award +2 only for the winning counter',()=>{
 const beats={defense:'attack',attack:'persuasion',persuasion:'defense'};
 for(const a of Object.keys(beats))for(const b of Object.keys(beats)){
  const s=play(scenario('debate'),pick(a),pick(b),roll(3,3));
  assert.deepEqual(s.decision.scores,[beats[a]===b?5:3,beats[b]===a?5:3]);
  assert.deepEqual(s.decision.before,[6,5]);
  assert.equal(s.decision.winner,a===b?null:beats[a]===b?0:1);
  assert.deepEqual(votes(s),a===b?[6,5]:beats[a]===b?[8,3]:[4,7]);
  assert.deepEqual(restore(s).decision,s.decision);
 }
});

test('Tie rerolls keep strategies. Forged state, scores, duplicate awards and skipping actions are rejected',()=>{
 let s=scenario('debate');
 for(const a of [pick('attack'),pick('defense'),roll(5,3),roll(3,1),roll(6,1)]){
  assert.deepEqual(restore(s).decision,s.decision);
  s=reduce(restore(s),a);
  if(s.decision.stage==='tie'){
   assert.deepEqual(votes(s),[6,5]);
   for(const action of [pick('defense'),proceed,end])assert.throws(()=>reduce(s,action),RuleViolation);
  }
 }
 assert.deepEqual(votes(s),[8,3]);
 for(const invalid of [{actor:1},{stage:'tie'},{choices:{0:'attack'}},{winner:1},{transfer:1},{dice:[1,1]},{scores:[0,0]},{before:[9,5]}]){
  assert.equal(restore({...s,decision:{...s.decision,...invalid}}),null);
 }
 assert.equal(restore({...s,airportMode:'classic'}),null);
 for(const a of [move,end,roll(3,3),pick('attack')])assert.throws(()=>reduce(s,a),RuleViolation);
 assert.deepEqual(votes(reduce(restore(s),proceed)),[8,3]);
});

test('Only available votes transfer, including territorial votes. Either participant can win the campaign',()=>{
 for(const amount of [0,1,2]){
  const s=airport();
  s.players[0].bonusVotes=amount;
  const result=play(s,spin(9),pick('attack'),pick('attack'),roll(1,2));
  assert.equal(result.decision.transfer,amount);
  assert.deepEqual(votes(result),[0,amount]);
 }
 const city=airport();
 city.regions[19]={owner:0,level:'base'};
 const old=getVotes(city,0),taken=Math.min(2,old);
 assert.deepEqual(votes(play(city,spin(9),pick('attack'),pick('attack'),roll(1,2))),[old-taken,taken]);
 for(const winner of [0,1]){
  const s=airport();
  s.players[winner].bonusVotes=49;s.players[1-winner].bonusVotes=2;
  const result=play(s,spin(9),pick('attack'),pick('attack'),winner?roll(1,2):roll(2,1));
  assert.equal(result.decision.winner,winner);assert.equal(result.phase,'decision');
  const final=reduce(restore(result),proceed);
  assert.equal(final.phase,'finished');assert.equal(final.winner,winner);
  assert.equal(campaignHistory(final).at(-1).votes[winner],51);
  assert.equal(restore(final).winner,winner);
 }
});

test('Bots finish all stages, never counterpick a private strategy and pass or exchange their own card',()=>{
 const start=airport(['nicholas','kolchak','lenin']);
 start.players[2].bonusVotes=5;
 let s=reduce(start,spin(9));
 assert.deepEqual(botTurnAction(s),target(2));
 s=reduce(s,target(2));
 for(const strategy of ['attack','persuasion','defense']){
  const turn=reduce(s,pick(strategy));
  assert.deepEqual(botTurnAction(turn,()=>0),pick('attack'));
 }
 s=play(s,pick('attack'),pick('attack'));
 assert.deepEqual(botTurnAction(s,()=>0),roll(1,1));
 s=reduce(s,roll(1,1));
 const rng=[0,.99];
 s=reduce(s,botTurnAction(s,()=>rng.shift()));
 assert.deepEqual(botTurnAction(s),proceed);
 assert.equal(reduce(s,proceed).phase,'ready');
 const lawyer=reduce(start,spin(12));
 lawyer.players[0].hand=['clean','false-votes'];
 const choice=botTurnAction(lawyer);
 assert.deepEqual(choice,swap(1));
 assert.equal(reduce(lawyer,choice).phase,'ready');
 lawyer.players[0].hand=['clean','unproven'];
 assert.deepEqual(botTurnAction(lawyer),swap(-1));
});

function roomAtGate(ticket=0,dice=[]){
 const server=new RoomCore({now:()=>1,airportTicket:()=>ticket,die:()=>{
  assert.ok(dice.length,'unexpected die');
  return dice.shift();
 }});
 const host=server.create('Ведущий'),{code}=host,seats=[host,server.join(code,'Гость'),server.join(code,'Наблюдатель')];
 const room=()=>server.get(code);
 const poll=id=>server.poll(code,seats[id].token);
 let serial=0;
 const send=(id,kind,fields={})=>server.command(code,seats[id].token,{kind,revision:room().revision,request:'politics-'+(++serial),...fields});
 const act=(id,action,fields)=>send(id,'action',{action,...fields});
 const reset=saved=>server.save(JSON.parse(JSON.stringify(saved)));
 seats.forEach((_,i)=>send(i,'ready',{ready:true}));
 assert.throws(()=>send(1,'start',{airportMode:'political'}),{status:403});
 assert.throws(()=>send(0,'start',{airportMode:'invalid'}),{status:400});
 send(0,'start',{airportMode:'political'});
 const s=room().game;
 s.current=1;s.phase='airport';
 Object.assign(s.players[1],{position:30,airportPending:true,bonusVotes:3});
 s.players[0].bonusVotes=39;
 const result=act(1,{...spin(5),dice:[4,4],airportMode:'classic'});
 assert.equal(result.game.lastExit.value,9+Math.floor(ticket/25));
 assert.equal(result.game.airportDice,undefined);
 return {room,act,poll,reset};
}

test('Room hides the first strategy from the rival and all observers, including events, retries and reconnects',()=>{
 const {room,act,poll,reset}=roomAtGate(0,[5,3,1,6]);
 assert.throws(()=>act(0,target(1)),{status:403});
 act(1,target(0));
 const initial=room();
 function choose(strategy){
  reset(initial);
  const own=act(1,pick(strategy));
  assert.deepEqual(own.game.decision.choices,{1:strategy});
  assert.deepEqual(room().event.action,{type:'DEBATE_PICK'});
  reset(room());
  const hidden=[poll(0),poll(2)];
  for(const snapshot of hidden){
   assert.deepEqual(snapshot.game.decision.choices,{});
   assert.deepEqual(snapshot.event.action,{type:'DEBATE_PICK'});
   assert.ok(!JSON.stringify(snapshot).includes('"'+strategy+'"'));
  }
  return hidden;
 }
 assert.deepEqual(choose('persuasion'),choose('attack'));
 assert.throws(()=>act(1,pick('defense')),{status:403});
 assert.throws(()=>act(2,pick('defense')),{status:403});
 assert.throws(()=>act(0,roll(3,3)),{status:422});
 act(0,pick('defense'));
 for(let i=0;i<3;i++)assert.deepEqual(poll(i).game.decision.choices,{1:'attack',0:'defense'});
 assert.throws(()=>act(0,roll(2,2)),{status:403});
 const tied=act(1,roll(6,1));
 assert.equal(tied.game.decision.stage,'tie');
 assert.deepEqual(tied.event.action.dice,[5,3]);
 const request='politics-final-roll',revision=room().revision;
 const won=act(1,roll(6,1),{request});
 assert.deepEqual(act(1,roll(6,1),{request,revision}),won);
 reset(room());
 for(let i=0;i<3;i++){
  const result=poll(i).game;
  assert.equal(result.decision.stage,'result');
  assert.equal(result.decision.winner,0);
  assert.deepEqual(result.decision.dice,[1,6]);
  assert.deepEqual(votes(result),[41,1,0]);
 }
 assert.throws(()=>act(0,proceed),{status:403});
 act(1,proceed);
 for(let i=0;i<3;i++){
  const final=poll(i).game;
  assert.equal(final.winner,0);
  assert.equal(final.phase,'finished');
  assert.deepEqual(campaignHistory(final).at(-1).votes,[41,1,0]);
 }
});

test('Room political lawyer replacement keeps slot and new card private and uses fresh movement dice',()=>{
 const {room,act,poll,reset}=roomAtGate(99,[2,3]);
 const initial=room();
 function exchange(index){
  reset(initial);
  const own=act(1,swap(index)),replacement=own.game.players[1].hand[index];
  assert.deepEqual(own.event.action,swap(index));
  assert.notEqual(replacement,initial.game.players[1].hand[index]);
  reset(room());
  const other=[poll(0),poll(2)];
  for(const snapshot of other){
   assert.deepEqual(snapshot.game.players[1].hand,[null,null]);
   assert.deepEqual(snapshot.event.action,{type:'POLITICAL_SWAP'});
   assert.ok(!JSON.stringify(snapshot).includes(JSON.stringify(replacement)));
  }
  return other;
 }
 assert.deepEqual(exchange(0),exchange(1));
 const moved=act(1,move);
 assert.deepEqual(moved.event.action.dice,[2,3]);
 assert.equal(moved.game.players[1].position,35);
});
