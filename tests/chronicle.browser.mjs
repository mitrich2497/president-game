// Local web/ server only. One page, two projections from a real in-memory room.
import assert from 'node:assert/strict';
import {RoomCore} from '../multiplayer-core.mjs';
import {CITY_BY_ID,PERSONAS} from '../web/engine.js';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';

const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
url.search='?test=1&news=demo';
const output=process.env.CHRONICLE_CAPTURES;
if(output)await mkdir(output,{recursive:true});

function purchases(){
 const dice=[1,2,2,3],room=new RoomCore({die:()=>dice.shift()});
 const a=room.create('Первый'),{code}=a,users=[a,room.join(code,'Второй')];
 let serial=0;
 const command=(i,kind,fields={})=>room.command(code,users[i].token,{
  kind,revision:room.get(code).revision,request:'chronicle-'+(++serial),...fields
 });
 command(0,'hero',{persona:'lenin'});
 for(const i of [0,1])command(i,'ready',{ready:true});
 command(0,'start');
 const snapshot=()=>users.map(u=>room.poll(code,u.token).game);
 const sequence=[snapshot()];
 for(const i of [0,1]){
  for(const type of ['ROLL','BUY','END_TURN']){
   command(i,'action',{action:{type}});
   if(type!=='ROLL')sequence.push(snapshot());
  }
 }
 return sequence;
}

const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ru-RU',reducedMotion:'reduce'});
 page.setDefaultTimeout(12000);
 const errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const local=route=>new URL(route.request().url()).origin===url.origin?route.continue():route.abort();
 await page.route('**/*',local);
 const card=page.locator('.world-news-card:visible');
 const shot=async name=>{if(output)await page.screenshot({path:join(output,name+'.png')})};
 const check=async label=>{
  await card.waitFor();
  const issues=await card.evaluate(async el=>{
   await document.fonts.ready;
   await Promise.all([...el.querySelectorAll('img')].map(img=>img.decode()));
   const rect=node=>node.getBoundingClientRect(),box=rect(el);
   const failures=[];
   if(box.x<0||box.y<0||box.right>innerWidth+1||box.bottom>innerHeight+1)failures.push('card off screen');
   if(document.body.classList.contains('vk-launch')&&box.y<50)failures.push('VK menu');
   for(const node of el.querySelectorAll('button,strong,b,.chronicle-header,.chronicle-name,.chronicle-stat span,.chronicle-place small,.chronicle-investment span,.world-news-timer')){
    const r=rect(node),name=node.textContent||node.className;
    if(r.left<box.left||r.right>box.right||r.bottom>box.bottom||r.top<box.top)failures.push('outside '+name);
    if(node.scrollWidth>node.clientWidth+1)failures.push('clipped '+name);
    if(node.matches('button')){
     const hit=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5);
     if(!node.contains(hit))failures.push('covered '+name);
     if(r.height<34)failures.push('tiny '+name);
    }
   }
   for(const node of el.querySelectorAll('.chronicle-stat,.chronicle-profile,.chronicle-heading,.chronicle-place,.chronicle-actions,.chronicle-investment')){
    const r=rect(node);
    for(const text of node.querySelectorAll('b,strong,.chronicle-name,button')){
     const inner=rect(text);
     if(inner.x<r.x-1||inner.right>r.right+1||inner.y<r.y-2||inner.bottom>r.bottom+2)failures.push('overlap '+text.textContent);
    }
   }
   return failures;
  });
  assert.deepEqual(issues,[],label+' '+issues.join(', '));
 };
 const go=async()=>{
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.locator('#campaign-news .world-news-card').waitFor();
 };
 const key=value=>page.keyboard.press(value);
 const focused=()=>page.evaluate(()=>document.activeElement?.dataset.action);
 await go();
 await key('Tab');
 assert.equal(await focused(),'newsDismiss');
 await key('Shift+Tab');
 assert.equal(await focused(),'log');
 await key('Tab');await key('Tab');
 assert.equal(await focused(),'newsSettings');
 await page.locator('.world-news-timer').filter({hasText:'Пауза'}).waitFor();
 await key('Enter');
 await page.locator('.edition-news-page [data-action=newsPreview]').tap();
 await check('preview');
 await shot('preview');
 await key('Escape');
 await page.locator('.edition-news-page').waitFor();
 await go();
 await card.locator('[data-action=log]').tap();
 await page.locator('.salon-journal [data-tab=news][aria-pressed=true]').waitFor();
 await key('Escape');
 await page.locator('#dialog').waitFor({state:'hidden'});

 // The same server actions must show up once, only for the other seat.
 await page.evaluate(async()=>{
  const {createNewsOverlay}=await import('./news-ui.js');
  document.querySelector('#campaign-news').id='previous-news';
  globalThis.testOverlay=createNewsOverlay({document});
 });
 const frames=purchases();
 for(const seat of [0,1]){
  await page.evaluate(()=>testOverlay.reset());
  for(const [index,frame] of frames.entries()){
   const seen=await page.evaluate(game=>{
    testOverlay.sync(game,{format:'full',enabled:true,duration:3});
    return testOverlay.host.hidden?null:testOverlay.host.querySelector('.chronicle-place strong').textContent;
   },frame[seat]);
   assert.equal(seen,seat===1&&index===1?'Воронеж':seat===0&&index===3?'Ярославль':null);
   if(seen){
    if(output&&seat===1){await check('online');await shot('online');}
    await key('Escape');
   }
  }
 }
 const show=async(event={},settings={})=>page.evaluate(({game,event,settings})=>{
  testOverlay.reset();
  game.news=[{...game.news[0],round:7,...event}];
  if(event.kind==='victory'){
   game.phase='finished';game.winner=game.news[0].actor;
   game.players[game.winner].cash=15000.5;
  }
  testOverlay.sync(game,{format:'full',duration:10,...settings});
 },{game:frames[1][1],event,settings});
 const devices=[[1440,900],[1024,640],[768,1024],[390,844],[360,640],[320,568],[320,480],[844,390],[480,320]];
 const cases=[{}, {kind:'capture',position:47,persona:'elizabeth',level:'regional_office',previousOwner:1,count:3,limit:3},
  {kind:'office',position:15,level:'regional_office',persona:'kerensky',cost:2000},
  {kind:'hq',position:21,level:'headquarters',persona:'catherine',cost:null},
  {kind:'victory',position:null}];
 for(const [width,height] of devices){
  const size=width+'x'+height;
  await page.setViewportSize({width,height});
  for(const vk of width===1440?[false]:[false,true]){
   // Reduced motion must snap directly to the new safe area, even on the
   // frame where the viewport or a native toolbar changes size.
   await page.evaluate(on=>document.body.classList.toggle('vk-launch',on),vk);
   for(const [i,event] of cases.entries()){
    await show(event);
    await check(size+' '+(event.kind||'acquire')+(vk?' VK':''));
    if(!i&&(!vk||width===320&&height===480||width===480))await shot(size+(vk?'-vk':''));
    if(i===1&&!vk&&width===390)await shot('takeover');
   }
  }
 }
 // Include the longest surnames as well as every place on the board.
 const cities=Object.keys(CITY_BY_ID),actors=Object.keys(PERSONAS);
 for(const [i,pos] of cities.entries()){
  await show({position:+pos,persona:actors[i%actors.length]});
  await check('city '+pos);
 }
 await show({},{format:'compact'});
 await page.locator('#campaign-news .campaign-news-card').waitFor();
 await show({kind:'infrastructure',previousOwner:1,count:1,limit:3});
 await page.locator('#campaign-news .works-notice').waitFor();
 await show({},{duration:3});
 const button=card.locator('.chronicle-ok');
 const touch={pointerType:'touch',pointerId:6,clientX:240,clientY:260};
 await button.dispatchEvent('pointerdown',touch);
 await page.waitForTimeout(3250);
 assert.equal(await card.locator('.world-news-timer').textContent(),'Пауза');
 await button.dispatchEvent('pointercancel',touch);
 await card.waitFor({state:'hidden',timeout:5500});
 await show();
 await key('Enter');
 await card.waitFor({state:'hidden'});

 // Test a real touch on the painting rather than just a button. It should
 // hold the clock until release and let a horizontal swipe dismiss it.
 if(browser.browserType()===chromium){
  const cdp=await page.context().newCDPSession(page);
  const touchAt=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:150,id:0}]:[]});
  await show();
  await touchAt('touchStart',70);
  const progress=()=>card.locator('.news-lifetime i').evaluate(el=>el.style.transform);
  await card.locator('.world-news-timer').filter({hasText:'Пауза'}).waitFor();
  const held=await progress();
  await page.waitForTimeout(350);
  assert.equal(await progress(),held);
  await touchAt('touchMove',170);
  await touchAt('touchEnd');
  await card.waitFor({state:'hidden'});
  await cdp.detach();
 }
 await show();
 const animations=()=>card.evaluate(el=>[
  getComputedStyle(el.querySelector('.chronicle-rule'),'::before').animationName,
  getComputedStyle(el.querySelector('.chronicle-stat b')).animationName,
  getComputedStyle(el.querySelector('.chronicle-medallion img')).animationName
 ]);
 assert.deepEqual(await animations(),['none','none','none']);
 await page.emulateMedia({reducedMotion:'no-preference'});
 await show();
 assert.deepEqual(await animations(),['chronicle-gild','chronicle-figures','none']);
 await page.evaluate(()=>document.body.classList.add('reduce-motion'));
 assert.deepEqual(await animations(),['none','none','none']);
 await page.evaluate(()=>testOverlay.dispose());
 await page.close();

 // Check a desktop mouse separately from the touch viewport.
 const desktop=await browser.newPage({viewport:{width:1440,height:900},locale:'ru-RU',reducedMotion:'reduce'});
 desktop.setDefaultTimeout(10000);
 desktop.on('pageerror',e=>errors.push(String(e)));
 await desktop.route('**/*',local);
 await desktop.goto(url.href,{waitUntil:'domcontentloaded'});
 const display=desktop.locator('#campaign-news .world-news-card');
 await display.hover();
 await display.locator('.world-news-timer').filter({hasText:'Пауза'}).waitFor();
 if(output)await desktop.screenshot({path:join(output,'desktop-hover.png')});
 await desktop.mouse.move(4,4);
 await display.locator('.world-news-timer').filter({hasText:/\d+ с/}).waitFor();
 await display.locator('.chronicle-ok').click();
 await display.waitFor({state:'hidden'});
 assert.deepEqual(errors,[]);
 console.log('Chronicle passed for both seats, VK insets, all cities, controls, timer and preview.');
}finally{await browser.close()}
