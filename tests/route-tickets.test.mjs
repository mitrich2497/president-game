import test from 'node:test';
import assert from 'node:assert/strict';
import {cardChoice,newGame,reduce,cityFee,CITY_BY_ID,TRAVEL} from '../web/engine.js';
import {deckEventContent} from '../web/deck-ui.js';
import {arrivalHint} from '../web/route-tickets.js';

function trip(card,count=4){
 const players=['brezhnev','nicholas','lenin','trotsky','kerensky','anna'].slice(0,count).map(persona=>({persona,bot:false}));
 const s=newGame({players});
 s.players[0].position=22;
 s.players[0].retainedSwan={factory:1};
 s.phase='decision';
 s.decision={kind:'travel',card:TRAVEL.find(c=>c.id===card)};
 s.regions[15]={level:'headquarters',owner:1};
 s.players[1].position=15;
 if(count>2)s.players[2].position=24;
 if(count>3)s.players[3].position=22;
 return reduce(s,{type:'TRAVEL'});
}

test('Дипломатия · только легальные билеты с точными ценой, бонусом и особым действием',()=>{
 const s=trip('diplomacy');
 const before=structuredClone(s),html=deckEventContent(s);
 assert.deepEqual(s,before);
 assert.equal(html.match(/data-action="cardChoice"/g).length,3);
 assert.equal(html.match(/Старт \+1,7 млрд ₽/g).length,2); // one ticket, visible stamp and accessible label
 assert.match(html,/Николай II. Санкт-Петербург. клетка 15. За Старт \+1,7 млрд ₽. Плата · 800 млн ₽/);
 assert.match(html,/Владимир Ленин. Президент. клетка 24. Пропуск хода/);
 assert.match(html,/Лев Троцкий. Командировка. клетка 22. Карта маршрута/);
 const moved=reduce(s,{type:'CARD_CHOICE',value:'1'});
 assert.equal(moved.players[0].cash,s.players[0].cash+1700-cityFee(s,15));
 assert.equal(arrivalHint(s,15,14000),'Победа по бюджету');
 s.players[0].persona='lenin';
 assert.equal(arrivalHint(s,24),'Без пропуска хода');
});

test('Наглость · фильтры показаны только для владельцев, остановка всегда бесплатна',()=>{
 const s=trip('audacity',6);
 for(const [i,c] of Object.values(CITY_BY_ID).entries())s.regions[c.position]={level:'base',owner:i%3+1};
 s.players[1].name='<Игрок>';
 const html=deckEventContent(s);
 assert.equal(html.match(/data-rt-filter=/g).length,4);
 assert.equal(html.match(/data-action="cardChoice"/g).length,cardChoice(s).length);
 assert.equal(html.match(/data-action="cardChoice"[^>]*hidden/g).length,cardChoice(s).length-6);
 assert.match(html,/&lt;Игрок&gt;/);
 assert.doesNotMatch(html,/<Игрок>|Плата ·/);
 assert.match(html,/Остановка бесплатна/);
});

test('Билеты не дают действовать наблюдателю или отключившемуся участнику',()=>{
 for(const card of ['diplomacy','audacity'])for(const n of [2,4,6]){
  const s=trip(card,n);
  for(const network of [{viewer:0,connected:false},{viewer:1,connected:true}]){
   const html=deckEventContent({...s,network});
   assert.equal(html.match(/data-action="cardChoice"[^>]*disabled/g).length,cardChoice(s).length);
  }
 }
});
