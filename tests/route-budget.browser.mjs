// Run against the local page build, e.g.
// node tests/route-budget.browser.mjs http://127.0.0.1:4175/ chromium
import assert from 'node:assert/strict';
import {newGame,reduce} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
const key='president.campaign.v1';
const game=newGame({players:['kolchak','nicholas','lenin','stalin'].map(persona=>({persona,bot:false}))});
game.round=9;
Object.assign(game.players[0],{position:45,cash:950});
const pending=reduce(game,{type:'ROLL',dice:[1,1]});
const failures=[];
try{
 for(const [width,height,double] of [[390,844,true],[1440,900,false],[320,480,false],[568,320,true],[844,390,true]]){
  const page=await browser.newPage({viewport:{width,height},locale:'ru-RU',reducedMotion:'reduce',hasTouch:width<1000,isMobile:width<1000});
  page.setDefaultTimeout(18000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
  page.on('pageerror',e=>failures.push(e.message));
  await page.addInitScript(({key,state})=>{
   Object.defineProperty(document,'fullscreenEnabled',{value:false});
   localStorage.setItem('president.sound.v1','off');
   localStorage.setItem(key,JSON.stringify(state));
  },{key,state:pending});
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  const click=selector=>width<1000?page.locator(selector).first().tap():page.locator(selector).first().click();
  await click('[data-action=resume]:visible');
  const cash=page.locator('.maneuver-budget');
  assert.match(await cash.innerText(),/950 млн ₽/);
  assert.match(await page.locator('.maneuver-normal').textContent(),/Останется 50 млн ₽/);
  assert.match(await page.locator('.maneuver-double').textContent(),/Старт \+1 млрд ₽[\s\S]*Не хватает 50 млн ₽/);
  const check=async selector=>{
   await page.evaluate(()=>document.fonts.ready);
   const errors=await page.locator(selector).evaluate(panel=>{
    const outer=panel.getBoundingClientRect(),problems=[];
    if(outer.bottom>innerHeight+1||outer.top<0||outer.right>innerWidth+1||outer.left<0)problems.push('panel');
    for(const el of panel.querySelectorAll('button,.maneuver-budget,.maneuver-card-copy,.hq-result,.hq-result b,.offer-shortfall,.offer-metric,.offer-price,.offer-contract')){
     const r=el.getBoundingClientRect();
     if(!r.height)continue;
     const parent=el.parentElement.getBoundingClientRect();
     if(r.top<parent.top-1||r.bottom>parent.bottom+1||r.right>parent.right+1||r.left<parent.left-1)problems.push(el.className);
     if(el.matches('button:enabled')&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push('hit '+el.className);
    }
    return problems;
   });
   assert.deepEqual(errors,[],width+'×'+height+' '+selector);
  };
  await check('.maneuver-panel');
  await click(double?'.maneuver-double':'.maneuver-normal');
  const offer=page.locator('.city-offer');
  await offer.waitFor();
  await page.locator('.offer-pass:enabled').waitFor();
  await check('.city-offer');
  const buy=offer.locator('.offer-buy');
  assert.equal(await buy.isDisabled(),double);
  if(double){
   assert.match((await offer.innerText()).replaceAll(/\s+/g,' '),/Не хватает 50 млн ₽/);
   await click('.offer-pass');
  }else await click('.offer-buy');
  await offer.waitFor({state:'hidden'});
  const result=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  assert.equal(result.players[0].cash,double?1950:50);
  assert.equal(result.players[0].position,double?1:47);
  if(double)assert.ok(!result.regions[1]);
  else assert.equal(result.regions[47].owner,0);
  console.log(width+'×'+height,double?'Moscow · kept 1950':'Nizhny Novgorod · bought, 50 left');
  await page.close();
 }
 assert.deepEqual(failures,[]);
}finally{await browser.close()}
