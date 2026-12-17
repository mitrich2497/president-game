import test from 'node:test';
import assert from 'node:assert/strict';
import {startVkBridge,createVkPlatform} from '../web/vk-platform.js';

function frame(send){
 const host=Object.assign(new EventTarget(),{parent:{}});
 let listener;
 const sdk={isEmbedded:()=>true,subscribe:fn=>{listener=fn;},send};
 const settings=(origin='https://vk.ru',source=host.parent)=>host.dispatchEvent(
  Object.assign(new Event('message'),{source,origin,data:{type:'VKWebAppSettings',frameId:12}}));
 return {host,sdk,settings,invite:()=>listener({detail:{type:'VKWebAppChangeFragment',data:{location:'/room/ABC234'}}})};
}

test('VK can initialize before the game and pass an invitation to it exactly once',async t=>{
 const calls=[],visits=[];
 const {host,sdk,invite,settings}=frame(async method=>{calls.push(method);return {result:true};});
 const session=startVkBridge(sdk,host);
 invite();
 await session.ready;
 assert.equal(startVkBridge(sdk,host),session);
 settings();
 t.after(()=>delete globalThis.window);
 globalThis.window=host;
 const platform=createVkPlatform({url:new URL('https://game.example/vk.html?vk_app_id=54891960'),
  loadBridge:async()=>sdk,onRoomInvitation:code=>visits.push(code)});
 await platform.ready;
 assert.deepEqual(visits,['ABC234']);
 assert.equal(session.pendingLocation,null);
 assert.deepEqual(calls,['VKWebAppInit']);
});

test('a late frame identifier can retry a pending init only from the VK parent',async()=>{
 let count=0;
 const {host,sdk,settings}=frame(()=>++count===1?new Promise(()=>{}):Promise.resolve({result:true}));
 const session=startVkBridge(sdk,host);
 settings('https://vk.ru.invalid');
 settings('https://vk.com',{});
 assert.equal(count,1);
 settings('https://m.vk.ru');
 await session.ready;
 settings();
 assert.equal(count,2);
});

test('losing both replies releases startup after one retry and no further calls',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let count=0;
 const {host,sdk}=frame(()=>{count++;return new Promise(()=>{});});
 const session=startVkBridge(sdk,host);
 assert.equal(count,1);
 t.mock.timers.tick(1800);
 assert.equal(count,2);
 t.mock.timers.tick(1800);
 await session.ready;
 t.mock.timers.tick(30000);
 assert.equal(count,2);
});

test('opening the public link outside VK never sends a bridge request',()=>{
 const {host,sdk}=frame(()=>assert.fail('standalone page sent an init'));
 sdk.isEmbedded=()=>false;
 assert.equal(startVkBridge(sdk,host),null);
});
