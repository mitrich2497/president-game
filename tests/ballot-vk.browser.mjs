// Run against the local development server or Pages build with <base URL> [chromium|webkit].
import assert from 'node:assert/strict';
import {CANDIDATE_ORDER} from '../web/nomination-copy.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL('vk.html?vk_platform=mobile_android',process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage({locale:'ru-RU',viewport:{width:375,height:829},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(15000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}));
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('[data-action=new]').tap();
 await page.locator('[data-action=worldBegin]').tap();
 await page.locator('.nom-final').waitFor();
 // Reserve the area covered by the native VK controls, outside the game's DOM.
 await page.addStyleTag({content:'html{-webkit-text-size-adjust:125%;text-size-adjust:125%}body::after{content:"";position:fixed;inset:0 0 auto auto;width:98px;height:48px;pointer-events:auto;z-index:9999}'});
 for(const [width,height] of [[375,829],[320,480],[320,568],[360,640],[360,800],[390,844],[768,1024],[568,320],[844,390]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
  const issues=await page.evaluate(async order=>{
   await document.fonts.ready;
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const errors=[];
   for(const id of order){
    const scene=document.querySelector('.nomination');
    const box=selector=>scene.querySelector(selector).getBoundingClientRect();
    const check=(ok,message)=>{if(!ok)errors.push(id+' '+message)};
    check(scene.dataset.previewPersona===id,'out of order');
    const art=box('.nom-art'),paper=box('.ballot'),title=box('.nom-art h2');
    check(Math.abs(paper.left+paper.right-innerWidth)<2,'paper not centred');
    check(art.height>=96&&title.bottom<=art.bottom+1&&title.top>=art.top-1,'portrait or title cut off');
    if(innerHeight>=741&&innerHeight>innerWidth)check(title.left>art.left+art.width*.4,'name on face');
    for(const el of document.querySelectorAll('#fullscreen-toggle,.nomination button,.nomination select,.nomination summary')){
     const r=el.getBoundingClientRect();
     if(!r.width)continue;
     const key=el.dataset.action||el.id||el.tagName;
     check(r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5,key+' outside viewport');
     check(!(r.right>innerWidth-98&&r.top<48),key+' under VK');
     check(el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),key+' not reachable');
    }
    scene.querySelector('.nom-next').click();
   }
   return errors;
  },CANDIDATE_ORDER);
  assert.deepEqual(issues,[],width+'×'+height+' '+issues.join(', '));
 }
 await page.setViewportSize({width:375,height:829});
 await page.locator('.era select').selectOption('empire');
 await page.locator('.nomination[data-faction=empire]').waitFor();
 await page.locator('.nom-art summary').tap();
 await page.locator('.nom-art[open]').waitFor();
 await page.touchscreen.tap(30,30);
 await page.locator('.nom-art[open]').waitFor({state:'hidden'});
 for(const selector of ['.btop .players','.airport-mode','.ability .info','.select .nom-sheet-history']){
  await page.locator(selector).tap();
  await page.locator('dialog[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('dialog[open]').waitFor({state:'hidden'});
 }
 console.log('VK ballot layout, all 16 candidates and selection controls passed.');
}finally{await browser.close()}
