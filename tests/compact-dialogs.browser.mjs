// node tests/compact-dialogs.browser.mjs http://127.0.0.1:4175/ [webkit]
import assert from 'node:assert/strict';
import {newGame,CITY_BY_ID} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try {
 const page=await browser.newPage({viewport:{width:568,height:320},isMobile:true,hasTouch:true,locale:'ru-RU',reducedMotion:'reduce'});
 page.setDefaultTimeout(18000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const previous=newGame({human:'kerensky'});
 previous.round=23;
 const cities=Object.keys(CITY_BY_ID);
 for(const city of cities)previous.regions[city]={owner:0,level:'headquarters',rentCollected:13125,infrastructure:{}};
 await page.addInitScript(({current,previous})=>{
  Object.defineProperty(document,'fullscreenEnabled',{value:false});
  localStorage.setItem('president.sound.v1','off');
  localStorage.setItem('president.campaign.v1',JSON.stringify(current));
  localStorage.setItem('president.campaign.before-new.v1',JSON.stringify(previous));
 },{current:newGame({human:'kolchak'}),previous});
 async function checkControls(selector){
  await page.evaluate(async()=>{document.body.classList.add('vk-launch');await document.fonts.ready});
  await page.waitForTimeout(300);
  const issues=await page.locator(selector).evaluate(el=>{
   const problems=[];
   if(el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2)problems.push('overflow');
   for(const button of el.querySelectorAll('button:enabled')){
    const r=button.getBoundingClientRect();
    if(!r.width||!r.height)continue;
    const covered=r.right>innerWidth-98&&r.top<48;
    const outside=r.top<0||r.bottom>innerHeight+1||r.right>innerWidth+1||r.left<0;
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    if(covered||outside||!button.contains(hit))problems.push(button.dataset.action||button.textContent);
   }
   return problems;
  });
  assert.deepEqual(issues,[],selector+' at '+JSON.stringify(page.viewportSize()));
 }
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('[data-action=previousCampaign]').click();
 const archive=page.locator('.salon-archive');
 await archive.waitFor();
 await checkControls('.salon-archive');
 const seen=await archive.evaluate(el=>{
  const next=el.querySelector('[data-step="1"]'),seen=new Set();
  for(let i=0;i<30;i++){
   for(const row of el.querySelectorAll('.archive-city:not([hidden])')){
    const r=row.getBoundingClientRect();
    if(r.height>0&&r.top>=0&&r.bottom<=innerHeight+1)seen.add(row);
   }
   if(next.disabled)break;
   next.click();
  }
  return seen.size;
 });
 assert.equal(seen,cities.length);
 await checkControls('.salon-archive');
 await archive.locator('[data-action=restorePrevious]').click();
 await archive.waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('president.campaign.v1')).round),23);
 await page.goto(new URL('?test=1&scene=flexibility',url).href,{waitUntil:'domcontentloaded'});
 await page.locator('.departure-folio').waitFor();
 for(const [width,height] of [[568,320],[320,568],[390,844]]){
  await page.setViewportSize({width,height});
  await checkControls('.departure-folio');
 }
 await page.locator('.departure-deck [data-action=reviewCard]').click();
 await page.locator('#card-review[open]').waitFor();
 await page.locator('#card-review .cr-return').click();
 await page.locator('#card-review').waitFor({state:'hidden'});
 await checkControls('.departure-folio');
 assert.deepEqual(errors,[]);
 console.log('Compact archive, restore and card review passed');
} finally {
 await browser.close();
}
