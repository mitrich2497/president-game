// Run against a local copy of the development or Pages build. No live room calls.
import assert from 'node:assert/strict';
import {vkRoomInvite} from '../web/vk-platform.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const source=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(source.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(source.hostname));
const engine=process.argv[3]||'chromium';
const browser=await ({chromium,webkit}[engine]).launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.setDefaultTimeout(15000);
 let release;
 const delay=new Promise(resolve=>release=resolve);
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.pathname==='/api/info'){
   await delay;
   return route.fulfill({json:{hosted:true},headers:{'Access-Control-Allow-Origin':'*'}});
  }
  if(u.origin!==source.origin||u.pathname.startsWith('/api/'))return route.abort();
  return route.continue();
 });
 await page.addInitScript(()=>{
  Object.defineProperty(document,'fullscreenEnabled',{value:false});
  localStorage.setItem('president.sound.v1','off');
 });
 const open=()=>page.goto(new URL('vk.html?room=R7KM52',source).href,{waitUntil:'domcontentloaded'});
 await open();
 const code=page.locator('#room-code');
 const input=page.locator('#room-name');
 await input.fill('Анна');
 await input.evaluate(el=>el.setSelectionRange(1,2));
 const arrived=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/info');
 release();await arrived;
 await page.evaluate(()=>document.fonts.ready);
 assert.deepEqual(await input.evaluate(el=>[el.value,el.selectionStart,el.selectionEnd]),['Анна',1,2]);
 assert.equal(await code.inputValue(),'R7KM52');
 assert.match(await page.locator('.net-guest').textContent(),/вкладки/);
 const actions=await page.locator('.net-action').evaluateAll(elements=>elements.map(el=>el.dataset.action));
 assert.deepEqual(actions,['roomJoin','roomCreate']);
 await input.press('Enter');
 assert(await code.evaluate(el=>document.activeElement===el));
 await code.fill('ABC');
 await code.press('Enter');
 assert.equal(await code.getAttribute('aria-invalid'),'true');
 const paste=text=>code.evaluate((input,text)=>{
  const event=new Event('paste',{bubbles:true,cancelable:true});
  Object.defineProperty(event,'clipboardData',{value:{getData:()=>text}});
  input.dispatchEvent(event);
 },text);
 await paste('R7KM52Z');
 assert.equal(await code.inputValue(),'ABC');
 await paste(vkRoomInvite('R7KM52'));
 assert.equal(await code.inputValue(),'R7KM52');
 assert.equal(await code.getAttribute('aria-invalid'),null);
 await code.fill('');
 await code.pressSequentially('r7km52');
 assert.equal(await code.evaluate(el=>el.scrollLeft),0);
 // WebView keyboards may resize visualViewport only. Simulate this independently of layout height.
 for(const height of [498,445,350,298,243,210,844]){
  const issues=await page.evaluate(h=>{
   const viewport=window.visualViewport;
   Object.defineProperty(viewport,'height',{configurable:true,value:h});
   viewport.dispatchEvent(new Event('resize'));
   return [...document.querySelectorAll('.net-slots,.net-panel,.net-action,#room-name')].flatMap(el=>{
    const r=el.getBoundingClientRect();
    const hit=el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    return hit&&r.top>=-.5&&r.bottom<=h+.5&&r.left>=0&&r.right<=innerWidth+.5?[]:[[el.className,r.top,r.bottom,hit]];
   });
  },height);
  assert.deepEqual(issues,[],'Visible height '+height+': '+JSON.stringify(issues));
 }
 await page.evaluate(()=>sessionStorage.setItem('president.vk.guest.president.room.v1',JSON.stringify({code:'R7KM52',token:'a'.repeat(48)})));
 await open();
 const retry=page.locator('[data-action=roomReconnect]');
 await retry.waitFor();
 assert.equal(await page.locator('.net-ticket b').textContent(),'R7KM52');
 assert.match(await page.locator('.net-note').textContent(),/вкладку/);
 assert.equal(await page.locator('#toast.show').count(),0,'The guest hint must not cover the retry button');
 assert.equal(await page.locator('.join-hall [data-action=toggleFull] svg .expand').count(),1);
 assert.equal(await page.locator('[data-action=roomJoin],[data-action=roomCreate]').count(),0);
 await retry.tap();
 await page.locator('[data-action=roomReconnect]:enabled').waitFor();
 await page.locator('[data-action=roomBack]').tap();
 await page.locator('[data-action=multiplayer]').first().waitFor();
 assert.deepEqual(errors,[]);
 console.log(engine,'Invitation, late response, typing, paste, keyboard layout, retry and return passed.');
}finally{await browser.close();}
