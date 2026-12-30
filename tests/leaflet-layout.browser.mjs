// Local, offline candidate prints. Run with <local game URL> [chromium|webkit].
import assert from 'node:assert/strict';
import {CANDIDATE_ORDER} from '../web/nomination-copy.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ru-RU',reducedMotion:'reduce'});
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 await page.addInitScript(()=>{localStorage.setItem('president.sound.v1','off')});
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('[data-action=new]:visible').tap();
 await page.locator('[data-action=worldBegin]:visible').tap();
 const summary=page.locator('.nom-art summary');
 await summary.tap();
 await page.locator('.nom-art[open] summary[aria-label^="Закрыть"]').waitFor();
 await page.keyboard.press('Tab');
 assert.equal(await summary.evaluate(el=>el===document.activeElement),true);
 await page.keyboard.press('Escape');
 await page.locator('.nom-art:not([open]) summary[title]').waitFor();
 await page.addStyleTag({content:'html{-webkit-text-size-adjust:125%;text-size-adjust:125%}body.vk-launch::after{content:"";position:fixed;inset:0 0 auto auto;width:98px;height:48px;pointer-events:auto;z-index:50000}'});
 for(const [width,height,embedded] of [[1440,900,false],[390,844,false],[320,480,true],[568,320,false],[844,390,true]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
  await page.evaluate(active=>document.body.classList.toggle('vk-launch',active),embedded);
  for(const id of CANDIDATE_ORDER){
   await page.locator('.nomination[data-preview-persona="'+id+'"]').waitFor();
   await summary.evaluate(el=>el.click());
   await page.locator('.nom-art[open] summary[aria-label^="Закрыть"]').waitFor();
   const {errors,x,y}=await page.evaluate(async id=>{
    const root=document.querySelector('candidate-flyer').shadowRoot;
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const errors=[];
    const summary=document.querySelector('.nom-art summary');
    const css=getComputedStyle(summary,'::after');
    const top=parseFloat(css.top),size=parseFloat(css.width);
    const left=css.right==='auto'?parseFloat(css.left):innerWidth-parseFloat(css.right)-size;
    const x=left+size/2,y=top+size/2;
    const hit=document.elementFromPoint(x,y);
    if(size<44||!summary.contains(hit))errors.push('Close target at '+x+', '+y+' intercepted by '+hit?.tagName+' '+hit?.className);
    if(root.querySelector('.poster').dataset.id!==id)errors.push('Wrong candidate');
    if(!root.querySelector('.graphic').getBoundingClientRect().width)errors.push('Diagram missing');
    for(const selector of ['.poster','h2','.rule','.question','.graphic','.story p']){
     const el=root.querySelector(selector),r=el.getBoundingClientRect();
     if(r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1)errors.push(selector+' outside '+[r.left,r.top,r.right,r.bottom]);
     if(selector==='.poster')continue;
     if(r.left<left+size&&r.right>left&&r.top<top+size&&r.bottom>top)errors.push(selector+' obscured');
     if(el.scrollWidth>el.clientWidth+3)errors.push(selector+' clipped');
    }
    if(parseFloat(getComputedStyle(root.querySelector('.rule')).fontSize)<12)errors.push('Rule too small');
    const diagram=root.querySelector('.graphic').getBoundingClientRect();
    if(diagram.bottom>root.querySelector('.story').getBoundingClientRect().top+1)errors.push('Overlapping explanation');
    return {errors,x,y};
   },id);
   assert.deepEqual(errors,[],id+' '+width+'×'+height+' '+errors.join(', '));
   if(id===CANDIDATE_ORDER[0])await page.touchscreen.tap(x,y);
   else await summary.evaluate(el=>el.click());
   await page.locator('.nom-art:not([open])').waitFor();
   await page.locator('.nom-next').evaluate(el=>el.click());
  }
 }
 console.log('All 16 candidate prints, keyboard navigation and close targets passed.');
}finally{await browser.close()}
