// Run against the local dev server or a local Pages build, as in fullscreen.browser.mjs.
import assert from 'node:assert/strict';
import {newGame} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const state=newGame({players:['catherine','nicholas'].map(persona=>({persona,bot:false}))});
 state.players[0].position=19; // Omsk. A seven reaches the lawyer on space 26.
 await page.addInitScript(saved=>{
  // Model an embedded webview. A native fullscreen window cannot be resized
  // by the test driver. Native transitions are covered by fullscreen.browser.mjs.
  Object.defineProperty(document,'fullscreenEnabled',{value:false});
  localStorage.setItem('president.campaign.v1',saved);
 },JSON.stringify(state));
 const tap=action=>page.locator('[data-action="'+action+'"]:visible').first().tap({timeout:8000});
 async function resume(){
  await tap('resume');
  await page.locator('.study .board-window').waitFor();
  await page.evaluate(()=>document.fonts.ready);
 }
 async function toggleForecast(enabled){
  await tap('menu');
  await tap('settings');
  await page.locator('#dialog [data-tab="chips"]').tap();
  const option=page.locator('#dialog [data-action="settingsForecast"][role="switch"]');
  assert.equal(await option.getAttribute('aria-checked'),String(!enabled));
  await option.tap();
  assert.equal(await option.getAttribute('aria-checked'),String(enabled));
  await page.locator('#dialog .edition-done').tap();
  await page.locator('#dialog').waitFor({state:'hidden'});
 }
 async function fit(width,height){
  await page.setViewportSize({width,height});
  // WebKit may resolve container sizes one layout pass after a rotation.
  const measure=()=>{
   const box=document.querySelector('.board-window').getBoundingClientRect();
   const tiles=[...document.querySelectorAll('.board-svg [data-tile] .tile-hit')];
   const clipped=tiles.filter(tile=>{
    const r=tile.getBoundingClientRect();
    return r.left<box.left-1 || r.right>box.right+1 || r.top<box.top-1 || r.bottom>box.bottom+1;
   }).length;
   const missed=[...document.querySelectorAll('.order button,.back-to-turn,.legend button')].filter(el=>{
    const r=el.getBoundingClientRect();
    if(!r.width||el.disabled)return false;
    if(el.matches('[data-action="roll"],[data-action="forecast"]')&&r.height<44)return true;
    return r.bottom>innerHeight+1||r.top<0||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }).map(el=>el.dataset.action);
   const route=document.querySelector('.rp-route')?.getBoundingClientRect();
   const overlap=route&&route.left<box.right&&route.right>box.left&&route.top<box.bottom&&route.bottom>box.top;
   return {w:box.width,h:box.height,tiles:tiles.length,clipped,missed,overlap,overflow:document.scrollingElement.scrollHeight-innerHeight};
  };
  const deadline=Date.now()+4000;
  let result;
  do{
   result=await page.evaluate(measure);
   if((width>height?result.h:result.w)>=Math.min(width,height)-9 &&
      !result.missed.length && !result.clipped && !result.overlap && result.overflow<=1)break;
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
  }while(Date.now()<deadline);
  const label=width+'x'+height+' '+JSON.stringify(result);
  assert(result.tiles>=44 && !result.clipped && !result.missed.length && !result.overlap && result.overflow<=1,label);
  assert(Math.abs(result.w*1047/1037-result.h)<1,label);
  assert((width>height?result.h:result.w)>=Math.min(width,height)-9,label);
 }
 const sizes=[[320,568],[360,640],[375,667],[390,740],[390,760],[390,780],[430,932],[390,844]];
 async function expectRollOnly(){
  assert.equal(await page.locator('[data-action="forecast"],.rp-route,.forecast-board').count(),0);
  const roll=await page.locator('[data-action="roll"]').boundingBox();
  assert(roll&&roll.height>=44&&roll.width>=(await page.locator('.order').boundingBox()).width*.85);
 }
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await resume();
 for(const size of sizes){
  await fit(...size);
  await expectRollOnly();
 }
 await toggleForecast(true);
 assert(await page.locator('[data-action="forecast"]').isVisible());
 await page.reload({waitUntil:'domcontentloaded'});
 await resume();
 const roll=page.locator('[data-action="roll"]');
 const before=await roll.boundingBox();
 await tap('forecast');
 assert.equal(await page.locator('.rp-route [data-action="forecastSum"]').count(),11);
 assert.equal(await page.locator('.rp-route .rp-name').textContent(),'Юрист');
 assert.deepEqual(await roll.boundingBox(),before);
 for(const size of sizes)await fit(...size);
 await tap('forecastSum');
 assert.equal(await page.locator('.rp-route .rp-name').textContent(),'Новосибирск');
 await tap('forecast');
 assert.equal(await page.locator('.rp-route').count(),0);
 // The short label on small landscape phones should not move the hit areas.
 for(const [width,height] of [[568,320],[640,355]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(()=>window.innerWidth>window.innerHeight&&document.querySelector('.rp-panel').clientWidth<265);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const commands=()=>page.locator('.rp-commands button').evaluateAll(nodes=>nodes.map(el=>{
   const {x,y,width,height}=el.getBoundingClientRect();
   return [x,y,width,height].map(Math.round);
  }));
  const idle=await commands();
  assert.equal(idle.length,2);
  await tap('forecast');
  assert.deepEqual(await commands(),idle);
  await tap('forecast');
 }
 await fit(390,844);
 await tap('forecast');
 await toggleForecast(false);
 await expectRollOnly();
 await page.reload({waitUntil:'domcontentloaded'});
 await resume();
 await expectRollOnly();
 await tap('expandBoard');
 await page.locator('.back-to-turn').waitFor();
 for(const size of [[320,480],[568,320],[844,390],[390,844]])await fit(...size);
 await tap('zoomIn');
 assert(await page.locator('.board-window').evaluate(el=>el.scrollWidth>el.clientWidth));
 await tap('zoomIn');
 await tap('zoomIn');
 await page.waitForFunction(()=>{
  const box=document.querySelector('.board-window').getBoundingClientRect();
  const space=document.querySelector('.board-viewport').getBoundingClientRect();
  return Math.abs(box.height-space.height)<2
   &&box.top>=document.querySelector('.back-to-turn').getBoundingClientRect().bottom
   &&box.bottom<=document.querySelector('.study .legend').getBoundingClientRect().top;
 },null,{timeout:3000});
 await tap('zoomReset');
 assert(await page.locator('.board-window').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await tap('expandBoard');
 await page.locator('.quick-map').waitFor();
 await fit(390,844);
 console.log(browser.browserType().name(),'mobile field, opt-in routes, persistence, orientation changes, zoom and return passed.');
}finally{await browser.close()}
