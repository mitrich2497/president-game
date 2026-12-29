import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,winningCitySales,getVotes,cityVotes,voteTarget} from '../web/engine.js';
import {botTurnAction} from '../web/ability-actions.js';
import {officeAdvice} from '../web/office-advice.js';
import {ruleSearchResults,rulesContent} from '../web/rulebook.js';
import {collectCampaignNews} from '../web/campaign-news.js';

function toBuyer(price){
 const s=newGame();
 s.regions[19]={owner:0,level:'base',rentCollected:500};
 const sent=reduce(s,{type:'CITY_OFFER',position:19,buyer:1,price});
 return reduce(reduce(sent,{type:'ROLL',dice:[1,2]}),{type:'END_TURN'});
}
test('Письмо боту предшествует броску. Покупка укладывается в бюджет, в ленте нет ложного перехвата',()=>{
 const s=toBuyer(450),a=botTurnAction(s);
 assert.deepEqual(a,{type:'CITY_REPLY',id:1,accept:true});
 const next=reduce(s,a);
 assert.deepEqual(collectCampaignNews(s,next,a),[]);
 assert.equal(next.players[1].cash,1550);
 assert.equal(next.regions[19].owner,1);
 assert.equal(next.regions[19].rentCollected,0);
 assert.equal(botTurnAction(next).type,'ROLL');
});
test('Бот отказывается от недоступного и проигрышного предложения и может доплатить за победу по голосам',()=>{
 const s=toBuyer(1500);
 assert.equal(botTurnAction(s).accept,false);
 s.players[1].bonusVotes=voteTarget(s)-cityVotes(s,19,1);
 assert.equal(getVotes(s,1)<voteTarget(s),true);
 assert.equal(botTurnAction(s).accept,true);
 assert.equal(reduce(s,botTurnAction(s)).winner,1);
 s.players[1].cash=1499.5;
 assert.equal(botTurnAction(s).accept,false);
 s.players[1].cash=1500;
 s.players[0].cash=13500;
 assert.equal(botTurnAction(s).accept,false);
});
test('Совет по выкупу срабатывает на точной сумме и учитывает занятость городов',()=>{
 const s=newGame({players:[{persona:'nicholas',bot:true},{persona:'catherine',bot:false}]});
 s.regions={
  1:{owner:0,level:'base',rentCollected:1500,infrastructure:{1:1}},
  5:{owner:0,level:'base',rentCollected:500},
  19:{owner:0,level:'headquarters',rentCollected:600},
  45:{owner:1,level:'headquarters',rentCollected:4000}
 };
 s.players[0].cash=14449.5;
 assert.deepEqual(winningCitySales(s),[]);
 assert.notEqual(officeAdvice(s,0).action,'deals');
 s.players[0].cash=14450;
 const original=structuredClone(s);
 assert.deepEqual(winningCitySales(s),[19,5]);
 const note=officeAdvice(s,0);
 assert.equal(note.action,'deals');
 assert.equal(note.target,19);
 assert.equal(note.rows[1][1],'15 млрд ₽');
 assert.deepEqual(s,original);
 assert.notEqual(officeAdvice(s,1).action,'deals');
 const sent=reduce(s,{type:'CITY_OFFER',buyer:1,position:5,price:200});
 assert.deepEqual(winningCitySales(sent),[]);
 const first=reduce(s,botTurnAction(s));
 assert.equal(officeAdvice(first,0).target,5);
 assert.equal(reduce(first,botTurnAction(first)).winner,0);
});
test('Правила сделки доступны из поиска',()=>{
 const page=ruleSearchResults('Сделки').find(item=>item.chapter==='cities');
 assert.ok(page);
 const html=rulesContent(page.chapter,{page:page.page});
 assert.match(html,/500 → 250 млн ₽/);
 assert.match(html,/В долг купить нельзя/);
});
