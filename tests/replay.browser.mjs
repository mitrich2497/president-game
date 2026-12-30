// Play the public results reel locally. No account or room service is involved.
import assert from 'node:assert/strict';
import {newGame,reduce,voteTarget} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';

const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL('vk.html?vk_platform=mobile_android',process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
function finished(history){
 const s=newGame();
 s.players[0].bonusVotes=voteTarget(s)-1;
 const result=reduce(reduce(s,{type:'ROLL',dice:[1,2]}),{type:'BUY'});
 result.round=35;
 result.history=history?Array.from({length:35},(_,i)=>[i,i,i*2%26,2000+i*125.5,2000-i*10]):[];
 assert.equal(parseCampaign(JSON.stringify(result))?.history.length,history?35:0);
 return JSON.stringify(result);
}
async function run(legacy){
 const errors=[];
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(16000);
 page.on('pageerror',err=>errors.push(err.message));
 await page.addInitScript(saved=>{
  Object.defineProperty(document,'fullscreenEnabled',{value:false});
  localStorage.setItem('president.campaign.v1',saved);
  localStorage.setItem('president.sound.v1','off');
 },finished(!legacy));
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('[data-action=resume]:visible').first().click();
 await page.locator('.election-chart').click();
 const at=s=>page.locator('.history-mount '+s);
 const replay=at('#replay'),graph=at('#graph');
 const playing=async()=>await replay.getAttribute('aria-pressed')==='true';
 const round=async()=>Number(await graph.getAttribute('aria-valuenow'));
 await graph.waitFor();
 assert.equal(await round(),35);
 if(legacy){
  assert.ok(await replay.isHidden());
  assert.equal(await graph.getAttribute('aria-disabled'),'true');
  assert.equal(await at('.swing:visible').count(),0);
 }else{
  const snapshot=await page.evaluate(()=>localStorage.getItem('president.campaign.v1'));
  await replay.click();
  assert.ok(await playing());
  assert.ok(await round()<35);
  await page.waitForFunction(()=>Number(document.querySelector('.history-mount').shadowRoot.querySelector('#graph').getAttribute('aria-valuenow'))>=1);
  await replay.click();
  assert.ok(!await playing());
  const held=await round();
  await page.waitForTimeout(1000);
  assert.equal(await round(),held,'pause must stop the timer');
  await graph.press('Home');
  assert.equal(await round(),0);
  await at('#after').click();
  assert.equal(await round(),1);
  assert.equal(await at('[data-key="0"] .swing').textContent(),'+1');
  await replay.click();
  await at('#finance').click();
  assert.ok(!await playing());
  await graph.press('Home');
  await graph.press('ArrowRight');
  const firstSeat=at('[data-key="0"]');
  assert.equal((await firstSeat.locator('.swing').textContent()).replaceAll('\u00a0',' '),'+125,5 млн ₽');
  await replay.click();
  await firstSeat.click();
  assert.ok(!await playing());
  assert.equal(await firstSeat.getAttribute('aria-pressed'),'true');
  await page.setViewportSize({width:844,height:390});
  await at('#support').click();
  const box=await graph.boundingBox();
  await page.mouse.move(box.x+box.width*.15,box.y+box.height/2);
  await page.mouse.down();
  const from=await round();
  await page.mouse.move(box.x+box.width*.74,box.y+box.height/2,{steps:10});
  await page.mouse.up();
  assert.ok(await round()>from);
  await graph.press('End');
  await at('#before').click();
  assert.equal(await round(),34);
  await replay.click();
  await page.waitForFunction(()=>document.querySelector('.history-mount').shadowRoot.querySelector('#replay').getAttribute('aria-pressed')==='false');
  assert.equal(await round(),35);
  assert.ok(await at('#after').isDisabled());
  await replay.click();
  await page.locator('.election-back').click();
  assert.ok(await page.evaluate(()=>document.body.classList.contains('vk-launch')));
  await page.locator('.election-chart').click();
  await page.waitForTimeout(1100);
  assert.equal(await round(),35);
  assert.ok(!await playing());
  for(const [width,height]of [[320,480],[480,320],[390,844],[768,1024]]){
   await page.setViewportSize({width,height});
   for(const selector of ['#finance','#support']){
    const tab=at(selector);
    await tab.click();
    assert.equal(await tab.getAttribute('aria-pressed'),'true');
    const visible=await tab.evaluate(button=>{
     const r=button.getBoundingClientRect(),root=button.getRootNode();
     return [.1,.5,.9].every(f=>{
      const x=r.left+f*r.width,y=r.top+r.height/2;
      return (x<innerWidth-98||y>48)&&document.elementFromPoint(x,y)===root.host&&button.contains(root.elementFromPoint(x,y));
     });
    });
    assert.ok(visible,selector+' must not be occluded at '+width+'×'+height);
   }
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('president.campaign.v1')),snapshot);
 }
 assert.deepEqual(errors,[]);
 await page.close();
}
try{
 await run(false);
 await run(true);
 console.log('Round playback, manual timing, drag, exact budgets, rotation, stats navigation and old saves passed.');
}finally{await browser.close()}
