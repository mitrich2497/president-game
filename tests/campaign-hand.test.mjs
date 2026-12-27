import test from 'node:test';
import assert from 'node:assert/strict';
import {LAWYERS,newGame,reduce} from '../web/engine.js';
import {campaignHand,lawyerBadge,lawyerOutcome} from '../web/campaign-hand.js';
import {campaignCardCount,lawyerCards,lawyerSwapContent,lawyerSwapResultContent,lawsuitPanel} from '../web/deck-ui.js';

function lawyerTurn(count=4){
 const players=['khrushchev','kerensky','stalin','catherine'].slice(0,count).map(persona=>({persona,bot:false}));
 return reduce(newGame({players}),{type:'ROLL',dice:[1,1]});
}

test('Defendant selection and back navigation expose public stats, never an opponent’s hand',()=>{
 const s=lawyerTurn();
 Object.assign(s.players[1],{name:'Имя <кандидата>',cash:2800,bonusVotes:19});
 const before=structuredClone(s);
 const first=lawsuitPanel(s);
 assert.equal(first.body.match(/data-action="sueTarget"/g).length,3);
 assert.match(first.body,/Имя &lt;кандидата&gt;/);
 assert.match(first.body,/19%/);
 assert.match(first.body,/2,8 млрд ₽/);
 assert.doesNotMatch(first.body,/sueCard/);
 assert.equal(lawsuitPanel(s,0),null);
 const cards=lawsuitPanel(s,1);
 assert.match(cards.body,/data-action="sue"/);
 for(const i of [0,1])assert.ok(cards.body.includes(`data-action="sueCard" data-index="${i}" data-target="1"`));
 assert.equal(cards.body.match(/back-lawyer.webp/g).length,2);
 assert.deepEqual(lawsuitPanel(s),first);
 assert.deepEqual(s,before);
 Object.defineProperty(s.players[1],'hand',{get(){throw Error('Read private cards');}});
 assert.deepEqual(lawsuitPanel(s),first);
 assert.deepEqual(lawsuitPanel(s,1),cards);
});

test('Forced defendants skip the roster and a second lawsuit excludes the previous target',()=>{
 const single=lawyerTurn(2);
 assert.doesNotMatch(lawsuitPanel(single).body,/sueTarget|data-action="sue"|из 2/);
 const s=lawyerTurn();
 for(const kind of ['courtAccusation','reaction']){
  s.decision={kind,actor:1,target:0};
  assert.equal(lawsuitPanel(s,2),null);
  const {body}=lawsuitPanel(s);
  assert.match(body,/data-action="sueCard" data-index="1" data-target="0"/);
  assert.doesNotMatch(body,/sueTarget|data-action="sue"|из 2/);
 }
 s.decision={kind:'lawyerSecond',accused:[1]};
 assert.equal(lawsuitPanel(s,1),null);
 assert.equal(lawsuitPanel(s).body.match(/data-action="sueTarget"/g).length,2);
 s.decision={kind:'end'};
 assert.equal(lawsuitPanel(s),null);
});

test('The defendant sees a signed, written verdict on every lawyer card',()=>{
 const loss=[1,2,3,4,5,6,7,8,9,10,22,24,28,29],draw=[23,25,27];
 for(const c of LAWYERS){
  const tone=loss.includes(c.number)?'loss':draw.includes(c.number)?'draw':'win';
  assert.equal(lawyerOutcome(c),tone,c.name);
  const badge=lawyerBadge(c);
  assert.match(badge,new RegExp('ch-'+tone));
  assert.ok(badge.includes(({loss:'Против вас',draw:'Нейтрально',win:'В вашу пользу'})[tone]));
 }
 assert.equal(lawyerBadge(null),'');
 assert.equal(lawyerBadge({id:'hidden'}),'');
});

test('A hand contains the viewer’s two lawyer cards, retained results, debts and extra personalities',()=>{
 const s=newGame({human:'kolchak'});
 Object.assign(s.players[0],{hand:['false-votes','evidence'],swanDebts:['blizzard'],retainedSwan:{success:2,fire:-2,factory:2},extraPersonas:['anna']});
 const before=structuredClone(s),{cards}=campaignHand(s);
 assert.deepEqual(s,before);
 assert.equal(cards.length,campaignCardCount(s.players[0]));
 assert.deepEqual(cards.map(entry=>entry.id),['false-votes','evidence','blizzard','success','fire','factory','anna']);
 assert.deepEqual(cards.filter(entry=>entry.value!==undefined).map(entry=>entry.value),[2,-2,2]);
 assert.equal(cards[6].card.name,'Анна Иоанновна');
 s.current=1;
 assert.equal(campaignHand(s).persona,'kolchak');
 assert.equal(campaignHand(s).cards[2].canPay,false);
});

test('Remote, bot and masked cards never contribute private labels or art',()=>{
 const s=newGame({mode:'manual'});
 s.players[0].hand=['false-votes','evidence'];
 s.players[1].hand=['fair','clean'];
 s.network={connected:true,viewer:1};
 assert.deepEqual(campaignHand(s).cards.map(c=>c.id),['fair','clean']);
 for(const viewer of [null,undefined,-1,3]){
  s.network.viewer=viewer;
  assert.equal(campaignHand(s),null);
 }
 s.network.viewer=1;
 s.players[1].hand=[null,null];
 assert.deepEqual(campaignHand(s).cards,[]);
 s.players[1].bot=true;
 assert.equal(campaignHand(s),null);
 assert.doesNotMatch(lawyerCards(s.players[0],'sue'),/ch-verdict|Фальшивые|lawyer-01/);
 assert.doesNotMatch(lawyerSwapContent(s),/ch-verdict|Фальшивые|lawyer-01/);
 s.network.viewer=0;
 assert.match(lawyerSwapContent(s),/ch-loss/);
 assert.match(lawyerSwapContent(s),/ch-win/);
 assert.match(lawyerSwapResultContent(LAWYERS[22]),/ch-draw/);
});

test('Late payments retain the engine index, cost, funds and turn restrictions',()=>{
 const s=newGame({mode:'manual'});
 s.network={viewer:0,connected:true};
 s.players[0].swanDebts=['blizzard','leak'];
 const debts=()=>campaignHand(s).cards.filter(c=>c.debt!==undefined);
 assert.deepEqual(debts().map(c=>c.debt),[0,1]);
 assert.ok(debts().every(c=>c.canPay));
 s.players[0].cash=500;
 assert.deepEqual(debts().map(c=>c.canPay),[false,true]);
 s.network.connected=false;
 assert.ok(debts().every(c=>!c.canPay));
 s.network.connected=true;
 s.phase='decision';
 s.decision={kind:'lawyer'};
 assert.ok(debts().every(c=>!c.canPay));
 s.decision={kind:'end'};
 const after=reduce(s,{type:'SWAN_SETTLE',index:debts()[1].debt});
 assert.deepEqual(after.players[0].swanDebts,['blizzard']);
 assert.equal(after.players[0].cash,0);
 assert.equal(campaignHand(after).cards.at(-1).canPay,false);
});
