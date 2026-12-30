import test from 'node:test';
import assert from 'node:assert/strict';
import {getVotes,newGame,reduce} from '../web/engine.js';
import {renderScreen} from '../web/view.js';

const roll={type:'ROLL',dice:[2,3]};
const route=/class="maneuver-board-overlay"/;
const court=/class="court-choice"/;
const maneuver=/class="maneuver-panel"/;
const offer=/class="city-offer"/;
const render=(state,ui={})=>renderScreen(state,state.players[state.current].position,1,false,null,ui);

function detained(persona='kolchak',cash=2300){
 const game=newGame({players:[{persona,bot:false},{persona:'nicholas',bot:false}]});
 game.phase='jailed';
 Object.assign(game.players[0],{cash,position:12,jail:3});
 return game;
}

function button(html,action){
 const tag=html.match(new RegExp('<button[^>]*data-action="'+action+'"[^>]*>'))?.[0];
 assert.ok(tag,'Missing '+action+' button');
 return tag;
}

test('Kolchak pays to leave court, previews both destinations and can open a campaign',()=>{
 const jailed=detained();
 const courtPage=render(jailed);
 assert.match(courtPage,court);
 assert.match(courtPage,/0 из 3 ходов/);
 assert.doesNotMatch(button(courtPage,'jailPay'),/disabled/);
 const expanded=render(jailed,{boardExpanded:true});
 assert.match(expanded,/<svg class="board-svg"/);
 assert.match(expanded,/data-action="expandBoard" aria-label="Вернуться к партии"/);
 assert.doesNotMatch(expanded,court);

 const released=reduce(jailed,{type:'JAIL_PAY'});
 assert.equal(released.phase,'ready');
 assert.equal(released.players[0].cash,2050);
 assert.doesNotMatch(render(released),court);

 const choice=reduce(released,roll);
 const choicePage=render(choice);
 assert.match(choicePage,maneuver);
 assert.match(choicePage,route);
 assert.match(choicePage,/data-action="kolchakNormal"[^>]*>[\s\S]*?5 шагов<\/span>\s*<strong>Калининград<\/strong>/);
 assert.match(choicePage,/data-action="kolchakDouble"[^>]*>[\s\S]*?10 шагов<\/span>\s*<strong>Командировка<\/strong>/);

 const travel=reduce(choice,{type:'KOLCHAK_MOVE',double:true});
 assert.equal(travel.players[0].position,22);
 assert.equal(travel.decision.kind,'travel');
 assert.doesNotMatch(render(travel),route);

 const city=reduce(choice,{type:'KOLCHAK_MOVE',double:false});
 assert.equal(city.players[0].position,17);
 const contract=render(city);
 assert.match(contract,offer);
 assert.match(contract,/<h1>Калининград<\/h1>/);
 assert.match(contract,/500 млн ₽/);
 assert.doesNotMatch(contract,route);
 assert.doesNotMatch(button(contract,'buy'),/disabled/);

 const bought=reduce(city,{type:'BUY'});
 assert.deepEqual(bought.regions[17],{owner:0,level:'base',rentCollected:0});
 assert.equal(bought.players[0].cash,1550);
 assert.equal(getVotes(bought,0),getVotes(city,0)+1);
 assert.doesNotMatch(render(bought),offer);
});

test('the three decisions respect turn control and the cost of each purchase',()=>{
 const jailed=detained('kolchak',249);
 assert.match(render(jailed),/Бюджет<\/span> <b>249 млн ₽/);
 assert.match(render(jailed),/Не хватает 1 млн ₽/);
 const lastAttempt=detained('kolchak',250);
 lastAttempt.players[0].jail=1;
 assert.match(render(lastAttempt),/Без дубля движение в следующий ход/);
 assert.match(render(lastAttempt),/Останется 0 млн ₽/);
 assert.match(button(render(jailed),'jailPay'),/disabled/);
 assert.doesNotMatch(button(render(jailed),'jailTry'),/disabled/);
 const lenin=detained('lenin',0);
 assert.doesNotMatch(button(render(lenin),'leninContinue'),/disabled/);
 assert.equal(reduce(lenin,{type:'LENIN_CONTINUE'}).players[0].cash,0);

 const otherViewer={viewer:1,connected:true};
 const before=detained('kolchak',749);
 const released=reduce(before,{type:'JAIL_PAY'});
 const choice=reduce(released,roll);
 const city=reduce(choice,{type:'KOLCHAK_MOVE',double:false});
 for(const [state,actions] of [[before,['jailPay','jailTry','jailWait']],[choice,['kolchakNormal','kolchakDouble']],[city,['buy','end']]]){
  const readOnly=render({...state,network:otherViewer});
  for(const action of actions)assert.match(button(readOnly,action),/disabled/);
 }
 assert.match(button(render(city),'buy'),/disabled/);
 assert.doesNotMatch(button(render(city),'end'),/disabled/);
});
