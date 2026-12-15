import test from 'node:test';
import assert from 'node:assert/strict';
import { arrivalPanel } from '../web/arrival-ui.js';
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

test('the travel dock opens the drawn card and movement is confirmed in its dialog',()=>{
 const arrival=landOnTravel();
 const dock=arrivalPanel(arrival);
 assert.match(dock,/data-action="eventCard"[^>]*><strong>Открыть карту/);
 assert.doesNotMatch(dock,/data-action="travel"/);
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
