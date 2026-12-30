import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SWAN,actionPlayerId,getVotes,money,newGame,reduce} from '../web/engine.js';
import {deckEventContent,swanDecisionOptions} from '../web/deck-ui.js';

function land(id,persona='nicholas',cash=2300){
 const s=newGame({players:[persona,'lenin','kolchak'].map(persona=>({persona,bot:false}))});
 Object.assign(s.players[0],{cash,position:1,bonusVotes:11});
 s.decks.swan=[id];
 return reduce(s,{type:'ROLL',dice:[1,2]});
}
const compactText=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');

test('У недоступных строек и очистки понятна причина, условия и передача сохраняются',()=>{
 for(const [id,reason,region,purpose] of [
  ['hq-boom','Нет города для штаба',{owner:0},'hq'],
  ['reinforcement','Нет города для штаба',{owner:0},'hq'],
  ['construction','У соперников нет городов',{owner:1},'infra'],
  ['development','У соперников нет городов',{owner:1},'infra'],
  ['cleanup','Нет чужих объектов',{owner:0,infrastructure:{1:1}},'remove']
 ]){
  const s=land(id,'milyukov'),html=deckEventContent(s);
  assert.ok(html.includes(s.decision.card.text));
  assert.ok(html.includes('aria-label="Продолжить. '+reason+'"'));
  assert.ok(html.includes('<small>'+reason+'</small>'));
  assert.match(html,/data-action="swanPass"/);
  assert.doesNotMatch(html,/Разыграть карту/);
  assert.equal(reduce(s,{type:'SWAN',accept:true}).decision.kind,'end');
  s.regions[3]={level:'base',...region};
  assert.match(deckEventContent(s),/Разыграть карту/);
  assert.equal(reduce(s,{type:'SWAN',accept:true}).decision.purpose,purpose);
  const recipient=reduce(s,{type:'SWAN_PASS',target:1});
  delete recipient.decks;
  recipient.players[0].hand=[null,null];
  recipient.network={connected:true,viewer:1};
  assert.ok(deckEventContent(recipient).includes('Продолжить. '+reason));
  assert.doesNotMatch(deckEventContent(recipient),/data-action="swanPass"/);
 }
 const protectedCity=land('development','catherine');
 protectedCity.players[1].persona='kirov';
 protectedCity.regions[15]={owner:1,level:'headquarters'};
 assert.match(deckEventContent(protectedCity),/Продолжить. Города соперника защищены/);
 assert.equal(reduce(protectedCity,{type:'SWAN',accept:true}).decision.kind,'end');
});

test('Swan choice budgets are the exact settlement for every simple card, transfer and ability',()=>{
 let compared=0;
 for(const {id} of SWAN.filter(card=>!card.effect)){
  for(const persona of ['nicholas','catherine','catherine_i','milyukov'])for(const cash of [0,500,14950]){
   const s=land(id,persona,cash);
   const html=deckEventContent(s);
   assert.match(compactText(html),/11% голосов/);
   assert.ok(compactText(html).includes(money(cash)));
   assert.equal(html.includes('data-action="swanPass"'),persona==='milyukov');
   for(const game of [s,...(persona==='milyukov'?[reduce(s,{type:'SWAN_PASS',target:2})]:[])]){
    const player=actionPlayerId(game);
    const pub=structuredClone(game);
    delete pub.decks;
    pub.network={viewer:player,connected:true};
    pub.players.forEach(p=>{if(p.id!==player)p.hand=[null,null]});
    const options=swanDecisionOptions(pub);
    assert.deepEqual(options,swanDecisionOptions(game));
    for(const o of options){
     const settle=()=>reduce(game,{type:'SWAN',accept:o.accept});
     if(!o.allowed){
      assert.throws(settle,/Не хватает средств/);
      assert.match(deckEventContent(pub),/Не хватает /);
     }else{
      const next=settle();
      assert.equal(o.cash,next.players[player].cash,id);
      assert.equal(o.votes,getVotes(next,player),id);
     }
     compared++;
    }
   }
  }
 }
 assert.ok(compared>=360);
});

test('Chained preview never shuffles the next deck and shows the recipient’s funds only',()=>{
 const s=reduce(land('debates','milyukov',311),{type:'SWAN_PASS',target:2});
 s.players[2].cash=2510;
 s.cardChain.queue=[{actor:0,deck:'swan'}];
 const before=structuredClone(s);
 const rand=Math.random;
 let draws=0,html;
 try{
  Math.random=()=>{draws++;return .5};
  html=deckEventContent(s);
 }finally{Math.random=rand}
 assert.equal(draws,0);
 assert.deepEqual(s,before);
 assert.ok(html.includes('Александр Колчак'));
 assert.ok(html.includes('2,51 млрд ₽')&&html.includes('2,01 млрд ₽'));
 assert.doesNotMatch(html,/311 млн ₽|data-action="swanPass"/);
 s.network={viewer:0,connected:true};
 assert.equal((deckEventContent(s).match(/disabled/g)||[]).length,2);
});
