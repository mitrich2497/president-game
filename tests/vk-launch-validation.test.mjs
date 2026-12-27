import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {authorizeVkLaunch} from '../worker/vk-launch.js';
import {roomApi} from '../worker/index.js';
import {multiplayerHandler,RoomService} from '../multiplayer.mjs';
import {verifyVkLaunch} from '../web/vk-launch-validation.js';
import {VK_APP_ID} from '../web/vk-platform.js';

const secret='test-only-placeholder';
const now=1800000000000;
const origin='https://mitrich2497.github.io',apiOrigin='https://game.example';
function signed({user='123',app=VK_APP_ID,ts=now/1000}={}){
 const payload='vk_access_token_settings=&vk_app_id='+app+'&vk_custom=one%20two%2C%2B%26&vk_ts='+ts+'&vk_user_id='+user;
 const sign=createHmac('sha256',secret).update(payload).digest('base64url');
 // Intentionally unsorted and with a space encoded as '+' during transport.
 return 'vk_user_id='+user+'&sign='+sign+'&vk_app_id='+app+'&vk_ts='+ts+'&vk_custom=one+two%2C%2B%26&vk_access_token_settings=';
}
const entry=launch=>new URL(origin+'/president-game/vk.html?test=0&room=ABC234&'+launch+'#room=ABC234');

test('only signed, current parameters for this game authorize a VK profile',()=>{
 const launch=signed();
 assert.deepEqual(authorizeVkLaunch({launch:launch+'&room=OTHER2'},secret,now),{userId:'123'});
 for(const invalid of [
  undefined,{},'',launch.replace('123','124'),launch.replace('one','two'),launch.replace('sign=','other='),
  launch+'&vk_custom=two',launch+'&sign=',launch+'&vk_user_id=123',launch+'&vk_app_id='+VK_APP_ID,
  signed({user:'0'}),signed({app:'999'}),signed({ts:now/1000-3601}),signed({ts:now/1000+301})
 ]){
  assert.throws(()=>authorizeVkLaunch({launch:invalid},secret,now),{status:401});
 }
 assert.throws(()=>authorizeVkLaunch({launch},'',now),{status:503});
});

test('the Pages request never forwards local fields, credentials, referrer or room code',async()=>{
 const writes=[];
 const env={VK_APP_SECRET:secret,DB:{prepare:()=>({bind:(...args)=>{writes.push(args);return {first:()=>({count:1})};}})}};
 let requests=0;
 const fetcher=async(url,options)=>{
  requests++;
  assert.equal(url,apiOrigin+'/api/vk/launch');
  assert.equal(options.credentials,'omit');
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.equal(options.redirect,'error');
  assert.deepEqual(JSON.parse(options.body),{launch:signed()});
  const response=await roomApi(new Request(url,{...options,headers:{...options.headers,origin}}),env,{now});
  assert.equal(response.headers.get('access-control-allow-origin'),origin);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.deepEqual(await response.clone().json(),{userId:'123'});
  return response;
 };
 assert.equal(await verifyVkLaunch(entry(signed()),{apiOrigin,fetcher}),'123');
 assert.equal(requests,1);
 assert.equal(writes.length,1);
 assert.match(writes[0][0],/^[a-f0-9]{64}$/);
 assert.deepEqual(writes[0].slice(1),[now+120000]);
});

test('no account access on timeout, missing signature, unexpected profile or old server',async()=>{
 let requests=0;
 const fetcher=async()=>{requests++;return Response.json({userId:'999'});};
 for(const launch of ['','vk_app_id='+VK_APP_ID,'vk_user_id=123&vk_app_id='+VK_APP_ID,signed()+'&vk_user_id=2']){
  assert.equal(await verifyVkLaunch(entry(launch),{fetcher}),null);
 }
 assert.equal(requests,0);
 assert.equal(await verifyVkLaunch(entry(signed()),{fetcher}),null);
 for(const status of [401,404,429,503]){
  assert.equal(await verifyVkLaunch(entry(signed()),{fetcher:async()=>Response.json({userId:'123'},{status})}),null);
 }
 const waitForAbort=(_,options)=>new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason)));
 assert.equal(await verifyVkLaunch(entry(signed()),{fetcher:waitForAbort,timeoutMs:10}),null);
});

test('the hosted launch endpoint enforces origin, HTTP method and request limits without returning launch data',async()=>{
 let count=0;
 const env={DB:{prepare:()=>({bind:()=>({first:()=>({count:++count})})})}};
 const request=async(method='POST',site=origin,launch=signed())=>roomApi(new Request(apiOrigin+'/api/vk/launch',{
  method,headers:{'Content-Type':'application/json',origin:site},body:method==='POST'?JSON.stringify({launch}):undefined
 }),env,{now});
 assert.equal((await request('GET')).status,405);
 assert.equal((await request('POST','https://other.example')).status,403);
 assert.equal((await request('POST',origin,'x'.repeat(8192))).status,413);
 assert.equal((await request()).status,503);
 env.VK_APP_SECRET=secret;
 const invalid=await request('POST',origin,signed().replace('123','777'));
 assert.equal(invalid.status,401);
 assert.doesNotMatch(await invalid.text(),/777|sign|test-only-placeholder/);
 count=20;
 assert.equal((await request()).status,429);
});

test('local HTTP server and browser agree on the same VK launch response',async t=>{
 const server=createServer(multiplayerHandler(new RoomService(),{vkAppSecret:secret}));
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 t.after(()=>server.close());
 const apiOrigin='http://127.0.0.1:'+server.address().port;
 const launch=signed({ts:Math.floor(Date.now()/1000)});
 assert.equal(await verifyVkLaunch(entry(launch),{apiOrigin}),'123');
 assert.equal(await verifyVkLaunch(entry(launch.replace('123','124')),{apiOrigin}),null);
});
