import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomCore} from '../multiplayer-core.mjs';
import {roomBadge,roomInfoContent,roomMembers,roomScreen} from '../web/multiplayer-ui.js';
import {defaultRoster,resizeRoster} from '../web/lobby.js';
import {setupRosterContent} from '../web/character-selection.js';

// Public snapshots only. No live connections or persistent seats.
function room(){
 let time=0;
 const service=new RoomCore({now:()=>time});
 const host=service.create('Ведущий'),code=host.code;
 const read=seat=>service.poll(code,seat.token);
 const join=name=>service.join(code,name);
 const send=(seat,kind,fields={})=>{
  const revision=read(seat).revision;
  return service.command(code,seat.token,{kind,revision,request:'command-'+revision,...fields});
 };
 return {host,read,join,send,elapse:()=>{time+=13000;}};
}

test('online games require a second person and cannot add a seventh seat',()=>{
 const {host,read,join,send}=room();
 assert.match(roomScreen(read(host)),/Нужно 2–6 игроков/);
 send(host,'ready',{ready:true});
 assert.throws(()=>send(host,'start'),/от двух до шести/);
 const seats=[host,...Array.from({length:5},(_,i)=>join('Друг '+i))];
 const full=roomScreen(read(host));
 assert.doesNotMatch(full,/Пригласить/);
 assert.match(full,/data-action="roomCopy"/);
 assert.throws(()=>join('Ещё игрок'),/шесть участников/);
 for(const seat of seats)send(seat,'ready',{ready:true});
 const started=send(host,'start');
 assert.ok(started.game.players.every(p=>!p.bot));
});

test('adding local seats fills them with computers and preserves existing human seats',()=>{
 const players=defaultRoster();
 players[1].bot=false;
 const roster=resizeRoster(players,6);
 assert.deepEqual(roster.map(p=>p.bot),[false,false,true,true,true,true]);
 const content=setupRosterContent(roster,0);
 assert.equal(content.match(/<small>Компьютер<\/small>/g).length,4);
 assert.match(content,/Передавайте устройство/);
 assert.doesNotMatch(setupRosterContent(resizeRoster(defaultRoster(),6),0),/Передавайте устройство/);
});

test('a disconnected lobby is a stale view and leaving it only returns to the menu',()=>{
 const {host,read,join,send}=room();
 const guest=join('Друг');
 for(const seat of [host,guest])send(seat,'ready',{ready:true});
 const snapshot=read(host);
 assert.match(roomScreen(snapshot),/Все готовы/);
 const lost=roomScreen(snapshot,{connected:false});
 assert.match(lost,/Вернуться в меню/);
 assert.match(lost,/Нет данных/);
 assert.doesNotMatch(lost,/Выйти из комнаты|data-action="roomStart"|class="status ready"/);
});

function started(){
 const r=room(),guest=r.join('Друг');
 for(const seat of [r.host,guest])r.send(seat,'ready',{ready:true});
 r.send(r.host,'start');
 return {...r,guest};
}

test('the room never reports a disconnected player as acting or stale presence as online',()=>{
 const {read,guest,host,elapse}=started();
 elapse();
 const other=read(guest);
 assert.match(roomBadge(other.game),/Ожидаем подключения/);
 const lost=roomMembers(other,other.game);
 assert.match(lost,/Ждём связи/);
 assert.doesNotMatch(lost,/Ходит/);
 read(host);
 const restored=read(guest);
 assert.match(roomMembers(restored,restored.game),/Ходит/);
 restored.game.network.connected=false;
 const stale=roomMembers(restored,restored.game);
 assert.match(stale,/Статус неизвестен/);
 assert.doesNotMatch(stale,/На связи|Ваш ход|Ходит/);
});

test('an out-of-turn decision is a choice, not a transfer of the entire turn',()=>{
 const {read,guest,host}=started();
 for(const seat of [host,guest]){
  const snapshot=read(seat),game=snapshot.game;
  game.phase='decision';game.decision={actor:0,recipient:1};
  const list=roomMembers(snapshot,game);
  assert.match(list,seat===guest?/Ваш выбор/:/Решает/);
  assert.doesNotMatch(list,/Ваш ход|Ходит/);
 }
});

test('the finished-room guide explains how the actual stored seat can reopen results',()=>{
 const {read,guest}=started(),snapshot=read(guest),game=snapshot.game;
 const live=roomInfoContent(snapshot,game);
 assert.match(live,/в том же профиле и браузере/);
 game.phase='finished';
 const done=roomInfoContent(snapshot,game);
 assert.match(done,/Сохраните код/);
 assert.doesNotMatch(done,/игра продолжается|Ваш ход|Ходит/);
 assert.match(roomInfoContent(snapshot,game,'tab'),/вкладке/);
 assert.match(roomInfoContent(snapshot,game,'memory'),/до выхода в меню/);
});
