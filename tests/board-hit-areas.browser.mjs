// node tests/board-hit-areas.browser.mjs http://127.0.0.1:4175/ [webkit]
import assert from 'node:assert/strict';
import {newGame} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(18000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 const state=newGame({players:['catherine','nicholas'].map(persona=>({persona,bot:false}))});
 state.players[0].position=19;
 await page.addInitScript(saved=>{
  Object.defineProperty(document,'fullscreenEnabled',{value:false});
  localStorage.setItem('president.campaign.v1',saved);
  localStorage.setItem('president.sound.v1','off');
 },JSON.stringify(state));
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('[data-action=resume]').first().tap();
 await page.locator('.study .board-window').waitFor();
 await page.evaluate(async()=>{document.body.classList.add('vk-launch');await document.fonts.ready});
 // The painted buttons are intentionally smaller than their interactive areas.
 async function check(width,height,minWidth,minHeight){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const issues=await page.evaluate(([minWidth,minHeight])=>{
   const box=el=>el.getBoundingClientRect();
   const field=document.querySelector('.board-window');
   const controls=[...document.querySelectorAll('.study .quick-map,.study .legend button')].filter(el=>el.offsetWidth);
   const failures=controls.length?[]:['no controls'];
   const others=[...document.querySelectorAll('.study button')].filter(el=>el.offsetWidth&&!controls.includes(el));
   // elementFromPoint can round a fractional boundary to the next pixel.
   const touches=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
   const targets=controls.map(el=>{
    const r=box(el),x=r.x+r.width/2,y=r.y+r.height/2;
    const edge=(x,y,dx,dy)=>{
     let d=0;
     while(d<16&&el.contains(document.elementFromPoint(x+dx*(d+.5),y+dy*(d+.5))))d++;
     return d;
    };
    return {left:r.left-edge(r.left,y,-1,0),right:r.right+edge(r.right,y,1,0),
            top:r.top-edge(x,r.top,0,-1),bottom:r.bottom+edge(x,r.bottom,0,1)};
   });
   for(const [i,t] of targets.entries()){
    const el=controls[i],action=el.dataset.action;
    if(!el.disabled&&(t.right-t.left<minWidth||t.bottom-t.top<minHeight))failures.push([action,'too small',t]);
    if(touches(t,box(field)))failures.push([action,'overlaps field']);
    if(others.some(other=>touches(t,box(other)))||targets.slice(i+1).some(other=>touches(t,other)))failures.push([action,'overlaps button']);
   }
   return failures;
  },[minWidth,minHeight]);
  assert.deepEqual(issues,[],width+'×'+height);
 }
 // Probe just outside the original visible frame, without relying on browser touch adjustment.
 async function edgeTap(selector,right=false){
  const button=page.locator(selector).first();
  const point=await button.evaluate((el,right)=>{
   const r=el.getBoundingClientRect(),x=Math.round(right?r.right+3:r.left+r.width/2),y=Math.round(right?r.top+r.height/2:r.bottom+3);
   return {x,y,hit:el.contains(document.elementFromPoint(x,y))};
  },right);
  assert.ok(point.hit,selector);
  await page.touchscreen.tap(point.x,point.y);
 }
 await check(320,480,42,27);
 await check(568,320,42,30);
 await check(390,844,42,32);
 await edgeTap('.quick-map',true);
 await page.locator('.board-expanded .back-to-turn').waitFor();
 await check(320,480,42,40);
 await check(568,320,40,38);
 await check(390,844,42,40);
 await page.locator('.back-to-turn').tap();
 await check(1024,640,31,35);
 await edgeTap('[data-action=zoomIn]');
 await page.locator('.board-window.zoomed').waitFor();
 await check(1024,640,31,35);
 await edgeTap('[data-action=zoomOut]');
 await page.locator('.board-window:not(.zoomed)').waitFor();
 await edgeTap('[data-action=zoomIn]');
 await page.locator('.board-window.zoomed').waitFor();
 await edgeTap('[data-action=zoomReset]');
 await page.locator('.board-window:not(.zoomed)').waitFor();
 await edgeTap('.legend [data-action=airportInfo]');
 await page.locator('#dialog[open] .airport-info-dialog').waitFor();
 console.log(browser.browserType().name(),'board control hit areas passed');
}finally{await browser.close()}
