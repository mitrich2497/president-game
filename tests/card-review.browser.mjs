// node tests/card-review.browser.mjs http://127.0.0.1:4175/ [chromium|webkit]
import assert from 'node:assert/strict';
import {newGame,reduce} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const engine=process.argv[3]||'chromium',browser=await ({chromium,webkit})[engine].launch();
const key='president.campaign.v1',errors=[];
const s=newGame({players:['nicholas','lenin'].map(persona=>({persona,bot:false}))});
s.players[0].position=19;
for(const pos of [3,5,7,9,13,15,21])s.regions[pos]={owner:1,level:'base'};
s.decks.travel=['industry','persistence'];
const start=reduce(reduce(s,{type:'ROLL',dice:[1,2]}),{type:'TRAVEL'});
assert.equal(start.decision.card.id,'industry');
try{
 for(const [width,height] of [[390,844],[1440,900],[320,480],[568,320]]){
  const mobile=width<1000;
  const page=await browser.newPage({viewport:{width,height},locale:'ru-RU',reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile});
  page.setDefaultTimeout(20000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(({key,start})=>{
   Object.defineProperty(document,'fullscreenEnabled',{value:false});
   localStorage.setItem('president.sound.v1','off');
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(start));
  },{key,start});
  const press=selector=>page.locator(selector).first()[mobile?'tap':'click']();
  const saved=()=>page.evaluate(k=>localStorage.getItem(k),key);
  const review=async trigger=>{
   await press(trigger);
   await page.locator('#card-review[open]').waitFor();
   await page.evaluate(()=>document.fonts.ready);
   const fit=await page.locator('#card-review').evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&
     el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1;
   });
   assert(fit,'Review does not fit '+width+'×'+height);
   return page.locator('#card-review h2').innerText();
  };
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await press('[data-action=resume]:visible');
  await page.locator('.mast .cr-board').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const outside=await page.locator('.mast button').evaluateAll(buttons=>buttons.flatMap(button=>{
   const {x,y,width,height,right}=button.getBoundingClientRect();
   if(!width||!height)return [];
   const hit=button.contains(document.elementFromPoint(x+width/2,y+height/2));
   return x<-.5||right>innerWidth+.5||!hit?[button.dataset.action]:[];
  }));
  assert.deepEqual(outside,[],'Header actions must be reachable after a second draw at '+width+'×'+height);
  await press('#app [data-action=travel]:visible');
  await press('#dialog [data-action=infraPage][data-page="1"]');
  await press('#dialog [data-action=infraTarget][data-position="13"]');
  const before=await saved();
  const source='#dialog [data-action=reviewCard]';
  assert.equal(await review(source),'Трудолюбие');
  await press('#card-review [data-shift="-1"]');
  assert.equal(await page.locator('#card-review h2').innerText(),'Настойчивость');
  await press('#card-review [data-shift="1"]');
  await press('#card-review .cr-return');
  await page.locator('#dialog .dl-city[data-position="13"][aria-pressed=true]').waitFor();
  await page.locator('#dialog .infra-confirm[data-position="13"]').waitFor();
  assert.equal(await saved(),before);
  await review(source);
  await page.keyboard.press('Escape');
  await page.locator('#card-review').waitFor({state:'hidden'});
  await page.locator('#dialog .infra-confirm[data-position="13"]').waitFor();
  await press('#dialog [data-action=close]:visible');
  assert.equal(await review('#app [data-action=reviewCard]'),'Трудолюбие');
  await press('#card-review .cr-return');
  await page.reload({waitUntil:'domcontentloaded'});
  await press('[data-action=resume]:visible');
  assert.equal(await review(source),'Трудолюбие');
  await press('#card-review .cr-return');
  await press('#dialog [data-action=infraTarget][data-position="5"]');
  await press('#dialog .infra-confirm');
  await page.locator('#dialog .city-dialog').waitFor();
  const result=JSON.parse(await saved());
  assert.equal(result.regions[5].infrastructure[0],1);
  assert.equal(result.players[0].position,44);
  assert.equal(result.decision.kind,'end');
  await press('#dialog [data-action=cityLevel][data-level=headquarters]');
  const afterPlacement=await saved();
  assert.equal(await review('#dialog .civic-ledger [data-action=reviewCard]'),'Трудолюбие');
  await press('#card-review .cr-return');
  await page.locator('#dialog .cl-terms[data-preview-level=headquarters]').waitFor();
  assert.equal(await saved(),afterPlacement);
  await press('#dialog [data-action=close]:visible');
  await press('#app [data-action=end]:visible');
  await page.locator('#app [data-action=reviewCard]').waitFor({state:'detached'});
  assert.equal(JSON.parse(await saved()).current,1);
  await page.close();
  console.log(engine,width,height,'Review, focus, selection, reload and single action passed');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
