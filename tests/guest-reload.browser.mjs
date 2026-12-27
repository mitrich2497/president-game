// With a local server running: node tests/guest-reload.browser.mjs http://127.0.0.1:4175/ [chromium|webkit]
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import {RoomService,multiplayerHandler} from '../multiplayer.mjs';
import {VK_ENTRY_PATH} from '../web/vk-platform.js';

const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const source=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(source.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(source.hostname));
const engine=process.argv[3]||'chromium';
assert(['chromium','webkit'].includes(engine));

// Keep room credentials in memory. Serve the real local UI under the same
// origin as an isolated room service. A 1 + 2 roll always lands in Voronezh.
let dice=0;
const service=new RoomService({die:()=>1+dice++%2});
const api=multiplayerHandler(service,{vkAppSecret:''});
const server=http.createServer(async(req,res)=>{
 if(await api(req,res))return;
 if(req.method!=='GET'||!req.url.startsWith('/'))return res.writeHead(404).end();
 const path=req.url.split('?')[0];
 http.get(source.origin+path,upstream=>{
  res.writeHead(upstream.statusCode,{'content-type':upstream.headers['content-type']||'application/octet-stream'});
  // The Pages build points to the live service. Override it only in this response.
  if(path===VK_ENTRY_PATH){
   let html='';
   upstream.setEncoding('utf8');
   upstream.on('data',chunk=>{html+=chunk;});
   upstream.on('end',()=>res.end(html.replace(/<meta name="president-room-server" content="[^"]+">/,
    '<meta name="president-room-server" content="http://127.0.0.1:'+server.address().port+'/">')));
   return;
  }
  upstream.pipe(res);
 }).on('error',()=>res.writeHead(502).end());
});
const browser=await ({chromium,webkit})[engine].launch();
try{
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port;
 const pages=[],hands=[],views=[],errors=[];
 const roles=['elizabeth','stolypin'];
 for(let i=0;i<2;i++){
  const context=await browser.newContext({viewport:i?{width:390,height:844}:{width:1440,height:900},
   isMobile:!!i,hasTouch:!!i,locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage();
  pages.push(page);
  page.setDefaultTimeout(15000);
  await page.context().route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.context().routeWebSocket('**/*',socket=>socket.close());
  await page.addInitScript(()=>{
   Object.defineProperty(document,'fullscreenEnabled',{value:false});
   localStorage.setItem('president.sound.v1','off');
  });
  page.on('pageerror',err=>errors.push(err.name));
  page.on('response',async response=>{
   const path=new URL(response.url()).pathname;
   if(!path.startsWith('/api/'))return;
   if(!response.ok())return errors.push('API '+response.status());
   const data=await response.json().catch(()=>null);
   if(!data?.game)return;
   const game=data.game;
   if(data.you!==i||game.network.viewer!==i||game.players.length!==2||'decks' in game||
     !game.players[1-i].hand.every(card=>card===null))errors.push('Unexpected viewer or private cards');
   const own=game.players[i].hand;
   if(own.length!==2||!own.every(Boolean))errors.push('Missing private hand');
   if(!hands[i])hands[i]=own;
   if(!own.every((card,n)=>card===hands[i][n]))errors.push('Hand changed on reconnect');
   views[i]={current:game.current,position:game.players[0].position,revision:data.revision};
  });
 }
 const both=fn=>Promise.all(pages.map(fn));
 const button=(page,action)=>page.locator('[data-action="'+action+'"]:visible').first();
 const press=(page,action)=>button(page,action)[page===pages[1]?'tap':'click']();
 const [host,guest]=pages;
 const entry=async page=>{
  await press(page,'multiplayer');
  await page.locator('#room-name').waitFor();
 };
 const lobby=async page=>page.locator('.grand-lobby[data-count="2"]').waitFor();
 const join=async()=>{
  await both(entry);
  await host.fill('#room-name','Игрок А');
  await press(host,'roomCreate');
  const code=(await host.locator('#copyBtn span').textContent()).trim().slice(-6);
  assert(/^[A-Z2-9]{6}$/.test(code));
  await guest.fill('#room-name','Игрок Б');
  await guest.fill('#room-code',code);
  await press(guest,'roomJoin');
  await both(lobby);
 };
 const reload=page=>page.reload({waitUntil:'domcontentloaded'});
 await both(page=>page.goto(origin+VK_ENTRY_PATH,{waitUntil:'domcontentloaded'}));
 await join();
 await both(page=>press(page,'roomBack'));
 await both(page=>button(page,'multiplayer').waitFor());
 assert.equal(service.rooms.size,0,'Lobby not released');
 await both(reload);
 await join();
 for(const [i,page] of pages.entries()){
  await press(page,'roomBallot');
  await page.locator('[data-action="previewHero"][data-persona="'+roles[i]+'"]:visible').click();
  await press(page,'electRoomHero');
  await both(p=>p.locator('#print-'+i+'[data-hero="'+roles[i]+'"]').waitFor());
 }
 await both(page=>press(page,'roomReady'));
 await button(host,'roomStart').waitFor();
 await both(reload);
 await both(async(page,i)=>{
  await lobby(page);
  await page.locator('.print.is-me[data-hero="'+roles[i]+'"] .status.ready').waitFor();
  assert.equal(await page.locator('.print .status.ready').count(),2);
 });
 // A different tab in the very same browser profile must not inherit the seat.
 const fresh=await guest.context().newPage();
 await fresh.goto(guest.url(),{waitUntil:'domcontentloaded'});
 await fresh.locator('#room-code').waitFor();
 assert.equal(await fresh.locator('.grand-lobby').count(),0);
 await fresh.close();
 console.log(engine,'Both lobby seats, candidates and readiness restored. Empty lobby released.');
 await press(host,'roomStart');
 const board=async page=>page.locator('.study .board-window').waitFor();
 const checkHands=async()=>{
  await both(async(page,i)=>{
   await press(page,'cards');
   await page.locator('.ch-grid').waitFor();
   const ids=await page.locator('.ch-grid .ch-card .ch-picture').evaluateAll(nodes=>nodes.map(el=>el.dataset.art));
   assert(ids.length===2&&ids.every((id,n)=>id===hands[i]?.[n]),'Unexpected cards in the UI');
   await page.locator('#dialog [data-action="close"]:visible').first().click();
  });
  assert.equal(new Set(hands.flat()).size,4);
 };
 await both(board);
 await checkHands();
 await press(host,'roll');
 await host.locator('.offer-pass:visible').click();
 await guest.locator('[data-action="roll"]:visible:enabled').first().waitFor();
 await both(reload);
 await both(board);
 await checkHands();
 assert(await button(host,'roll').isDisabled());
 assert(await button(guest,'roll').isEnabled());
 assert.deepEqual(views[0],views[1]);
 assert.equal(views[0].current,1);
 assert.equal(views[0].position,3);
 assert.equal(service.rooms.size,1);
 assert.equal(dice,2);
 assert.deepEqual(errors,[]);
 console.log(engine,'A single roll, handoff, reloaded positions and private hands passed.');
}finally{
 await browser.close();
 server.close();
 server.closeAllConnections();
}
