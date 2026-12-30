import test from 'node:test';
import assert from 'node:assert/strict';
import {RoomService} from '../multiplayer.mjs';
import {createRoomClient,createRoomStorage} from '../web/multiplayer-client.js';
import {scenario} from '../web/engine.js';
import {roomBadge,roomScreen,roomInfoContent} from '../web/multiplayer-ui.js';
import {setupRosterContent} from '../web/character-selection.js';

const key='president.room.v1';
function memory(){const records=new Map();return {records,getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};}
function bridge(service){
 const control={offline:false,drop:0,dropEntry:false,requests:[]};
 control.fetcher=async(url,options)=>{
  if(control.offline)throw new TypeError('offline');
  const body=options.body&&JSON.parse(options.body),token=options.headers.Authorization?.slice(7),code=url.split('/')[3]?.split('?')[0];
  control.requests.push({url,body});
  try{
   let data;
   if(url==='/api/rooms')data=service.create(body.name,body.seat);
   else if(url.endsWith('/join'))data=service.join(code,body.name,body.seat);
   else if(url.endsWith('/command')){data=service.command(code,token,body);if(control.drop-- >0)throw new TypeError('response lost');}
   else data=service.poll(code,token,Number(new URL(url,'http://test').searchParams.get('after')??-1));
   if(control.dropEntry&&data.token){control.dropEntry=false;throw new TypeError('entry response lost');}
   return {ok:true,json:async()=>structuredClone(data)};
  }catch(error){if(!error.status)throw error;return {ok:false,status:error.status,json:async()=>({error:error.message})};}
 };
 return control;
}
test('only a previously ready seat gets the roster change reminder until confirming again',async t=>{
 const service=new RoomService(),api=bridge(service);
 const make=()=>{const c=createRoomClient({storage:memory(),fetcher:api.fetcher});t.after(()=>c.stop());return c;};
 const host=make(),guest=make();
 const prompt=client=>roomScreen(client.snapshot).includes('Состав изменился');
 await host.create('Ведущий');await host.command('ready',{ready:true});
 await host.reconnect();assert.equal(prompt(host),false);
 await guest.join(host.code,'Гость');await host.reconnect();
 assert.equal(prompt(host),true);assert.equal(prompt(guest),false);
 await host.reconnect();assert.equal(prompt(host),true);
 await host.command('ready',{ready:true});assert.equal(prompt(host),false);
 await host.command('hero',{persona:'stolypin'});assert.equal(prompt(host),false);
 await host.command('ready',{ready:true});await guest.reconnect();await guest.leave();
 await host.reconnect();assert.equal(prompt(host),true);
});
test('pass-device instructions require more than one local human',()=>{
 const pair=[{persona:'catherine',bot:false},{persona:'nicholas',bot:true}];
 assert.doesNotMatch(setupRosterContent(pair,0),/Передавайте устройство/);
 pair[1].bot=false;assert.match(setupRosterContent(pair,0),/Передавайте устройство/);
});
test('a started room offers a return guide and no invitation',async t=>{
 const {client}=await game(t);
 const html=roomInfoContent(client.snapshot,client.snapshot.game);
 assert.doesNotMatch(html,/data-action="roomCopy"/);
 assert.match(html,/data-action="roomHelp"/);
});
async function game(t){
 const service=new RoomService({die:()=>2}),storage=memory(),legacyStorage=memory(),api=bridge(service),errors=[];
 const make=extra=>{const c=createRoomClient({storage,legacyStorage,fetcher:api.fetcher,onError:e=>errors.push(e),...extra});t.after(()=>c.stop());return c;};
 const client=make();await client.create('Хозяин');const other=service.join(client.code,'Друг');
 let serial=0;for(const who of [JSON.parse(storage.getItem(key)),other])service.command(client.code,who.token,{kind:'ready',ready:true,request:'ready-'+(++serial)+'-test',revision:service.get(client.code).revision});
 await client.reconnect();await client.command('start');
 return {service,storage,legacyStorage,api,errors,client,make,other};
}
test('closing a tab restores the same hero, private hand, cities, cash and turn without joining again',async t=>{
 const {client,make,service,storage,legacyStorage,api}=await game(t);
 const room=service.get(client.code);room.game=scenario('yaroslavl');room.revision++;
 await client.reconnect();assert.equal(await client.play({type:'HQ',position:5}),true);
 const expected=structuredClone(client.snapshot),code=client.code;client.stop();legacyStorage.records.clear();
 const restored=make({roomCode:code,legacyStorage:memory()});await restored.resume();
 assert.equal(restored.snapshot.you,expected.you);assert.deepEqual(restored.snapshot.game.players,expected.game.players);
 assert.deepEqual(restored.snapshot.game.regions,expected.game.regions);assert.equal(restored.snapshot.game.phase,expected.game.phase);
 assert.equal(service.get(code).members.length,2);assert.equal(api.requests.filter(r=>r.url.endsWith('/join')).length,0);
 assert(storage.getItem(key+'.'+code));assert.deepEqual(restored.snapshot.game.players[1].hand,[null,null]);
});
test('old session-only keys migrate on return and survive a new browser tab',async t=>{
 const service=new RoomService(),seat=service.create('Старое место'),storage=memory(),legacyStorage=memory(),api=bridge(service);
 legacyStorage.setItem(key,JSON.stringify({code:seat.code,token:seat.token}));
 const client=createRoomClient({storage,legacyStorage,fetcher:api.fetcher});t.after(()=>client.stop());await client.resume();
 assert(storage.getItem(key+'.'+seat.code));client.stop();legacyStorage.records.clear();
 const restored=createRoomClient({storage,fetcher:api.fetcher});t.after(()=>restored.stop());await restored.resume();assert.equal(restored.snapshot.you,seat.you);
});
test('starting offline retains the seat and reconnects automatically on the retry timer',async t=>{
 const {client,make,api,storage}=await game(t);const code=client.code;client.stop();api.offline=true;
 let updated;const update=new Promise(r=>updated=r),restored=make({onUpdate:updated});await restored.resume();
 assert.equal(restored.active,true);assert.equal(restored.connected,false);assert(storage.getItem(key+'.'+code));
 api.offline=false;await Promise.race([update,new Promise((_,reject)=>{const timer=setTimeout(()=>reject(new Error('No automatic reconnection')),2500);t.after(()=>clearTimeout(timer));})]);
 assert.equal(restored.connected,true);assert.equal(restored.snapshot.code,code);
});
test('a purchase with both responses lost resumes once after closing the tab',async t=>{
 const {client,make,service,api,storage}=await game(t);const room=service.get(client.code);room.game=scenario('yaroslavl');room.revision++;
 await client.reconnect();const before=room.game.players[0].cash;api.drop=2;
 assert.equal(await client.play({type:'HQ',position:5}),false);assert.equal(client.pending,true);
 const request=JSON.parse(storage.getItem(key)).command.request;client.stop();const restored=make();await restored.resume();
 assert.equal(restored.pending,false);assert.equal(restored.snapshot.game.players[0].cash,before-250);
 assert.equal(restored.snapshot.game.regions[5].level,'headquarters');assert.equal(JSON.parse(storage.getItem(key)).command,undefined);
 assert.equal(api.requests.filter(r=>r.body?.request===request).length,3);
});
test('a lost dice response preserves the original roll and position after reconnect',async t=>{
 const {client,make,api,service}=await game(t);api.drop=2;await client.play({type:'ROLL'});
 const expected=structuredClone(service.get(client.code).game);client.stop();const restored=make();await restored.resume();
 assert.deepEqual(restored.snapshot.game.lastDice,[2,2]);assert.equal(restored.snapshot.game.players[0].position,expected.players[0].position);
 assert.equal(restored.snapshot.game.phase,expected.phase);
});
test('an unsent command is recovered only at its original revision',async t=>{
 const {client,make,api,service,errors}=await game(t);api.offline=true;await client.play({type:'ROLL'});
 // Another tab of the same player already acted; never apply a stale request.
 const room=service.get(client.code);room.game.players[0].cash=1800;room.revision++;
 client.stop();api.offline=false;const restored=make();await restored.resume();
 assert.equal(restored.pending,false);assert.equal(restored.snapshot.game.players[0].cash,1800);assert.equal(restored.snapshot.game.phase,'ready');assert(errors.some(e=>e.includes('обновилась')));
});
test('re-entering a saved room code restores the original seat instead of adding a participant',async t=>{
 const {client,make,service}=await game(t);const code=client.code;client.stop();
 const invitedElsewhere=make({roomCode:'ZZZ999'});assert.equal(invitedElsewhere.active,false);
 await invitedElsewhere.join(code,'Другое имя');assert.equal(invitedElsewhere.snapshot.you,0);assert.equal(service.get(code).members.length,2);
});
test('expired rooms are cleared once without deleting credentials for other rooms',async t=>{
 const {client,make,service,storage}=await game(t);const code=client.code;client.stop();
 storage.setItem(key+'.ABC234',JSON.stringify({code:'ABC234',token:'b'.repeat(48)}));service.rooms.delete(code);
 let expired=0;const restored=make({onExpired:()=>expired++});await restored.resume();await restored.reconnect();
 assert.equal(expired,1);assert.equal(restored.active,false);assert.equal(storage.getItem(key+'.'+code),null);assert(storage.getItem(key+'.ABC234'));
});
test('a revoked seat does not endlessly retry or silently join as another player',async t=>{
 const {client,make,storage}=await game(t);const code=client.code;client.stop();
 storage.setItem(key+'.'+code,JSON.stringify({code,token:'a'.repeat(48)}));let expired=0;
 const restored=make({roomCode:code,onExpired:()=>expired++});await restored.resume();assert.equal(expired,1);assert.equal(restored.active,false);
});
test('a stale tab cannot erase a newly joined seat in the same room',async t=>{
 for(const restoredFromCache of [false,true]){
  const service=new RoomService(),api=bridge(service),host=service.create('Хозяин'),browser=memory();
  const open=()=>{
   const client=createRoomClient({storage:browser,legacyStorage:memory(),roomCode:host.code,fetcher:api.fetcher});
   t.after(()=>client.stop());return client;
  };
  const live=open();await live.join(host.code,'Друг');
  const stale=open();await stale.resume();
  if(restoredFromCache)stale.stop();
  await live.leave();await live.join(host.code,'Друг');
  const renewed=browser.getItem(key);
  if(restoredFromCache)await stale.resume();else await stale.reconnect();
  assert.equal(stale.active,false);
  assert.equal(browser.getItem(key),renewed);
  assert.equal(browser.getItem(key+'.'+host.code),renewed);
  const fresh=open();await fresh.resume();
  assert.equal(fresh.snapshot.you,live.snapshot.you);
  assert.equal(service.get(host.code).members.length,2);
 }
});
test('a cached tab cannot drop an unsent move stored by the same seat in another tab',async t=>{
 const {client,make,storage,api,service}=await game(t);
 const stale=make({legacyStorage:memory()});await stale.resume();stale.stop();
 api.offline=true;
 assert.equal(await client.play({type:'ROLL'}),false);client.stop();
 const request=JSON.parse(storage.getItem(key)).command.request;
 await stale.resume();stale.stop();
 assert.equal(JSON.parse(storage.getItem(key)).command?.request,request);
 api.offline=false;
 const fresh=make({legacyStorage:memory()});await fresh.resume();
 assert.deepEqual(service.get(client.code).game.lastDice,[2,2]);
 assert.equal(fresh.pending,false);
});
test('a later purchase survives an older unacknowledged roll from another tab',async t=>{
 for(const mode of ['fresh','quota','cached']){
  const {client,make,storage,api,service}=await game(t),tab=memory(),dice=[1,2];
  service.die=()=>dice.shift();
  const second=make({legacyStorage:tab});await second.resume();
  api.drop=2;assert.equal(await client.play({type:'ROLL'}),false);client.stop();
  await second.reconnect();
  assert.equal(second.snapshot.game.decision.kind,'city');
  const write=storage.setItem,revision=second.snapshot.revision;
  if(mode==='quota')storage.setItem=()=>{throw new Error('quota');};
  api.offline=true;assert.equal(await second.play({type:'BUY'}),false);second.stop();
  storage.setItem=write;api.offline=false;
  const fresh=mode==='cached'?client:make({legacyStorage:mode==='quota'?tab:memory()});await fresh.resume();
  assert.equal(fresh.snapshot.revision,revision+1);
  assert.equal(fresh.snapshot.game.regions[3].owner,0);
  assert.equal(api.requests.filter(r=>r.body?.action?.type==='BUY').length,1);
 }
});
test('a stale poll cannot disconnect a confirmed move or reconnect a pending one',async t=>{
 for(const loseMove of [false,true]){
  const api=bridge(new RoomService()),release=Promise.withResolvers();
  const fetcher=async(url,options)=>{
   if(options.method==='GET'){
    const response=await api.fetcher(url,options);
    await release.promise;
    if(!loseMove)throw new TypeError('poll lost');
    return response;
   }
   return api.fetcher(url,options);
  };
  const c=createRoomClient({storage:memory(),fetcher});t.after(()=>c.stop());
  await c.create('Ведущий');
  const poll=c.reconnect();
  api.offline=loseMove;
  assert.equal(await c.command('ready',{ready:true}),!loseMove);
  release.resolve();await poll;
  assert.equal(c.connected,!loseMove);
  assert.equal(c.pending,loseMove);
  api.offline=false;await c.reconnect();
  assert.equal(c.snapshot.members[0].ready,true);
 }
});
test('late responses after leaving the screen cannot reopen the game',async t=>{
 const {client,make,api}=await game(t);client.stop();let release,updates=0;
 const restored=make({fetcher:async(...args)=>{const response=await api.fetcher(...args);await new Promise(r=>release=r);return response;},onUpdate:()=>updates++});
 const attempt=restored.resume();await new Promise(r=>setImmediate(r));restored.stop();release();await attempt;assert.equal(updates,0);assert.equal(restored.snapshot,null);
});
test('storage denial warns explicitly and keeps the session fallback usable',async t=>{
 const api=bridge(new RoomService()),legacyStorage=memory(),errors=[],blocked={getItem(){throw new Error('denied');},setItem(){throw new Error('denied');},removeItem(){}};
 const client=createRoomClient({storage:blocked,legacyStorage,fetcher:api.fetcher,onError:e=>errors.push(e)});t.after(()=>client.stop());await client.create('A');
 assert(client.active);assert(legacyStorage.getItem(key));assert(errors.some(e=>e.includes('Не закрывайте вкладку')));
});
test('a full browser store cannot hide the same tab’s unsent move on reload',async t=>{
 for(const partial of [false,true]){
  const {client,make,storage,api,legacyStorage,service}=await game(t);
  const write=storage.setItem,code=client.code,revision=service.get(code).revision;
  storage.setItem=(k,v)=>{
   if(!partial||k===key)throw new Error('quota');
   write(k,v);
  };
  api.offline=true;
  assert.equal(await client.play({type:'ROLL'}),false);client.stop();
  const request=JSON.parse(legacyStorage.getItem(key)).command.request;
  storage.setItem=write;api.offline=false;
  const fresh=make();await fresh.resume();
  assert.equal(fresh.snapshot.revision,revision+1);
  assert.deepEqual(fresh.snapshot.game.lastDice,[2,2]);
  assert.equal(api.requests.filter(r=>r.body?.request===request).length,1);
  assert.equal(JSON.parse(legacyStorage.getItem(key)).command,undefined);
 }
});
test('a damaged room shortcut falls back only to a valid record for that same room',async t=>{
 const service=new RoomService(),api=bridge(service),storage=memory(),host=service.create('Хозяин');
 const open=roomCode=>{const c=createRoomClient({storage,roomCode,fetcher:api.fetcher});t.after(()=>c.stop());return c;};
 const guest=open(host.code);await guest.join(host.code,'Друг');guest.stop();
 storage.setItem(key+'.'+host.code,'{');
 const other=service.create('Другой');
 storage.setItem(key+'.'+other.code,'{');
 assert.equal(open(other.code).active,false);
 const restored=open(host.code);await restored.resume();
 assert.equal(restored.snapshot?.you,guest.snapshot.you);
 assert.equal(api.requests.filter(r=>r.url.endsWith('/join')).length,1);
});
test('a guest reload retries a lost join once, without borrowing an account seat',async t=>{
 const service=new RoomService(),api=bridge(service),host=service.create('Ведущий'),tab=memory();
 const guest=()=>createRoomStorage(()=>tab,null,{inVk:true});
 const account=createRoomStorage(()=>tab,'123');
 account.setItem(key,JSON.stringify({code:host.code,token:host.token}));
 const open=()=>{
  const c=createRoomClient({storage:guest(),fetcher:api.fetcher,roomCode:host.code});
  t.after(()=>c.stop());return c;
 };
 const first=open();
 assert.equal(first.active,false);
 api.dropEntry=true;await first.join(host.code,'Гость');first.stop();
 assert.equal(first.entering,true);
 const restored=open();await restored.resume();
 assert.equal(restored.snapshot.you,1);
 assert.equal(restored.seatStorage,'tab');
 assert.equal(restored.snapshot.members.length,2);
 assert.equal(guest().getItem(key+'.entry'),null);
 const requests=api.requests.filter(r=>r.url.endsWith('/join'));
 assert.equal(requests.length,2);
 assert.equal(requests[0].body.seat,requests[1].body.seat);
 assert(await restored.leave());
 assert.equal(open().active,false);
 assert.equal(JSON.parse(account.getItem(key)).code,host.code);
});
test('guest recovery text follows actual storage availability, including a later write failure',async t=>{
 const service=new RoomService(),api=bridge(service),tab=memory(),notices=[];
 let blocked=false;
 const storage=createRoomStorage(()=>{if(blocked)throw new Error('unavailable');return tab;},null,{inVk:true});
 const client=createRoomClient({storage,fetcher:api.fetcher,onStorageWarning:notice=>notices.push(notice)});
 t.after(()=>client.stop());
 await client.create('Гость');
 const recovery=()=>roomScreen(null,{recovering:true,seatStorage:client.seatStorage});
 assert.equal(client.seatStorage,'tab');
 assert.match(recovery(),/Страницу можно обновить/);
 assert.equal(notices.length,1);
 blocked=true;
 assert(await client.command('ready',{ready:true}));
 assert.equal(client.seatStorage,'memory');
 assert.match(recovery(),/Не обновляйте/);
 assert.equal(notices.length,2);
 assert.match(notices[1],/не обновляйте/);
 assert.equal(client.connected,true);
 assert.equal(tab.getItem(key),null);
});
test('recovery screen offers reconnection, not a fresh seat, and includes no private credential',()=>{
 const html=roomScreen(null,{code:'ABC234',recovering:true,connected:false});
 assert(html.includes('roomReconnect'));assert(html.includes('ABC234'));assert(!html.includes('roomJoin'));assert(!html.includes('roomCreate'));assert(html.includes('Герой, карты и прогресс'));
});
test('losing the first join response and closing the tab recovers the existing seat',async t=>{
 const service=new RoomService(),host=service.create('Хозяин'),storage=memory(),api=bridge(service);
 const first=createRoomClient({storage,roomCode:host.code,fetcher:api.fetcher});t.after(()=>first.stop());
 api.dropEntry=true;await first.join(host.code,'Друг');first.stop();
 assert.equal(first.snapshot,null);
 assert.equal(service.get(host.code).members.length,2);
 const reopened=createRoomClient({storage,roomCode:host.code,fetcher:api.fetcher});t.after(()=>reopened.stop());
 assert(reopened.active);await reopened.resume();
 assert.equal(reopened.snapshot.you,1);
 assert.equal(reopened.snapshot.members.length,2);
 assert.equal(storage.getItem(key+'.entry.'+host.code),null);
});
test('losing the first create response recovers the same room after a fresh tab',async t=>{
 const service=new RoomService(),storage=memory(),api=bridge(service);
 const first=createRoomClient({storage,roomCode:'ZZZ999',fetcher:api.fetcher});t.after(()=>first.stop());
 api.dropEntry=true;await first.create('Хозяин');first.stop();
 const [original]=service.rooms.keys();
 const reopened=createRoomClient({storage,roomCode:'ZZZ999',fetcher:api.fetcher});t.after(()=>reopened.stop());await reopened.resume();
 assert.equal(reopened.code,original);
 assert.equal(service.rooms.size,1);
 assert.equal(storage.getItem(key+'.entry'),null);
});
test('a lost departure confirmation still returns to the menu and releases the seat',async t=>{
 const service=new RoomService(),storage=memory(),api=bridge(service);let left=0;
 const client=createRoomClient({storage,fetcher:api.fetcher,onLeft:()=>left++});t.after(()=>client.stop());
 await client.create('Хозяин');const code=client.code;api.drop=1;
 assert.equal(await client.leave(),true);assert.equal(left,1);
 assert.equal(client.active,false);assert.equal(storage.getItem(key+'.'+code),null);
});
test('a late poll cannot expire a seat while its departure confirmation is in flight',async t=>{
 for(const keepHost of [false,true]){
  const service=new RoomService(),storage=memory(),api=bridge(service),events=[];
  const host=keepHost&&service.create('Хозяин');
  const pollSent=Promise.withResolvers(),confirmLeave=Promise.withResolvers(),removed=Promise.withResolvers();
  const fetcher=async(url,options)=>{
   if(options.method==='GET'){
    pollSent.resolve();
    await removed.promise;
   }
   const response=await api.fetcher(url,options);
   if(url.endsWith('/command')){
    removed.resolve();
    await confirmLeave.promise;
   }
   return response;
  };
  const client=createRoomClient({storage,fetcher,onLeft:()=>events.push('left'),onExpired:()=>events.push('expired'),onError:e=>events.push(e)});
  t.after(()=>client.stop());
  if(keepHost)await client.join(host.code,'Друг');else await client.create('Хозяин');
  const poll=client.reconnect();
  await pollSent.promise;
  const leaving=client.leave();
  await poll;
  confirmLeave.resolve();
  const accepted=await leaving;
  assert.deepEqual(events,['left']);
  assert.equal(accepted,true);
  assert.equal(storage.records.size,0);
 }
});
test('two VK seats can leave the same lobby revision and clear both shortcuts independently',async t=>{
 const service=new RoomService(),browser=memory(),session=memory(),api=bridge(service),errors=[],exits=[];
 const clients=['101','202'].map(id=>{
  const client=createRoomClient({storage:createRoomStorage(()=>browser,id),legacyStorage:createRoomStorage(()=>session,id),
   fetcher:api.fetcher,onError:e=>errors.push(e),onLeft:()=>exits.push(id)});
  t.after(()=>client.stop());
  return client;
 });
 const [host,guest]=clients;
 await host.create('Ведущий');
 await guest.join(host.code,'Друг');
 await host.reconnect();
 assert.equal(host.snapshot.revision,guest.snapshot.revision);
 assert.deepEqual(await Promise.all(clients.map(c=>c.leave())),[true,true]);
 assert.deepEqual(errors,[]);
 assert.deepEqual(exits.sort(),['101','202']);
 assert.equal(service.rooms.size,0);
 assert.equal(browser.records.size,0);
 assert.equal(session.records.size,0);
});
test('an action rejected by the rules clears the queue and keeps the valid turn playable',async t=>{
 const {client,errors}=await game(t);
 assert.equal(await client.play({type:'BUY'}),false);
 assert.equal(client.pending,false);
 assert.equal(client.connected,true);
 assert(errors.length);
 assert.equal(await client.play({type:'ROLL'}),true);
});

test('returning to menu releases only the completed room shortcut and keeps its results by invite',async t=>{
 const {service,client,make,storage,legacyStorage}=await game(t);
 const code=client.code,room=service.get(code);
 assert.equal(client.exitFinished(),false);
 assert.equal(client.active,true);
 room.game.phase='finished';room.game.winner=1;room.revision++;
 await client.reconnect();
 const final=client.snapshot.game;
 assert.equal(final.phase,'finished');
 assert.equal(client.exitFinished(),true);
 assert.equal(client.active,false);
 assert.equal(client.snapshot,null);
 for(const target of [storage,legacyStorage]){
  assert.equal(target.getItem(key),null);
  assert.ok(target.getItem(key+'.'+code));
 }
 const next=make();
 assert.equal(next.active,false);
 await next.create('Ещё партия');
 assert.notEqual(next.code,code);
 assert.equal(next.snapshot.started,false);
 next.stop();
 const byInvitation=make({roomCode:code});
 await byInvitation.resume();
 assert.equal(byInvitation.snapshot.game.network.viewer,final.network.viewer);
 assert.equal(byInvitation.snapshot.game.winner,final.winner);
 assert.deepEqual(byInvitation.snapshot.game.players,final.players);
 assert.equal(client.exitFinished(),false);
});

test('connection badge follows the player who must respond and stops waiting at the finish',async t=>{
 const {client}=await game(t),s=structuredClone(client.snapshot.game);
 s.phase='decision';s.decision={actor:0,recipient:1};s.network.members[1].connected=false;
 assert.match(roomBadge(s),/Ожидаем подключения/);
 s.phase='finished';s.network.connected=false;
 assert.match(roomBadge(s),/Партия завершена/);
 assert.doesNotMatch(roomBadge(s),/Ожидаем|Восстанавливаем/);
});
