// Use a local development server or the Pages build. No existing save is needed.
import assert from 'node:assert/strict';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
url.search='?test=1&ballot=catherine';
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(10000);
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('.nom-final:visible').waitFor();
 await page.evaluate(()=>document.fonts.ready);
 for(const [width,height] of [[390,844],[844,390],[568,320],[320,480],[1024,600],[768,1024]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
  // Wait for the resized container's grid and shadow content to settle.
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  for(const selector of ['#fullscreen-toggle','.nom-final']){
   const actionable=await page.locator(selector).evaluate(el=>{
    const r=el.getBoundingClientRect();
    return r.left>=0&&r.top>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5
     &&r.width>0&&r.height>0&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
   });
   assert(actionable,selector+' outside viewport or covered at '+width+'×'+height);
  }
 }
 await page.locator('.nom-final').tap();
 await page.locator('.study .board-window').waitFor();
 console.log('Ballot rotation and one-tap start passed.');
}finally{await browser.close();}
