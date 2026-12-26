import test from 'node:test';
import assert from 'node:assert/strict';
import { RoomCore } from '../multiplayer-core.mjs';
import { botTurnAction } from '../web/ability-actions.js';
import { CITY_BY_ID, LAWYERS, SWAN, TRAVEL, actionPlayerId, cardChoice, getVotes, lapIncome, newGame, reduce, travelRoute } from '../web/engine.js';
import { parseCampaign } from '../web/storage.js';
import { collectCampaignNews } from '../web/campaign-news.js';

function campaign(...personas) {
  return newGame({players: personas.map(persona=>({persona,bot:false}))});
}
function drawn(deck,id,personas=['nicholas','lenin','catherine']) {
  const game=campaign(...personas);
  game.phase='decision';
  game.players[0].position=deck==='swan'?4:22;
  game.decision={kind:deck,card:(deck==='swan'?SWAN:TRAVEL).find(card=>card.id===id)};
  return game;
}
function choose(game,value,die) {
  return reduce(game,{type:'CARD_CHOICE',value,die});
}
function restore(game) {
  const restored=parseCampaign(JSON.stringify(game));
  assert(restored,'Could not restore '+game.phase+' '+JSON.stringify(game.decision));
  return restored;
}
function court(id,room=['lenin','nicholas','catherine']) {
  const game=campaign(...room);
  game.phase='decision';game.decision={kind:'lawyer',title:'Юрист',text:''};
  game.players[0].position=2;game.players[1].hand[0]=id;
  return game;
}

test('all three decks have consecutive folios, stable IDs and independent occupied hands',()=>{
  for(const [deck,length] of [[LAWYERS,30],[SWAN,30],[TRAVEL,20]]){
    assert.deepEqual(deck.map(card=>card.number),Array.from({length},(_,i)=>i+1));
    assert.equal(new Set(deck.map(card=>card.id)).size,length);
  }
  let game=campaign('lenin','nicholas','catherine','stalin','elizabeth','brezhnev');
  assert.equal(new Set([...game.decks.lawyer,...game.players.flatMap(player=>player.hand)]).size,30);
  for(let i=0;i<45;i++){
    game.phase='decision';game.decision={kind:'lawyer',title:'Юрист',text:''};
    game.players[0].position=2;
    game=reduce(game,{type:'LAW_SWAP',index:i%2});
    assert.equal(new Set(game.players.flatMap(player=>player.hand)).size,12);
  }
});
test('all 80 cards resolve and save with the same actions used by bots and clients',()=>{
  for(const card of LAWYERS){
    const game=court(card.id);
    game.regions[1]={owner:0,level:'base'};
    game.regions[3]={owner:1,level:'base'};
    game.regions[5]={owner:2,level:'base'};
    let next=restore(reduce(game,{type:'LAW_SUE',index:0,target:1}));
    assert.equal(next.decision.caseResult.cardId,card.id);
    for(let i=0;next.decision.kind==='cardChoice'&&i<4;i++){
      const bot=botTurnAction(next,()=>0.5);assert(bot);
      next=restore(reduce(next,bot));
    }
    assert.equal(next.decision.kind,'end',card.name);
  }
  for(const [name,deck] of [['swan',SWAN],['travel',TRAVEL]]){
    for(const card of deck){
      let game=drawn(name,card.id);
      game.regions[1]={owner:0,level:'base',infrastructure:{1:1}};
      game.regions[3]={owner:1,level:'base'};
      game.regions[5]={owner:0,level:'headquarters'};
      game.players[1].position=18;game.players[2].position=23;
      // Keep the destinations of secondary travel/draw effects fixed.
      game.decks.travel=['industry'];game.decks.swan=['leak','treasury'];
      game=restore(reduce(game,botTurnAction(game,()=>0.8)));
      for(let i=0;['swan','travel','cardChoice'].includes(game.decision?.kind)&&i<16;i++){
        assert.equal(actionPlayerId(game),game.decision.actor??game.current);
        const bot=botTurnAction(game,()=>0.8);assert(bot,card.name);
        game=restore(reduce(game,bot));
      }
      assert.ok(!['swan','travel','cardChoice'].includes(game.decision?.kind),card.name);
    }
  }
});
test('regular retained penalties and optional investments retain their Catherine behavior',()=>{
  let game=drawn('swan','blizzard',['catherine_i','lenin']);
  let result=reduce(game,{type:'SWAN',accept:false});
  assert.equal(getVotes(result,0),2);
  assert.equal(result.players[0].cash,2000);
  assert.equal(result.players[0].swanDebts,undefined);
  result=reduce(game,{type:'SWAN',accept:true});
  assert.equal(result.players[0].cash,2500);
  game=drawn('swan','debates',['catherine_i','lenin']);
  result=reduce(game,{type:'SWAN',accept:true});
  assert.equal(result.players[0].cash,1500);
  assert.equal(getVotes(result,0),2);
  game=drawn('swan','debates',['catherine','lenin']);
  result=reduce(game,{type:'SWAN',accept:true});
  assert.equal(result.players[0].cash,1000);
  assert.equal(getVotes(result,0),4);
  assert.equal(result.players[0].retainedSwan.debates,4);
});
test('retained dice losses survive reload and do not behave as deferred payments',()=>{
  let game=reduce(drawn('swan','fire'),{type:'SWAN',accept:true});
  game=restore(choose(game,'roll',3));
  assert.equal(game.players[0].bonusVotes,-2);
  assert.equal(game.players[0].retainedSwan.fire,-2);
  assert.equal(game.players[0].swanDebts,undefined);
  assert.throws(()=>reduce(game,{type:'SWAN_SETTLE',index:0}));
  game=reduce(drawn('swan','fire',['catherine_i','lenin']),{type:'SWAN',accept:true});
  assert.equal(choose(game,'roll',3).players[0].bonusVotes,2);
  assert.equal(choose(game,'roll',4).players[0].bonusVotes,0);
});
test('free infrastructure honors per-actor counters, protection and Trotsky captures',()=>{
  let game=drawn('swan','development',['trotsky','lenin','kirov']);
  game.regions={3:{owner:1,level:'headquarters',infrastructure:{2:1}},13:{owner:2,level:'base'}};
  game=restore(reduce(game,{type:'SWAN',accept:true}));
  assert.deepEqual(cardChoice(game).map(x=>x.value),['3']);
  assert.throws(()=>choose(game,'13'));
  const finish=restore(choose(game,'3'));
  assert.deepEqual(finish.regions[3],{owner:0,level:'headquarters',rentCollected:0,infrastructure:{2:1}});
  assert.equal(finish.players[0].cash,2000);
});
test('factory boosts a normal lap but never doubles a direct court payout',()=>{
  let game=reduce(drawn('swan','factory',['catherine','lenin']),{type:'SWAN',accept:true});
  assert.equal(lapIncome(restore(game),0),1400);
  game=drawn('travel','ambition',['brezhnev','lenin','nicholas']);
  game.players[0].retainedSwan={factory:1};
  assert.equal(travelRoute(game).income,1700);
  assert.equal(reduce(game,{type:'TRAVEL'}).players[0].cash,3700);
  game=court('court-draw',['brezhnev','lenin','nicholas']);
  game.players[0].retainedSwan={factory:1};
  game=restore(reduce(game,{type:'LAW_SUE',target:1,index:0}));
  assert.deepEqual(game.players.slice(0,2).map(p=>[p.position,p.cash]),[[0,2850],[0,2850]]);
});
test('a chained event saves and deals the second card exactly once',()=>{
  let game=drawn('travel','risk');
  game.decks.swan=['leak','treasury'];
  game=restore(reduce(game,{type:'TRAVEL'}));
  assert.equal(game.players[0].position,32);
  assert.equal(game.decision.card.id,'treasury');
  game=restore(reduce(game,{type:'SWAN',accept:true}));
  assert.equal(game.decision.card.id,'leak');
  game=restore(reduce(game,{type:'SWAN',accept:true}));
  assert.equal(game.decision.kind,'end');
  assert.equal(game.players[0].cash,2000);
});
test('a delegated trip returns the turn and next action to the original campaign order',()=>{
  let game=drawn('swan','assignment',['milyukov','lenin','nicholas']);
  game.players[2].position=23;
  game.decks.travel=['authority'];
  game=restore(reduce(game,{type:'SWAN_PASS',target:2}));
  game=restore(reduce(game,{type:'SWAN',accept:true}));
  assert.equal(actionPlayerId(game),2);
  game=restore(reduce(game,{type:'TRAVEL'}));
  assert.equal(game.players[2].position,24);
  assert.equal(game.players[2].skip,1);
  assert.equal(game.players[0].position,4);
  game=restore(reduce(game,{type:'END_TURN'}));
  assert.equal(game.current,1);
});
test('legacy saved decks gain all newer cards while retaining outstanding held penalties',()=>{
  const old=drawn('swan','blizzard');
  old.decks={swan:['treasury'],travel:['industry']};
  old.players[1].swanDebts=['leak'];
  let game=restore(old);
  assert.equal(game.decks.edition,undefined);
  game=restore(reduce(game,{type:'SWAN',accept:false}));
  assert.equal(game.decks.edition,2);
  assert(game.decks.swan.includes('factory'));
  assert(game.decks.travel.includes('freedom'));
  assert.deepEqual(game.players[0].swanDebts,['blizzard']);
  assert.deepEqual(game.players[1].swanDebts,['leak']);
});
test('online single-die cards ignore submitted die values and do not replay requests',()=>{
  const server=new RoomCore({die:()=>6});
  const a=server.create('A'),b=server.join(a.code,'B'),room=server.get(a.code);
  room.game=reduce(drawn('swan','chance',['nicholas','lenin']),{type:'SWAN',accept:true});
  const input={kind:'action',revision:room.revision,request:'single-die-card',action:{type:'CARD_CHOICE',value:'roll',die:1}};
  assert.throws(()=>server.command(a.code,b.token,input),/другой участник/);
  const result=server.command(a.code,a.token,input);
  assert.equal(result.game.players[0].bonusVotes,1);
  assert.equal(result.event.action.die,6);
  const retried=server.command(a.code,a.token,input);
  assert.equal(retried.game.players[0].bonusVotes,1);
});
test('public server snapshots can preview ordinary card and city decisions without hidden decks',()=>{
  const server=new RoomCore();
  const host=server.create('A'),guest=server.join(host.code,'B'),room=server.get(host.code);
  const visible=()=>server.poll(host.code,host.token,-1).game;
  room.game=drawn('swan','blizzard',['catherine_i','lenin']);
  const projected=visible();
  assert.equal(projected.decks,undefined);
  assert(projected.players[1].hand.every(id=>id===null));
  const income=reduce(projected,{type:'SWAN',accept:true}),votes=reduce(projected,{type:'SWAN',accept:false});
  assert.equal(income.players[0].cash,2500);assert.equal(getVotes(votes,0),2);
  room.game=drawn('swan','debates',['catherine_i','lenin']);
  assert.equal(reduce(visible(),{type:'SWAN',accept:true}).players[0].cash,1500);
  room.game=campaign('nicholas','lenin');
  Object.assign(room.game,{phase:'decision',decision:{kind:'city',position:5}});
  room.game.players[0].position=5;
  const purchase=reduce(visible(),{type:'BUY'});
  assert.equal(purchase.players[0].cash,1500);
  room.game={...purchase,decision:{kind:'owncity',position:5},decks:{edition:2,lawyer:[],swan:[],travel:[]}};
  assert.equal(reduce(visible(),{type:'HQ',position:5}).players[0].cash,1250);
  assert.equal(server.poll(host.code,guest.token,-1).game.players[0].hand[0],null);
});

test('closing a headquarters through Sabotage emits no false construction report',()=>{
  let game=drawn('swan','sabotage');
  game.regions[5]={owner:0,level:'headquarters'};
  game=reduce(game,{type:'SWAN',accept:true});
  const action={type:'CARD_CHOICE',value:'5'},downgraded=reduce(game,action);
  assert.equal(downgraded.regions[5].level,'base');
  assert.deepEqual(collectCampaignNews(game,downgraded,action),[]);
  let bonus=drawn('swan','hq-boom');
  bonus.regions[5]={owner:0,level:'base'};
  bonus=reduce(bonus,{type:'SWAN',accept:true});
  const reports=collectCampaignNews(bonus,reduce(bonus,action),action);
  assert.equal(reports.length,1);
  assert.equal(reports[0].kind,'hq');
});
