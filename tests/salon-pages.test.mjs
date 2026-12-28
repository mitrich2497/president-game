import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame} from '../web/engine.js';
import {journalContent} from '../web/salon-pages.js';
import {AVATAR_ASSETS} from '../web/design-assets.js';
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
 assert.match(panel,/class="neutral">250 млн ₽</);
 assert.equal((panel.match(/250 млн ₽/g)||[]).length,1);
 assert.match(panel,/Событие &lt;тест&gt;/);
 assert.doesNotMatch(journalContent(game,true),/Ярославле/);
});

test('Journal identifies the named player and preserves compound or older records',()=>{
 const game=newGame();
 game.log=[
  {turn:3,player:0,text:'Николай II: 6 + 6 = 12.'},
  {turn:3,player:1,text:'Екатерина II: 2 + 3 = 5. Прибыла в свой Ярославль.'},
  {turn:3,player:0,text:'Николай II открывает региональное отделение в Санкт-Петербург.'},
  {turn:3,player:1,text:'Обмен: 100 млн ₽ и 1% поддержки.'}
 ];
 const [roll,note,office,other]=journalContent(game).split('<article').slice(1);
 assert.ok(roll.includes(AVATAR_ASSETS.nicholas));
 assert.match(roll,/Бросок кубиков/);
 assert.match(roll,/class="neutral">6 \+ 6 = 12</);
 assert.ok(note.includes(AVATAR_ASSETS.catherine));
 assert.match(note,/2 \+ 3 = 5\. Прибыла в свой Ярославль\./);
 assert.match(office,/Открывает региональное отделение в Санкт‑Петербурге/);
 assert.doesNotMatch(other,/<img|<strong/);
 assert.match(other,/Обмен: 100 млн ₽ и 1% поддержки\./);
 game.news=[{round:3,kind:'acquire',position:3,cost:300,actor:1,persona:'nicholas'}];
 const news=journalContent(game,true);
 assert.ok(news.includes(AVATAR_ASSETS.nicholas));
 assert.match(news,/aria-label="Показать город Воронеж" data-position="3"/);
 assert.doesNotMatch(news,/Бросок кубиков/);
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

test('Regions highlight the closest rival by remaining buildings without changing ownership',()=>{
 const game=newGame({players:['catherine','nicholas','trotsky'].map(persona=>({persona,bot:false}))});
 game.regions={
  1:{level:'base',owner:0,rentCollected:0},
  3:{level:'base',owner:0,rentCollected:0,infrastructure:{1:1}},
  5:{level:'headquarters',owner:0,rentCollected:750,infrastructure:{1:1,2:1}},
  15:{level:'base',owner:0,rentCollected:800,infrastructure:{1:2}}
 };
 const before=structuredClone(game.regions),html=regionPortfolio(game,0);
 assert.deepEqual([...html.matchAll(/data-position="(\d+)"/g)].map(x=>Number(x[1])),[5,15,3,1]);
 assert.equal(html.match(/capture-warning urgent/g).length,2);
 assert.match(html,/Троцкий · 1 из 2/);
 assert.match(html,/Николай II · 2 из 3/);
 assert.match(html,/До перехвата 1 объект</);
 assert.match(html,/До перехвата 2 объекта</);
 assert.deepEqual(game.regions,before);
 game.players[0].persona='kirov';
 assert.equal(regionPortfolio(game,0).match(/capture-warning urgent/g).length,1);
});
