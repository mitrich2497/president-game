import test from 'node:test';
import assert from 'node:assert/strict';
import { renderScreen } from '../web/view.js';
import { deckEventContent, lawyerSwapContent, lawyerSwapResultContent, receivedLawyerCard } from '../web/deck-ui.js';
import { newGame, reduce } from '../web/engine.js';

const travel={type:'TRAVEL'};
const choice=value=>({type:'CARD_CHOICE',value});

function landOnTravel(){
 const start=newGame({players:[{persona:'nicholas',bot:false},{persona:'kerensky',bot:false}]});
 start.players[0].position=19;
 start.players[0].hand=['false-votes','fair'];
 start.players[1].hand=['false-report','press-scandal'];
 start.decks.travel=['justice'];
 start.decks.lawyer=['clean'];
 return reduce(start,{type:'ROLL',dice:[1,2]});
}

test('the drawn card, route and confirm button appear together, with full details still available',()=>{
 const arrival=landOnTravel();
 const snapshot=structuredClone(arrival);
 const dock=renderScreen(arrival,22,1,false,null).split('<aside class="order journey"').at(-1);
 assert.match(dock,/data-action="eventCard"/);
 assert.match(dock,/Справедливость/);
 assert.match(dock,/Маршрут 22 → 12/);
 assert.match(dock,/data-action="travel"[^>]*>[\s\S]*Перейти на клетку 12/);
 assert.deepEqual(arrival,snapshot);
 const card=deckEventContent(arrival);
 assert.match(card,/Справедливость/);
 assert.match(card,/20 \/ 20/);
 assert.match(card,/Маршрут 22 → 12/);
 assert.match(card,/data-action="travel"[^>]*>Перейти на клетку 12/);
});

test('the Justice follow-up displays the real Lawyer cards with separate replacement and keep actions',()=>{
 const atCourt=reduce(landOnTravel(),travel);
 const dialog=deckEventContent(atCourt);
 assert.match(dialog,/Вы не задержаны/);
 assert.match(dialog,/Фальшивые голоса/);
 assert.match(dialog,/Честная игра/);
 assert.match(dialog,/lawyer-01\.webp/);
 assert.match(dialog,/lawyer-18\.webp/);
 assert.match(dialog,/data-action="cardChoice"[^>]*data-value="0" aria-label="Заменить карту «Фальшивые голоса»"/);
 assert.match(dialog,/data-action="cardChoice"[^>]*data-value="1" aria-label="Заменить карту «Честная игра»"/);
 assert.match(dialog,/data-action="cardChoice"[^>]*data-value="continue">Оставить обе карты/);
 assert.doesNotMatch(dialog,/Ложный донос|Скандал в СМИ|Чистая репутация/);
});

test('the replacement result displays exactly the received card and only to its holder',()=>{
 const before=reduce(landOnTravel(),travel),action=choice('1');
 const after=reduce(before,action);
 const changed=receivedLawyerCard(before,after,action);
 assert.equal(changed.id,'clean');
 const result=lawyerSwapResultContent(changed);
 assert.match(result,/Новая карта «Юрист»/);
 assert.match(result,/Чистая репутация/);
 assert.doesNotMatch(result,/Фальшивые голоса|Честная игра/);
 assert.equal(receivedLawyerCard(before,reduce(before,choice('continue')),choice('continue')),null);
 const otherViewer={viewer:1,connected:true};
 assert.equal(receivedLawyerCard({...before,network:otherViewer},{...after,network:otherViewer},action),null);
 assert.doesNotMatch(deckEventContent({...before,network:otherViewer}),/Фальшивые голоса|Честная игра|data-action="cardChoice"/);
 const ownViewer={viewer:0,connected:true};
 assert.equal(receivedLawyerCard({...before,network:ownViewer},{...after,network:ownViewer},action)?.id,'clean');
});

test('the ordinary Lawyer menu uses the same face-up card selection and preserves Kerensky’s response',()=>{
 const before=landOnTravel();
 before.players[0].position=2;
 before.decision={kind:'lawyer',title:'Юрист',text:''};
 const dialog=lawyerSwapContent(before);
 assert.match(dialog,/data-action="swapCard"[^>]*data-index="0" aria-label="Заменить карту «Фальшивые голоса»"/);
 assert.match(dialog,/data-action="swapCard"[^>]*data-index="1" aria-label="Заменить карту «Честная игра»"/);
 const action={type:'LAW_SWAP',index:0},after=reduce(before,action);
 assert.equal(after.decision.kind,'reaction');
 assert.equal(receivedLawyerCard(before,after,action)?.id,'clean');
});

test('the player can preview each Lawyer card in the turn panel without spending it or leaking their hand',()=>{
 const swap=reduce(landOnTravel(),travel);
 const before=structuredClone(swap);
 const panel=(game,index,busy=false)=>renderScreen(game,12,1,busy,null,{choice:index}).split('<aside class="order exchange"').at(-1);
 for (const index of [0,1]){
  const html=panel(swap,index);
  assert.match(html,/Фальшивые голоса/);
  assert.match(html,/Честная игра/);
  assert.match(html,new RegExp('data-action="chooseLawyer" data-index="'+index+'" aria-pressed="true"'));
  assert.match(html,new RegExp('data-action="cardChoice"\\s+data-value="'+index+'"'));
  assert.match(html,/data-value="continue"/);
 }
 const pending=panel(swap,1,true);
 assert.match(pending,/data-action="cardChoice"[^>]*disabled/);
 assert.deepEqual(swap,before);
 const hidden=panel({...swap,network:{viewer:1,connected:true}},0);
 assert.doesNotMatch(hidden,/Фальшивые голоса|Честная игра|chooseLawyer|data-action="cardChoice"/);
 assert.match(hidden,/решает/);
});
