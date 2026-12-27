import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../web/engine.js';
import {journalContent} from '../web/salon-pages.js';
import {regionPortfolio} from '../web/view.js';
import {roomInfoContent,roomScreen,roomBadge} from '../web/multiplayer-ui.js';

test('Journal retains round boundaries, singular forms, direction and signed payments',()=>{
 const game=newGame();
 assert.match(journalContent(game),/Раунд 1 · 1 запись</);
 game.log=[
  {turn:2,text:'Екатерина II строит штаб в Ярославль: 300 млн ₽.'},
  {turn:1,text:'Екатерина II: проход «Старта», +500 млн ₽.'},
  {turn:1,text:'Николай II → Екатерина II: 250 млн ₽ за остановку в Омск.'},
  {turn:1,text:'Событие <тест>'}
 ];
 const panel=journalContent(game);
 assert.match(panel,/data-round="2"/);
 assert.match(panel,/Строит штаб в Ярославле/);
 assert.match(panel,/class="debit">−300 млн ₽/);
 assert.match(panel,/class="credit">\+500 млн ₽/);
 assert.match(panel,/Николай II → Екатерина II/);
 assert.match(panel,/за остановку в Омске/);
 assert.match(panel,/Событие &lt;тест&gt;/);
 assert.doesNotMatch(journalContent(game,true),/Ярославле/);
});

test('Portfolio sums only this owner’s cities and distinguishes incomplete receipts',()=>{
 const game=newGame();
 game.regions={
  1:{level:'regional_office',owner:0,rentCollected:500},
  5:{level:'headquarters',owner:0,rentCollected:300},
  15:{level:'base',owner:1,rentCollected:900}
 };
 const panel=regionPortfolio(game,0);
 assert.match(panel,/<b>2<\/b>города/);
 assert.match(panel,/<b>800 млн ₽<\/b>получено/);
 assert.match(panel,/ЦФО · Отделение/);
 assert.match(panel,/ЦФО · Штаб/);
 assert.doesNotMatch(panel,/data-position="15"/);
 game.regions[1].rentCollected=null;
 assert.match(regionPortfolio(game,0),/от 300 млн ₽<\/b>учтено/);
});

test('Room status and identity use public data and stay separate from the invite form',()=>{
 const game=newGame();
 const members=[{id:0,name:'Катя',connected:true},{id:1,name:'<Гость>',connected:true}];
 game.network={viewer:1,members,connected:false,code:'ABCD23'};
 const content=roomInfoContent({members,you:1,code:'ABCD23'},game);
 assert.match(content,/&lt;Гость&gt;/);
 assert.match(content,/Ходит/);
 assert.match(content,/>Вы</);
 assert.match(content,/Нет связи/);
 assert.match(roomBadge(game),/Восстанавливаем связь/);
 assert.equal((roomScreen(null).match(/id="room-error"/g)||[]).length,1);
});
