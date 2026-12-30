import test from 'node:test';
import assert from 'node:assert/strict';
import {getVotes,newGame,reduce,scenario} from '../web/engine.js';
import {turnBrief} from '../web/turn-brief.js';
import {infrastructurePanel} from '../web/infrastructure-ui.js';
import {lawyerSwapContent} from '../web/deck-ui.js';
import {cityDetails,renderScreen} from '../web/view.js';
import {courtChoicePanel,courtHelp} from '../web/court-choice.js';

test('Infrastructure pages have independent selections and name the city on the command',()=>{
 const game=scenario('infrastructure');
 const moscow=infrastructurePanel(game,'place',1);
 assert.match(moscow,/Разместить в Москве/);
 assert.match(moscow,/data-action="infraPage" data-mode="place" data-page="1"/);
 const second=infrastructurePanel(game,'place',null,null,1);
 assert.match(second,/Омск/);
 assert.doesNotMatch(second,/Москва|Москве|data-city-command/);
 assert.match(second,/class="dl-gold dl-place" disabled/);
 const omsk=infrastructurePanel(game,'place',19);
 assert.match(omsk,/Разместить в Омске/);
 assert.match(omsk,/data-action="infraPlace" data-position="19" data-city-command="true"/);
 assert.doesNotMatch(omsk,/Москва|Москве/);
});

test('The Justice exchange requires a deliberate choice on the board and in the dialog',()=>{
 const start=newGame({mode:'manual'});
 Object.assign(start.players[0],{position:19,hand:['false-votes','clean']});
 start.decks.travel=['justice'];
 const swap=reduce(reduce(start,{type:'ROLL',dice:[1,2]}),{type:'TRAVEL'});
 const dialog=lawyerSwapContent(swap);
 assert.equal(dialog.match(/data-action="chooseLawyer"[^>]*aria-pressed="false"/g)?.length,2);
 assert.equal(dialog.match(/hidden disabled data-confirm-slot="[01]"/g)?.length,2);
 assert.match(dialog,/data-action="cardChoice" data-value="continue">Оставить обе карты/);
 assert.match(dialog,/Взамен выпадет случайная карта/);
 const panel=renderScreen(swap,12,1,false,null).split('<aside class="order exchange"').at(-1);
 assert.doesNotMatch(panel,/data-action="chooseLawyer"[^>]*aria-pressed="true"/);
 assert.match(panel,/data-action="cardChoice"[^>]*disabled/);
 const chosen=turnBrief(swap,{icon:()=>'',choice:0});
 assert.match(chosen,/aria-label="Заменить «Фальшивые голоса»"[^>]*data-value="0"/);
 assert.match(chosen,/class="compact-choice">Обмен на случайную карту/);
 assert.match(chosen,/class="compact-choice" aria-hidden="true">Заменить</);
 assert.equal(chosen.match(/class="brief-card-description"/g)?.length,2);
 const kept=reduce(swap,{type:'CARD_CHOICE',value:'continue'});
 assert.deepEqual(kept.players[0].hand,start.players[0].hand);
});

test('Court help is attached to the whole heading and describes the active exit rule',()=>{
 const s=newGame({mode:'manual'});s.phase='jailed';
 Object.assign(s.players[0],{position:12,jail:3,persona:'kolchak'});
 const panel=courtChoicePanel(s);
 assert.match(panel,/button[^>]*class="court-choice-scene"[^>]*data-action="courtHelp"[\s\S]*Судебное следствие[\s\S]*Правила<\/span>\s*<\/button>/);
 assert.match(panel,/После оплаты можно сразу бросить кубики/);
 assert.match(courtHelp(s),/250 млн ₽/);
 s.players[0].persona='lenin';
 assert.match(courtHelp(s),/бесплатно/);
 assert.doesNotMatch(courtChoicePanel(s),/После оплаты/);
});

test('The city report distinguishes current fees from the next build and actual receipts',()=>{
 const game=newGame({players:['nicholas','lenin'].map(persona=>({persona,bot:false}))});
 game.regions[19]={owner:0,level:'base',rentCollected:500,infrastructure:{}};
 const plain=()=>cityDetails(game,19).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
 const report=plain();
 assert.match(report,/За остановки получено 500 млн ₽/);
 assert.match(report,/Голоса города 1% За остановку 250 млн ₽ Цена кампании/);
 assert.doesNotMatch(report,/Построить штаб/);
 game.phase='decision';game.decision={kind:'owncity'};game.players[0].position=19;
 const plan=plain();
 assert.match(plan,/Голоса города 1% 3% За остановку 250 млн ₽ 500 млн ₽/);
 assert.match(plan,/После постройки 1,75 млрд ₽ 3% Построить штаб/);
 assert.equal(game.regions[19].level,'base');
 assert.equal(game.players[0].cash,2000);
});

function development(position=19,level='base',persona='kolchak'){
 const game=newGame({human:persona});
 game.phase='decision';
 game.decision={kind:'owncity',position};
 Object.assign(game.players[0],{position,cash:100});
 game.regions[position]={owner:0,level,rentCollected:0};
 return game;
}
const brief=game=>turnBrief(game,{icon:()=>''});
const plain=markup=>markup.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');

test('an unaffordable headquarters states the exact gap and never enables construction',()=>{
 const game=development();
 assert.match(plain(brief(game)),/Штаб · 250 млн ₽ Не хватает 150 млн ₽/);
 assert.doesNotMatch(brief(game),/data-action="buildHQ"/);
 assert.match(cityDetails(game,19),/Не хватает 150 млн ₽\.[\s\S]*data-action="buildHQ"[^>]*disabled/);
 game.regions[19].infrastructure={1:1};
 for(const html of [brief(game),cityDetails(game,19)])assert.doesNotMatch(html,/Не хватает/);
 assert.match(cityDetails(game,19),/Сначала уберите чужие объекты/);
 delete game.regions[19].infrastructure;
 game.players[0].cash=250;
 assert.match(brief(game),/data-action="buildHQ"/);
 assert.doesNotMatch(cityDetails(game,19),/Не хватает/);
});

test('office funding gaps respect district prerequisites and Nicholas II’s exception',()=>{
 const game=development(1,'headquarters');
 for(const html of [brief(game),cityDetails(game,1)])assert.doesNotMatch(html,/Не хватает/);
 game.players[0].persona='nicholas';
 assert.match(plain(brief(game)),/Отделение · 2 млрд ₽ Не хватает 1,9 млрд ₽/);
 assert.match(cityDetails(game,1),/Не хватает 1,9 млрд ₽/);
 assert.equal(game.players[0].cash,100);
});

test('Swan debts lower the campaign forecast without changing the city’s own support',()=>{
 const game=development();
 Object.assign(game.players[0],{cash:1000,swanDebts:['blizzard','leak']});
 const snapshot=structuredClone(game);
 const actual=reduce(game,{type:'HQ',position:19});
 assert.equal(getVotes(actual,0),0);
 const detail=plain(cityDetails(game,19));
 assert.match(detail,/Голоса города 1% 3%/);
 assert.match(detail,/После постройки 750 млн ₽ 0%/);
 assert.match(plain(brief(game)),/После постройки Штаб 250 млн ₽ Голоса 0% Бюджет 750 млн ₽ Плата 500 млн ₽/);
 assert.match(brief(game),/Голоса города 3%\. Голоса кампании 0%/);
 assert.deepEqual(game,snapshot);
});
