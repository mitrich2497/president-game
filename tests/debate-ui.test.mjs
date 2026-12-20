import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,scenario} from '../web/engine.js';
import {debateScreen} from '../web/debate-ui.js';
import {airportModeButton,airportModeContent} from '../web/airport-mode.js';
import {roomScreen} from '../web/multiplayer-ui.js';
import {lawyerSwapContent,receivedLawyerCard} from '../web/deck-ui.js';
import {rulesContent,ruleSearchResults} from '../web/rulebook.js';

const pick=(s,strategy)=>reduce(s,{type:'DEBATE_PICK',strategy});
const online=(s,viewer)=>({...s,network:{viewer,connected:true}});

test('Lobby displays the saved wheel to everyone, but only the host can change it',()=>{
 const room={code:'TEST',host:0,airportMode:'political',members:['catherine','kolchak'].map((persona,id)=>({id,persona,name:persona,connected:true}))};
 const guest=roomScreen({...room,you:1});
 assert.match(guest,/data-mode="political">С дебатами/);
 assert.doesNotMatch(guest,/data-action="airportMode"/);
 assert.match(roomScreen({...room,you:0}),/data-action="airportMode" data-mode="political"/);
 assert.match(roomScreen({...room,you:1,airportMode:undefined}),/data-mode="classic">Классика/);
});

test('Mode picker offers a separate practice duel only in local setup',()=>{
 assert.match(airportModeButton(),/data-mode="classic"/);
 assert.match(airportModeContent('political',false),/data-mode="political" aria-pressed="true"/);
 assert.match(airportModeContent('classic',false),/data-action="tryDebate"/);
 assert.doesNotMatch(airportModeContent('classic',true),/data-action="tryDebate"/);
 assert.ok(ruleSearchResults('дебаты').some(r=>r.chapter==='airport'&&r.page===4));
 assert.match(rulesContent('airport',{page:4}),/Четыре события по 25%/);
});

test('Passing a device hides both the previous strategy and the next person’s hand controls',()=>{
 const first=scenario('debate');
 const a=pick(first,'attack'),b=pick(first,'defense');
 const veil=debateScreen(a,{choice:'attack',handoff:true});
 assert.match(veil,/data-action="debateHandoff"/);
 assert.doesNotMatch(veil,/data-action="debateMenu"|data-strategy|data-action="debateConfirm"/);
 assert.equal(veil,debateScreen(b,{choice:'defense',handoff:true}));
 assert.equal(debateScreen(a),debateScreen(b));
 assert.equal(debateScreen(online(a,1)),debateScreen(online(b,1)));
 assert.doesNotMatch(debateScreen(online(a,0)),/data-strategy/);
 assert.match(debateScreen(online(a,1)),/data-action="debateSelect"/);
});

test('Both scores reflect the resolved dice. A tie offers only a reroll and only to the initiator',()=>{
 const start=scenario('debate');
 const reveal=pick(pick(start,'defense'),'attack');
 const tie=reduce(reveal,{type:'DEBATE_ROLL',dice:[2,4]});
 const result=reduce(tie,{type:'DEBATE_ROLL',dice:[4,5]});
 assert.match(debateScreen(tie),/Бросить снова/);
 assert.doesNotMatch(debateScreen(tie),/data-action="debateContinue"/);
 assert.doesNotMatch(debateScreen(online(tie,1)),/data-action="debateRoll"/);
 for(const id of [0,1]){
  const html=debateScreen(online(result,id));
  assert.match(html,/Счёт 6 к 5/);
  assert.match(html,/На кубике 4/);
  assert.match(html,/На кубике 5/);
  assert.match(html,/<strong>8%<\/strong>/);
  assert.match(html,/<strong>3%<\/strong>/);
  assert.match(html,id===0?/Вы выиграли/:/Вы проиграли/);
  assert.equal(html.includes('data-action="debateContinue"'),id===0);
 }
 assert.match(debateScreen(result,{trial:true}),/К выбору кандидата/);
});

test('A political lawyer exchange is optional. Only the owner sees the replacement',()=>{
 const s=newGame({mode:'manual',airportMode:'political'});
 Object.assign(s.players[0],{position:6,airportPending:true});s.phase='airport';
 const offer=reduce(s,{type:'AIRPORT',value:12});
 const html=lawyerSwapContent(offer);
 assert.match(html,/data-action="politicalPass"/);
 assert.doesNotMatch(html,/data-action="end"/);
 assert.doesNotMatch(lawyerSwapContent(online(offer,1)),/data-action="swapCard"/);
 const action={type:'POLITICAL_SWAP',index:0};
 const done=reduce(offer,action);
 assert.equal(receivedLawyerCard(online(offer,1),online(done,1),action),null);
 assert.equal(receivedLawyerCard(offer,done,action).id,done.players[0].hand[0]);
});
