// Run with a local game server, e.g. node tests/office.browser.mjs http://127.0.0.1:48967/ webkit
import assert from 'node:assert/strict';
import {newGame,CITY_BY_ID} from '../web/engine.js';
import {notes} from '../web/assets/office/atlas/notes.js';

const url=new URL(process.argv[2]||'http://127.0.0.1:48967/');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browserName=process.argv[3]||'chromium';
const api=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await api[browserName].launch();
const saveKey='president.campaign.v1';
const sizes=[[390,844],[320,568],[730,388],[1440,900]];
const issues=[];

async function check(width,height,index){
 const mobile=width<1000;
 const page=await browser.newPage({viewport:{width,height},locale:'ru-RU',hasTouch:mobile,isMobile:mobile,
  reducedMotion:index?'reduce':'no-preference',deviceScaleFactor:1});
 page.setDefaultTimeout(30000);
 const open=selector=>page.locator(selector).first()[mobile?'tap':'click']();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('office'))errors.push(r.status()+' '+r.url());});
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 const saved=newGame({players:['kolchak','nicholas'].map(persona=>({persona,bot:false}))});
 // A full ledger must remain reachable even on the shortest screens.
 for(const id of Object.keys(CITY_BY_ID))saved.regions[id]={owner:0,level:'base',rentCollected:0};
 await page.addInitScript(({key,value})=>{
  Object.defineProperty(document,'fullscreenEnabled',{value:false});
  localStorage.setItem('president.sound.v1','off');
  localStorage.setItem(key,JSON.stringify(value));
 },{key:saveKey,value:saved});
 const savedGame=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
 async function fits(selector){
  await page.locator(selector).waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(index?110:950);
  const clipped=await page.locator(selector).evaluate(node=>{
   const bad=[];
   for(const root of [document.scrollingElement,node,node.closest('dialog')].filter(Boolean)){
    if(root.scrollHeight>root.clientHeight+1||root.scrollWidth>root.clientWidth+1)bad.push(root.nodeName+' scroll');
   }
   for(const e of node.querySelectorAll('button,.cab-fit,.atlas-fact,.brief-stats,.city-name,.hq-result,.maneuver-card-copy')){
    if(e.matches('.town-mark,.name-tag')||!e.offsetWidth)continue;
    const r=e.getBoundingClientRect();
    if(!r.width||!r.height)continue;
    const label=e.dataset.office||e.className||e.tagName;
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('edge '+label);
    if(e.matches('button:enabled')&&!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push('blocked '+label);
    if(e.matches('.cab-fit,.atlas-fact,.brief-stats,.city-name,.hq-result')&&
       (e.scrollHeight>e.clientHeight+3||e.scrollWidth>e.clientWidth+2))bad.push('text '+label+' '+e.textContent);
   }
   return bad;
  });
  if(clipped.length)issues.push([width,height,selector,clipped]);
 }
 try{
  const scene=new URL(url);
  scene.search='?test=1&scene=cabinet';
  await page.goto(scene.href,{waitUntil:'domcontentloaded'});
  await fits('.office-scene');
  assert.match(await page.locator('.cab-note').textContent(),/Победа в Москве.*46% → 51%/s);
  if(index===1){
   await page.setViewportSize({width:height,height:width});
   await fits('.office-scene');
   await page.setViewportSize({width,height});
   await fits('.office-scene');
   // The next ledger opening should reuse the successful retry, even if
   // the browser has cached a failure for the original atlas URL.
   await page.route('**/office-atlas.js*',route=>route.abort(),{times:1});
  }
  await open('[data-office=map]');
  if(index===1){
   await page.locator('.office-wait [role=alert]').waitFor();
   await open('.office-wait button:first-of-type');
  }
  await fits('#atlas');
  assert.equal(await page.locator('.territory').count(),8);
  assert.equal(await page.locator('[data-pin]').count(),24);
  assert.equal(await page.locator('.city-name').textContent(),'Казань');
  assert.equal(await page.locator('.name-tag:not([hidden])').filter({hasText:'Казань'}).count(),1);
  if(mobile){
   await open('[data-pin="1"]');
   await page.locator('#atlas[data-zoom=true]').waitFor();
   assert.equal(await page.locator('.city-name').textContent(),'Москва');
   await open('[data-pin="3"]');
   assert.equal(await page.locator('.city-name').textContent(),'Воронеж');
   await open('.lens');
   // The atlas deliberately shares the hit area of nearby pins. Its three
   // named alternatives must each keep an independent 44px touch target.
   const targets=await page.locator('#atlas .town-choice').evaluateAll(buttons=>buttons.map(button=>{
    const row=button.parentElement.getBoundingClientRect();
    const box=button.getBoundingClientRect(),x=box.left+box.width/2;
    let height=0;
    for(let y=row.top+.5;y<row.bottom;y++){
     if(button.contains(document.elementFromPoint(x,y)))height++;
    }
    return height;
   }));
   assert.ok(targets.length===3&&targets.every(h=>h>=44),`City shortcuts at ${width} × ${height}: ${targets}`);
  }
  if(!mobile){
   await page.locator('[data-pin="29"]').hover();
   await page.waitForFunction(()=>document.querySelector('.city-name').textContent==='Владивосток');
  }
  for(const area of await page.locator('.territory').all()){
   await area[mobile?'tap':'click']();
   for(const city of await page.locator('.town-choice').all()){
    const id=await city.getAttribute('data-city');
    await city[mobile?'tap':'click']();
    assert.equal(await page.locator('.city-name').textContent(),CITY_BY_ID[id].city);
    assert.equal(await page.locator('.atlas-fact').textContent(),notes[id].fact);
   }
  }
  await open('.lens');
  await fits('#atlas');
  const city=await page.locator('#atlas').getAttribute('data-cell');
  await open('.atlas-open-city');
  await page.locator('.city-dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#atlas').waitFor();
  assert.equal(await page.locator('#atlas').getAttribute('data-cell'),city);
  await open('.atlas-close');
  await open('[data-office=summary]');
  await fits('#atlas');
  assert.equal(await page.locator('#held-total').textContent(),'10');
  await open('.atlas-portfolio');
  await fits('.salon-regions');
  assert.match(await page.locator('.support-ledger').textContent(),/46%.*Поддержка.*Цель 51%.*От городов40%.*Бонусы\+6/s);
  await page.keyboard.press('Escape');
  await page.locator('#atlas[data-mode=ledger]').waitFor();
  await page.keyboard.press('Escape');
  await open('[data-office=advice]');
  await fits('.maneuver-panel');
  assert.match(await page.locator('.maneuver-normal').textContent(),/Останется 1,1 млрд ₽.*48%/s);
  assert.match(await page.locator('.maneuver-double').textContent(),/Останется 1 млрд ₽.*51%.*Победа/s);
  await open('.hq-panel');
  await open('[data-office=back]');
  await open('.maneuver-double');
  await page.locator('.offer-buy:enabled').waitFor();
  assert.deepEqual(await savedGame(),saved,'Test scenarios must not replace the game save');

  scene.search='?test=1&scene=cabinet-start';
  await page.goto(scene.href,{waitUntil:'domcontentloaded'});
  await fits('.office-scene');
  assert.match(await page.locator('.cab-note').textContent(),/Штаб в Омске.*1% → 3%.*250 млн ₽/s);
  await open('[data-office=advice]');
  await page.locator('.city-dialog').waitFor();
  assert.deepEqual(await savedGame(),saved);

  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await open('[data-action=resume]:visible');
  await page.locator('.mast-office').waitFor();
  const before=await savedGame();
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>/office-(scene|atlas|geo)|assets\/office\//.test(r.name))),false);
  await open('.mast-office');
  await open('[data-office=summary]');
  await fits('#atlas');
  const cities=new Set();
  for(let n=0;n<24;n++){
   for(const item of await page.locator('.ledger-item:visible').all())cities.add(await item.getAttribute('data-city'));
   const next=page.locator('[data-page="1"]');
   if(cities.size===24||!await next.isVisible()||!await next.isEnabled())break;
   await next[mobile?'tap':'click']();
  }
  assert.equal(cities.size,24,'Every owned city must be reachable');
  await open('.atlas-portfolio');
  await page.locator('.salon-regions').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#atlas[data-mode=ledger]').waitFor();
  await open('.atlas-close');
  await open('[data-office=back]');
  await open('.mast-holdings');
  await open('.atlas-close');
  await page.locator('dialog[open]').waitFor({state:'hidden'});
  assert.deepEqual(await savedGame(),before);
  assert.deepEqual(errors,[]);
  console.log(browserName,width+'×'+height,'checked');
 }finally{await page.close();}
}
try{for(const [i,[w,h]] of sizes.entries())await check(w,h,i);}finally{await browser.close();}
assert.deepEqual(issues,[]);
