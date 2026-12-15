import test from 'node:test';
import assert from 'node:assert/strict';
import { RoomCore } from '../multiplayer-core.mjs';
import { botTurnAction } from '../web/ability-actions.js';
import { SWAN, actionPlayerId, cardChoice, newGame, reduce, travelRoute } from '../web/engine.js';
import { parseCampaign } from '../web/storage.js';

const originalLawyerHand = ['false-votes', 'fair'];
const otherLawyerHand = ['false-report', 'press-scandal'];
const replacement = 'clean';
const trip = {type:'TRAVEL'};

function setUpTrip({bot=false,personas=['nicholas','kerensky'],first=0,travel='justice'}={}) {
  const game=newGame({players:personas.map((persona,index)=>({persona,bot:bot&&index===first}))});
  game.current=first;
  game.players[first].position=19;
  game.players[first].hand=[...originalLawyerHand];
  game.players[first===0?1:0].hand=[...otherLawyerHand];
  game.decks.travel=['industry',travel];
  game.decks.lawyer=[replacement];
  return game;
}

function restore(game) {
  const saved=parseCampaign(JSON.stringify(game));
  assert(saved,'campaign did not restore');
  return saved;
}

function rollIntoTravel(game) {
  return reduce(game,{type:'ROLL',dice:[1,2]});
}

function choose(value) {
  return {type:'CARD_CHOICE',value};
}

test('a roll reveals Justice on the travel square and waits for route confirmation',()=>{
  const arrival=rollIntoTravel(setUpTrip());
  assert.equal(arrival.decision.kind,'travel');
  assert.equal(arrival.decision.card.id,'justice');
  assert.equal(arrival.decision.card.number,20);
  assert.equal(arrival.players[0].position,22);
  assert.equal(arrival.players[0].cash,2000);
  assert.deepEqual(arrival.transition.path,[20,21,22]);
  assert.deepEqual(arrival.players[0].hand,originalLawyerHand);
  assert.deepEqual(arrival.decks.travel,['industry']);
  const saved=restore(arrival);
  const route=travelRoute(saved);
  assert.deepEqual([route.from,route.to,route.steps,route.startPasses,route.income],[22,12,38,1,1000]);
  assert.deepEqual(restore(saved).decision,saved.decision);
  assert.throws(()=>reduce(saved,choose('0')),/Нет открытого решения карты/);
  assert.throws(()=>reduce(saved,{type:'END_TURN'}),/Сначала выполните карту/);
});

test('Justice arrives at court without detention and offers exactly one optional private Lawyer swap',()=>{
  const arrival=rollIntoTravel(setUpTrip());
  const travel=reduce(arrival,trip);
  assert.equal(travel.transition.from,22);
  assert.equal(travel.transition.to,12);
  assert.equal(travel.players[0].position,12);
  assert.equal(travel.players[0].cash,3000);
  assert.equal(travel.players[0].jail,0);
  assert.equal(travel.players[0].skip,0);
  assert.equal(travel.decision.kind,'cardChoice');
  assert.equal(travel.decision.purpose,'swap');
  assert.equal(travel.decision.deck,'travel');
  assert.match(travel.decision.prompt,/из двух своих карт «Юрист»/);
  assert.deepEqual(travel.players[0].hand,originalLawyerHand);
  const saved=restore(travel);
  assert.deepEqual(cardChoice(saved).map(option=>option.value),['0','1','continue']);
  assert.throws(()=>reduce(saved,trip),/Нет карты командировки/);
  assert.throws(()=>reduce(saved,{type:'END_TURN'}),/Сначала выполните карту/);
  assert.throws(()=>reduce(saved,choose('2')),/Выберите доступный вариант/);
  for(const [index,expected] of [['0',[replacement,'fair']],['1',['false-votes',replacement]],['continue',originalLawyerHand]]){
    const next=restore(reduce(saved,choose(index)));
    assert.equal(next.decision.kind,'end');
    assert.equal(next.players[0].position,12);
    assert.deepEqual(next.players[0].hand,expected);
    assert.deepEqual(next.players[1].hand,otherLawyerHand);
    assert.equal(next.players[0].jail,0);
    assert.throws(()=>reduce(next,choose(index)),/Нет открытого решения карты/);
    assert.equal(reduce(next,{type:'END_TURN'}).current,1);
  }
  // Kerensky can react to a swap on the Lawyer square. The travel card uses a court visit.
  assert.equal(reduce(saved,choose('0')).decision.kind,'end');
});

test('restored Justice decisions must be on the judicial square with the acting candidate free',()=>{
  const travel=reduce(rollIntoTravel(setUpTrip()),trip);
  const wrongSquare=structuredClone(travel);
  wrongSquare.players[0].position=22;
  assert.equal(parseCampaign(JSON.stringify(wrongSquare)),null);
  const detained=structuredClone(travel);
  detained.players[0].jail=3;
  assert.equal(parseCampaign(JSON.stringify(detained)),null);
});

test('bots draw the travel card, follow its route and choose only a single Lawyer swap',()=>{
  const game=setUpTrip({bot:true,first:1,personas:['kerensky','nicholas']});
  const arrival=rollIntoTravel(game);
  assert.equal(arrival.players[1].position,22);
  assert.deepEqual(botTurnAction(arrival,()=>0),trip);
  const travel=reduce(arrival,botTurnAction(arrival,()=>0));
  assert.equal(travel.players[1].position,12);
  const decision=botTurnAction(travel,()=>0);
  assert.deepEqual(decision,choose('0'));
  const after=reduce(travel,decision);
  assert.deepEqual(after.players[1].hand,[replacement,'fair']);
  assert.deepEqual(after.players[0].hand,otherLawyerHand);
  assert.equal(botTurnAction(after,()=>0).type,'END_TURN');
});

test('Milyukov transfers a travel draw without taking over the recipient’s selection',()=>{
  let game=setUpTrip({personas:['milyukov','lenin','kerensky']});
  game.players[0].position=4;
  game.players[2].position=22;
  game.players[2].hand=['baseless-claim','empty-claims'];
  game.phase='decision';
  game.decision={kind:'swan',card:SWAN.find(card=>card.id==='assignment')};
  game=restore(reduce(reduce(game,{type:'SWAN_PASS',target:2}),{type:'SWAN',accept:true}));
  assert.equal(game.decision.kind,'travel');
  assert.equal(game.decision.card.id,'justice');
  assert.equal(actionPlayerId(game),2);
  assert.equal(game.players[2].position,22);
  game=restore(reduce(game,trip));
  assert.equal(game.players[2].position,12);
  assert.equal(actionPlayerId(game),2);
  game=restore(reduce(game,choose('1')));
  assert.deepEqual(game.players[2].hand,['baseless-claim',replacement]);
  assert.deepEqual(game.players[0].hand,originalLawyerHand);
  assert.equal(game.players[0].position,4);
  assert.equal(reduce(game,{type:'END_TURN'}).current,1);
});

test('Suspicion uses its distinct judicial effect and keeps Lenin’s immunity',()=>{
  for(const persona of ['nicholas','lenin']){
    const arrived=rollIntoTravel(setUpTrip({travel:'suspicion',personas:[persona,'kerensky']}));
    assert.equal(arrived.decision.card.id,'suspicion');
    assert.equal(arrived.players[0].position,22);
    const visited=restore(reduce(arrived,trip));
    assert.equal(visited.players[0].position,12);
    assert.equal(visited.players[0].jail,0);
    assert.equal(visited.players[0].skip,persona==='lenin'?0:1);
    assert.equal(visited.decision.kind,'end');
  }
});

test('online only the acting player can confirm each stage and see the replacement Lawyer card',()=>{
  const dice=[1,2];
  const server=new RoomCore({die:()=>dice.shift()});
  const host=server.create('Первый'), guest=server.join(host.code,'Второй'), code=host.code;
  server.get(code).game=setUpTrip();
  const poll=person=>server.poll(code,person.token,-1);
  const command=(person,action,request)=>server.command(code,person.token,{kind:'action',action,request,revision:server.get(code).revision});
  let answer=command(host,{type:'ROLL'},'justice-roll');
  assert.equal(answer.game.decision.card.id,'justice');
  assert.equal(answer.game.players[0].position,22);
  assert.equal(poll(guest).game.players[0].position,22);
  assert.throws(()=>command(guest,trip,'illegal-travel'),/другой участник/);
  answer=command(host,trip,'justice-travel');
  assert.equal(answer.game.players[0].position,12);
  assert.deepEqual(poll(host).game.players[0].hand,originalLawyerHand);
  const guestDecision=poll(guest).game;
  assert.deepEqual(guestDecision.players[0].hand,[null,null]);
  assert.deepEqual(cardChoice(guestDecision).map(option=>option.value),['0','1','continue']);
  assert.equal(guestDecision.decks,undefined);
  assert.throws(()=>command(guest,choose('1'),'illegal-lawyer-swap'),/другой участник/);
  const swap={kind:'action',action:choose('1'),revision:answer.revision,request:'justice-lawyer-swap'};
  answer=server.command(code,host.token,swap);
  assert.deepEqual(answer.game.players[0].hand,['false-votes',replacement]);
  assert.deepEqual(poll(guest).game.players[0].hand,[null,null]);
  assert.equal(answer.event.court,null);
  assert(!JSON.stringify(poll(guest)).includes(replacement));
  assert.equal(server.command(code,host.token,swap).revision,answer.revision);
  assert.deepEqual(poll(host).game.players[0].hand,['false-votes',replacement]);
});
