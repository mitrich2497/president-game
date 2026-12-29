// node tests/city-deals-online.browser.mjs [chromium|webkit]
// No background server, persisted room or external origin is required.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {extname} from 'node:path';
import {RoomService,multiplayerHandler} from '../multiplayer.mjs';

const engine=process.argv[2]||'chromium';
assert(['chromium','webkit'].includes(engine));
const playwright=process.env.PLAYWRIGHT_MODULE?await import(process.env.PLAYWRIGHT_MODULE):createRequire(import.meta.url)('playwright');
const browser=await playwright[engine].launch();
const dice=[2,3,1,2,1,2,1,3,1,3];
const service=new RoomService({die:()=>dice.shift()});
const api=multiplayerHandler(service,{vkAppSecret:''});
const root=new URL('../web/',import.meta.url);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json',
 '.woff2':'font/woff2','.ttf':'font/ttf','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const server=createServer(async(req,res)=>{
 if(await api(req,res))return;
 try{
  const {pathname}=new URL(req.url,'http://127.0.0.1');
  const file=new URL(pathname==='/'?'index.html':'.'+pathname,root);
  if(req.method!=='GET'||!file.href.startsWith(root.href))return res.writeHead(404).end();
  const content=await readFile(file);
  res.writeHead(200,{'Content-Type':types[extname(file.pathname)]||'application/octet-stream'}).end(content);
 }catch{res.writeHead(404).end();}
});

try{
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port;
 // Use real seat tokens and play through the first round on the server.
 // The seller buys Yaroslavl. Both other candidates pass on Voronezh.
 const seller=service.create('Продавец'),{code}=seller;
 const seats=[seller,service.join(code,'Наблюдатель'),service.join(code,'Покупатель')];
 const room=()=>service.get(code);
 const prepare=(i,kind,fields)=>service.command(code,seats[i].token,{
  kind,request:'prepare-'+room().revision,revision:room().revision,...fields
 });
 seats.forEach((_,i)=>prepare(i,'ready',{ready:true}));
 prepare(0,'start');
 for(const i of [0,1,2]){
  prepare(i,'action',{action:{type:'ROLL'}});
  if(!i)prepare(i,'action',{action:{type:'BUY'}});
  prepare(i,'action',{action:{type:'END_TURN'}});
 }
 assert.equal(room().game.regions[5].owner,0);
 const errors=[];
 const pages=await Promise.all(seats.map(async({token},i)=>{
  const mobile=i===2;
  const localStorage=[
   {name:'president.room.v1',value:JSON.stringify({code,token})},
   {name:'president.sound.v1',value:'off'},
   {name:'president.motion.v1',value:'reduced'}
  ];
  const context=await browser.newContext({
   viewport:mobile?{width:390,height:844}:{width:1440,height:900},
   locale:'ru-RU',isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',reducedMotion:'reduce',
   storageState:{cookies:[],origins:[{origin,localStorage}]}
  });
  await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await context.routeWebSocket('**/*',socket=>socket.close());
  const page=await context.newPage();
  page.setDefaultTimeout(30000);
  await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}));
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',response=>{
   if(!response.ok()&&response.url().startsWith(origin+'/api/'))errors.push('API '+response.status());
  });
  await page.goto(origin+'/?room='+code,{waitUntil:'domcontentloaded'});
  await page.locator('.study .board-window').waitFor();
  return page;
 }));
 const [host,observer,buyer]=pages;
 const press=(page,selector)=>page.locator(selector+':visible:enabled').first()[page===buyer?'tap':'click']();
 const snapshot=async(page,revision)=>{
  const response=await page.waitForResponse(async r=>{
   if(!r.url().startsWith(origin+'/api/rooms/'+code)||!r.ok())return false;
   const data=await r.json().catch(()=>null);
   return !!data?.game&&data.revision===revision;
  });
  const data=await response.json();
  assert.equal(data.you,pages.indexOf(page));
  assert.equal(data.game.cityOfferSerial,undefined);
  assert.equal(data.game.decks,undefined);
  return data;
 };
 function privateView(data){
  assert.doesNotMatch(JSON.stringify(data),/cityOffers?|cityInbox|replySeller|CITY_(OFFER|CANCEL|REPLY)|\b977\b/);
 }
 async function step(page,selector,type){
  const revision=room().revision+1;
  const [views]=await Promise.all([Promise.all(pages.map(p=>snapshot(p,revision))),press(page,selector)]);
  assert.equal(room().event.action.type,type);
  privateView(views[1]);
  if(views[2].game.current!==2)privateView(views[2]);
  assert.equal(await observer.locator('.office-deals').count(),0);
  return views;
 }
 // A hidden offer must not dismiss a bystander's open cabinet.
 await press(observer,'.mast-office');
 await observer.locator('[data-office=summary]').waitFor();
 await press(host,'.mast-office');
 await press(host,'[data-office=deals]');
 await press(host,'[data-deal=private]');
 await host.locator('[data-deal=buyer]').selectOption('2');
 await host.locator('[data-deal=price]').fill('977');
 const sent=await step(host,'[data-deal=offer]','CITY_OFFER');
 assert.deepEqual(sent[0].game.cityOffers,[{id:1,buyer:2,seller:0,position:5,price:977}]);
 assert.equal(sent[1].event,null);
 assert.equal(sent[2].event,null);
 await press(observer,'[data-office=back]');
 await host.locator('[data-deal=cancel]').waitFor();
 await press(host,'[data-deal=back]');
 await press(host,'[data-office=back]');
 for(const actor of [host,observer]){
  await step(actor,'[data-action=roll]','ROLL');
  await step(actor,'.offer-pass','END_TURN');
 }
 const prompt=async()=>{
  await buyer.locator('[data-deal=accept]:enabled').waitFor();
  const dialog=buyer.locator('dialog[open] .office-deals');
  assert.match(await dialog.innerText(),/Ярославль/);
  assert.match(await dialog.innerText(),/977\s*млн/);
  assert.equal(await buyer.locator('[data-deal=decline]').count(),1);
  assert.equal(room().game.current,2);
  assert.deepEqual(room().game.cityInbox,[1]);
 };
 await prompt();
 await buyer.keyboard.press('Escape');
 await prompt();
 const [rejoined]=await Promise.all([snapshot(buyer,room().revision),buyer.reload({waitUntil:'domcontentloaded'})]);
 assert.deepEqual(rejoined.game.cityInbox,[1]);
 assert.deepEqual(rejoined.game.cityOffers,sent[0].game.cityOffers);
 await prompt();
 const paid=await step(buyer,'[data-deal=accept]','CITY_REPLY');
 assert.equal(paid[1].event,null);
 for(const {game} of paid){
  assert.deepEqual(game.regions[5],{owner:2,level:'base',rentCollected:0});
  assert.deepEqual(game.players.map(p=>p.cash),[2477,2000,1023]);
  assert.equal(game.cityInbox,undefined);
  assert.equal(game.cityOffers,undefined);
 }
 await buyer.locator('dialog[open]').waitFor({state:'hidden'});
 await buyer.locator('[data-action=roll]:visible:enabled').first().waitFor();
 await press(buyer,'.mast-office');
 await press(buyer,'[data-office=summary]');
 await buyer.locator('.ledger-item[data-city="5"]').waitFor();
 assert.equal(await buyer.locator('#held-total').textContent(),'1');
 assert.equal(dice.length,0);
 assert.deepEqual(errors,[]);
 console.log(engine,'Three isolated seats passed. Offer stayed private, survived a reload and transferred Yaroslavl before the roll.');
}finally{
 await browser.close();
 server.close();
 server.closeAllConnections();
}
