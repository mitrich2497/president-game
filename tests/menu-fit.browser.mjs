// Run against the local game or Pages build, passing the base URL and chromium|webkit.
import assert from 'node:assert/strict';
import {newGame} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL('vk.html?vk_platform=mobile_android',process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const engine=process.argv[3]||'chromium';
const browser=await ({chromium,webkit}[engine]).launch();
const sizes=[[320,500],[320,568],[360,640],[375,829],[390,844],[430,932],[768,1024],[568,320],[640,360],[844,390],[1366,768]];
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,locale:'ru-RU',reducedMotion:'reduce'});
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 for(const persona of [null,'catherine','kerensky']){
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  if(persona){
   await page.evaluate(save=>{
    localStorage.setItem('president.campaign.v1',save);
    localStorage.setItem('president.campaign.before-new.v1',save);
   },JSON.stringify(newGame({human:persona})));
   await page.reload({waitUntil:'domcontentloaded'});
  }
  await page.locator(persona?'.palace-previous':'.palace-invitation').waitFor();
  for(const zoom of [100,125,150]){
   const style=await page.addStyleTag({content:`html{-webkit-text-size-adjust:${zoom}%;text-size-adjust:${zoom}%}`});
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    const errors=await page.evaluate(async()=>{
     await document.fonts.ready;
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const errors=[],box=selector=>document.querySelector(selector).getBoundingClientRect();
     const text=document.createRange();
     text.selectNodeContents(document.querySelector('.palace-brand h1'));
     const title=text.getBoundingClientRect();
     if(title.left<5||title.right>innerWidth-5)errors.push('title cut off');
     if(innerHeight>innerWidth){
      for(const r of [title,box('.palace-brand-crest'),box('.palace-brand p')]){
       if(Math.abs(r.left+r.right-innerWidth)>3)errors.push('brand off centre');
      }
     }
     if(Math.max(title.bottom,box('.palace-brand p').bottom)>box('.palace-invitation,.palace-save').top)errors.push('brand overlaps actions');
     const button=document.querySelector('#fullscreen-toggle'),r=button.getBoundingClientRect();
     // The VK close and more buttons are drawn above the WebView, outside the DOM.
     if(r.right>innerWidth-110&&r.top<56)errors.push('under VK controls');
     for(const dx of [-21,0,21])for(const dy of [-21,0,21]){
      if(!button.contains(document.elementFromPoint(r.left+r.width/2+dx,r.top+r.height/2+dy)))errors.push('missed fullscreen tap');
     }
     for(const el of document.querySelectorAll('.palace-menu-panel button')){
      const b=el.getBoundingClientRect();
      if(b.left<0||b.right>innerWidth||b.top<0||b.bottom>innerHeight||
         !el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)))errors.push(el.dataset.action);
     }
     return errors;
    });
    assert.deepEqual(errors,[],[persona,zoom,width,height,errors].join(' '));
   }
   await style.evaluate(el=>el.remove());
  }
 }
 console.log(engine,'VK menu, saved campaigns, text scaling and tap targets passed at',sizes.length,'sizes.');
}finally{await browser.close()}
