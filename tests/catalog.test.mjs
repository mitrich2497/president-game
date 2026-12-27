import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceLesson,firstTurn,lessonView,helpDesk} from '../web/first-turn.js';
import {getVotes} from '../web/engine.js';
import {sourceLink} from '../web/source-link.js';
import {worldPrologue} from '../web/campaign-world.js';
import {isLocalTest,startVkBridge,createVkPlatform,VK_APP_ID} from '../web/vk-platform.js';

test('practice is replayable and uses real city costs, support and rent',()=>{
 const initial=firstTurn();
 assert.equal(initial.game.players[0].cash,2000);
 assert.equal(getVotes(initial.game,0),0);
 const move=advanceLesson(initial);
 assert.equal(move.game.players[0].position,3);
 assert.match(lessonView(move),/Открыть за 500 млн ₽/);
 const owned=advanceLesson(move);
 assert.equal(owned.game.players[0].cash,1500);
 assert.equal(getVotes(owned.game,0),2);
 assert.match(lessonView(owned),/150 млн ₽/);
 const rent=advanceLesson(owned);
 assert.equal(rent.game.players[1].position,3);
 assert.equal(rent.game.players[1].cash,1850);
 assert.equal(rent.game.players[0].cash,1650);
 assert.equal(rent.game.regions[3].rentCollected,150);
 assert.match(lessonView(rent,'Готово'),/51% голосов/);
 assert.deepEqual(advanceLesson(rent),rent);
 assert.equal(firstTurn().game.regions[3],undefined);
 assert.equal(initial.game.players[0].position,0);
});
test('newcomers can learn or skip, returning players can always reach training, rules and support',()=>{
 const first=worldPrologue({onboarding:true});
 assert.match(first,/data-action="learn"/);
 assert.match(first,/4 шага/);
 assert.equal((first.match(/data-action="worldBegin"/g)||[]).length,1);
 assert.match(first,/Выбрать кандидата/);
 assert.doesNotMatch(first,/Пропустить/);
 assert.doesNotMatch(worldPrologue(),/data-action="learn"/);
 assert.match(helpDesk(true),/href="https:\/\/vk.ru\/game_vlast"/);
 assert.match(helpDesk(true),/data-action="learn"/);
 assert.match(helpDesk(true),/data-action="rules"/);
 assert.match(helpDesk(true),/данные запуска/);
 assert.doesNotMatch(helpDesk(false),/данные запуска/);
});
test('VK credits retain their label without a link, public web keeps source links',()=>{
 const make=path=>sourceLink('https://museum.example/','Музей',{className:'world-source'},'https://example.com/game/'+path);
 for(const path of ['vk.html','vk.html?test=1','?vk_app_id='+VK_APP_ID]){
  assert.equal(make(path),'<span class="world-source">Музей</span>');
 }
 assert.match(make(''),/href="https:\/\/museum.example\/"/);
 assert.match(make(''),/rel="noopener noreferrer"/);
});
test('test scenes can never be activated on public hosts',()=>{
 assert.ok(isLocalTest(new URL('http://127.0.0.1:4189/?test=1')));
 for(const host of ['mitrich2497.github.io','localhost.example.com','example.com']){
  assert.ok(!isLocalTest(new URL('https://'+host+'/vk.html?test=1&scene=airport')));
 }
});
test('a VK hide before first render is retained until restore',async t=>{
 const host=new EventTarget();
 host.parent=host;
 const events=[];
 let emit;
 const sdk={isEmbedded:()=>true,subscribe:cb=>{emit=type=>cb({detail:{type}})},send:async()=>({result:true})};
 globalThis.window=host;
 t.after(()=>{delete globalThis.window;});
 startVkBridge(sdk,host);
 emit('VKWebAppViewHide');
 const platform=createVkPlatform({url:new URL('https://example.com/vk.html'),loadBridge:async()=>sdk,onHide:()=>events.push('hide'),onRestore:()=>events.push('restore')});
 await platform.ready;
 emit('VKWebAppViewRestore');emit('VKWebAppViewHide');
 assert.deepEqual(events,['hide','restore','hide']);
});
