// With the dev server running and Playwright installed:
// node tests/fullscreen.browser.mjs http://127.0.0.1:4175/ [chromium|webkit]
import assert from 'node:assert/strict';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
const page=await browser.newPage({viewport:{width:1366,height:768}});
page.setDefaultTimeout(15000);
const full=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
async function expectFull(expected){
 await page.waitForFunction(value=>!!(document.fullscreenElement||document.webkitFullscreenElement)===value,expected);
 assert.equal(await page.evaluate(full),expected);
}
async function pressEdge(selector,expected){
 const button=page.locator(selector);
 const {x,y,width}=await button.boundingBox();
 await page.mouse.move(x+width-2,y+2);
 await page.mouse.down();
 await page.waitForTimeout(260);
 await page.mouse.up();
 await expectFull(expected);
 assert.equal(await button.getAttribute('aria-pressed'),String(expected));
}
try{
 url.search='?test=1&scene=multiplayer';
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('.mast-menu').waitFor();
 await page.evaluate(()=>document.fonts.ready);
 await pressEdge('.mast-toggleFull',true);
 await page.locator('.mast-menu').click();
 const shortcut='.pause-key[data-action="toggleFull"]';
 await page.locator(shortcut).waitFor();
 await page.waitForTimeout(500);
 await pressEdge(shortcut,false);
 await pressEdge(shortcut,true);
 await pressEdge(shortcut,false);

 // The bot pays bail 950 ms after startup. Hold the button through its update.
 for(const cancel of [false,true]){
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  try{
   const t=new Date('2026-01-01T10:00:00Z');
   await p.clock.install({time:t});
   await p.clock.pauseAt(new Date(t.getTime()+10000));
   url.search='?test=1&jail=bot-pay';
   await p.goto(url.href,{waitUntil:'domcontentloaded'});
   // The Pages launcher imports the game after DOMContentLoaded. Start the
   // 950 ms interval only once the simulated bot's scene is mounted.
   await p.locator('#app .court-choice [data-action="jailTry"]').waitFor();
   await p.evaluate(()=>document.fonts.ready);
   await p.clock.runFor(250);
   const button=p.locator('.mast-toggleFull');
   await button.click({force:true});
   await p.waitForFunction(full);
   await p.clock.runFor(630);
   const inJail=()=>p.locator('#app .court-choice [data-action="jailTry"]').isVisible();
   assert(await inJail());
   const handle=await button.elementHandle();
   const {x,y,width,height}=await button.boundingBox();
   await p.mouse.move(x+width/2,y+height/2);
   await p.mouse.down();
   await p.clock.runFor(150);
   assert.equal(await inJail(),false);
   assert(await handle.evaluate(el=>el.isConnected));
   assert(await p.evaluate(full));
   if(cancel)await p.mouse.move(10,10);
   await p.mouse.up();
   await p.clock.runFor(100);
   if(!cancel)await p.waitForFunction(()=>!document.fullscreenElement&&!document.webkitFullscreenElement);
   assert.equal(await p.evaluate(full),cancel);
  }finally{await p.close();}
 }
 console.log('Fullscreen edges, bot update and release outside passed.');
}finally{await browser.close();}
