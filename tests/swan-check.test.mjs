import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,SWAN,isDieCard,cardChoice,getVotes} from '../web/engine.js';
import {deckEventContent} from '../web/deck-ui.js';

function land(id,persona='nicholas',cash=2000){
 const game=newGame({players:[persona,'lenin'].map(persona=>({persona,bot:false}))});
 Object.assign(game.players[0],{position:1,cash});
 game.decks.swan=[id];
 const rolled=reduce(game,{type:'ROLL',dice:[1,2]});
 return persona==='kolchak'?reduce(rolled,{type:'KOLCHAK_MOVE',double:false}):rolled;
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

test('«Пожар» и «Долги» объясняют недостающую сумму до и после возобновления',()=>{
 for(const [id,cost,gap] of [['debts',250,150],['fire',500,400]]){
  const s=land(id,'nicholas',100);
  for(const state of [s,reduce(s,{type:'SWAN',accept:true})]){
   const html=deckEventContent(state);
   assert.ok(html.includes('Для оплаты не хватает '+gap+' млн ₽'));
   assert.match(html,/data-value="pay"[^>]*disabled/);
   assert.doesNotMatch(html,/Можно заплатить|data-value="roll"[^>]*disabled/);
  }
  const exact=deckEventContent(land(id,'nicholas',cost));
  assert.match(exact,/Можно заплатить и сохранить голоса/);
  assert.doesNotMatch(exact,/не хватает|data-value="pay"[^>]*disabled/i);
  const reversed=deckEventContent(land(id,'catherine_i',0));
  assert.match(reversed,/Можно забрать деньги без броска/);
  assert.doesNotMatch(reversed,/не хватает|data-value="pay"[^>]*disabled/i);
 }
 const passed=reduce(land('fire','milyukov'),{type:'SWAN_PASS',target:1});
 passed.players[1].cash=249.5;
 assert.match(deckEventContent(passed),/Для оплаты не хватает 250,5 млн ₽/);
});

test('The odds distinguish the nominal award from the change after a deferred penalty',()=>{
 for(const [persona,id,nominal,visible] of [['catherine','chance',2,1],['kolchak','chance',1,0],['nicholas','hotline',4,3],['catherine','hotline',8,7]]){
  const game=land(id,persona);
  game.players[0].swanDebts=['leak'];
  const pending=reduce(game,{type:'SWAN',accept:true});
  for(const s of [game,pending]){
   const html=deckEventContent(s);
   assert.ok(html.includes('+'+nominal+'% поддержки'));
   assert.ok(html.includes(`С учётом долга при 4–6 · 0% → ${visible}%`));
  }
  for(const die of [1,2,3,4,5,6]){
   const after=reduce(pending,{type:'CARD_CHOICE',value:'roll',die});
   assert.equal(getVotes(after,0),die<4?0:visible);
  }
  game.players[0].bonusVotes=1;
  assert.doesNotMatch(deckEventContent(game),/С учётом долга/);
 }
});

test('Two winning faces and clipping a penalty at zero are shown without guessing the next die',()=>{
 const s=land('network');
 assert.match(deckEventContent(s),/5–6 · \+1% поддержки/);
 assert.match(deckEventContent(s),/1–4 · Без изменений/);
 const risk=land('fire','kerensky');
 risk.players[0].bonusVotes=1;
 assert.match(deckEventContent(risk),/при 1–3 · 1% → 0%/);
 assert.match(deckEventContent(risk),/−2% поддержки/);
 const bonus=land('fire','catherine_i');
 assert.match(deckEventContent(bonus),/при 1–3|За 1–3/);
 assert.doesNotMatch(deckEventContent(bonus),/−2% поддержки|Штраф/);
});
