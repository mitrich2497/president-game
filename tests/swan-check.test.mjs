import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,SWAN,isDieCard,cardChoice} from '../web/engine.js';
import {deckEventContent} from '../web/deck-ui.js';

function land(id,persona='nicholas',cash=2000){
 const game=newGame({players:[persona,'lenin'].map(persona=>({persona,bot:false}))});
 Object.assign(game.players[0],{position:1,cash});
 game.decks.swan=[id];
 return reduce(game,{type:'ROLL',dice:[1,2]});
}

test('All die events offer the same six faces and valid actions on arrival and after resuming',()=>{
 for(const card of SWAN.filter(isDieCard)){
  for(const persona of ['nicholas','catherine','catherine_i','milyukov']){
   const state=land(card.id,persona),original=structuredClone(state);
   const html=deckEventContent(state);
   assert.deepEqual(state,original);
   assert.equal((html.match(/class="ev-die"/g)||[]).length,6);
   assert.match(html,/data-open-swan/);
   assert.equal(html.includes('data-action="swanPass"'),persona==='milyukov');
   const pending=reduce(state,{type:'SWAN',accept:true});
   const resumed=deckEventContent(pending);
   assert.doesNotMatch(resumed,/data-open-swan|data-action="swanPass"/);
   for(const action of cardChoice(pending)){
    for(const text of [html,resumed])assert.ok(text.includes('data-value="'+action.value+'"'));
   }
  }
 }
});

test('Hotline forecasts actual cost and reward, and permits declining when funds are insufficient',()=>{
 const doubled=deckEventContent(land('hotline','catherine'));
 assert.match(doubled,/\+8% поддержки/);
 assert.match(doubled,/2 млрд ₽.*1 млрд ₽/);
 const short=deckEventContent(land('hotline','nicholas',100));
 assert.match(short,/Не хватает средств/);
 assert.match(short,/data-value="roll"[^>]+disabled/);
 assert.match(short,/data-value="continue"[^>]*>Отказаться от вложения/);
});

test('A remote player can preview the public outcomes without a deck or permission to roll',()=>{
 const game=land('hotline','catherine');
 delete game.decks;
 game.players[0].hand=[null,null];
 game.network={viewer:1,connected:true};
 const before=structuredClone(game);
 const html=deckEventContent(game);
 assert.match(html,/1 млрд ₽.+\+8%/);
 assert.match(html,/data-value="roll"[^>]+disabled/);
 assert.match(html,/data-value="continue"[^>]+disabled/);
 assert.deepEqual(game,before);
});
