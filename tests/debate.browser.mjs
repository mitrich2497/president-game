// node tests/debate.browser.mjs http://127.0.0.1:4189/ [chromium|webkit]
import assert from 'node:assert/strict';
import {scenario} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4189/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
url.searchParams.set('trial','debate');
url.searchParams.set('keep','1');
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
const key='president.campaign.v1';
const saved=JSON.stringify(scenario('multiplayer'));
try{
 for(const [width,height,reducedMotion] of [[390,844,'no-preference'],[1366,768,'reduce']]){
  const phone=width<600;
  const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  // Keep the 70 ms interval stable even on a heavily loaded test machine.
  const start=new Date('2026-01-01T10:00:00Z');
  await page.clock.install({time:start});
  await page.addInitScript(({key,saved})=>{
   localStorage.setItem(key,saved);
   localStorage.setItem('president.sound.v1','off');
  },{key,saved});
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  const action=name=>page.locator('[data-action="'+name+'"]');
  async function doublePress(name,next){
   const button=action(name);
   await button.waitFor();
   await page.clock.fastForward(1100);
   assert(await button.isEnabled());
   const {x,y,width,height}=await button.boundingBox();
   const tap=()=>phone?page.touchscreen.tap(x+width/2,y+height/2):page.mouse.click(x+width/2,y+height/2);
   await tap();
   await page.clock.fastForward(70);
   await tap();
   assert(await action(next).isVisible(),name+' must stop at '+next);
  }
  await action('debateSelect').first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await page.clock.pauseAt(new Date(start.getTime()+60000));
  await doublePress('debateConfirm','debateHandoff');
  assert.equal(await action('debateSelect').count(),0);
  await doublePress('debateHandoff','debateConfirm');
  await page.locator('[data-strategy="attack"]').click({force:true});
  await doublePress('debateConfirm','debateRoll');
  // Defense gets +2. First tie 4–4, then 6–5.
  await page.evaluate(()=>{
   const original=Math.random,values=[2,4,4,5];
   Math.random=()=>{const v=values.shift();if(!values.length)Math.random=original;return (v-.5)/6;};
  });
  await doublePress('debateRoll','debateRoll');
  assert.equal(await page.locator('.debate').getAttribute('data-stage'),'tie');
  await doublePress('debateRoll','debateContinue');
  assert.deepEqual(await page.locator('.db-score strong').allTextContents(),['6','5']);
  await page.clock.resume();
  // On the result screen a strategy medallion used to expand to the full
  // width of its rule and push the caption across the neighbouring card.
  await action('debateHelp').click();
  for(const [w,h] of [[568,320],[360,480],[width,height]]){
   await page.setViewportSize({width:w,height:h});
   await page.locator('.db-rules').waitFor();
   const fit=await page.locator('.db-rules').evaluate(async rules=>{
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const r=rules.getBoundingClientRect();
    const captions=[...rules.querySelectorAll('.db-cycle .db-panel>span')];
    return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1&&
     captions.length===3&&captions.every(span=>{
      const card=span.parentNode.getBoundingClientRect(),text=span.getBoundingClientRect();
      return text.width>0&&text.left>=card.left-1&&text.right<=card.right+1;
     });
   });
   assert.ok(fit,`Strategy explanations must stay on their cards at ${w}×${h}`);
  }
  await page.locator('.db-confirm').click();
  await action('debateContinue').click();
  await page.locator('.nomination').waitFor();
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),saved);
  assert.equal(new URL(page.url()).searchParams.get('trial'),null);
  assert.equal(new URL(page.url()).searchParams.get('keep'),'1');
  await page.reload({waitUntil:'domcontentloaded'});
  await action('resume').first().waitFor();
  assert.equal(await page.locator('.debate').count(),0);
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),width,height,'repeat taps, tie, result and trial exit passed');
  await page.close();
 }
}finally{await browser.close();}
