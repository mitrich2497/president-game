// Run against the local game or a local copy of the Pages build.
import assert from 'node:assert/strict';
import {newGame} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage({viewport:{width:320,height:480},hasTouch:true,isMobile:true,locale:'ru-RU',reducedMotion:'reduce'});
 const failures=[];
 page.on('pageerror',err=>failures.push(err.message));
 page.setDefaultTimeout(10000);
 // Muting as the very first action should not open the system audio device.
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 const sound=page.locator('.palace-menu [data-action="sound"]');
 await sound.waitFor();
 await page.evaluate(()=>{
  window.audioStarts=0;
  window.AudioContext=class{constructor(){window.audioStarts++;throw Error('Unexpected audio startup');}};
 });
 assert.equal(await sound.getAttribute('aria-pressed'),'true');
 await sound.tap();
 await page.locator('.palace-menu [data-action="sound"][aria-pressed="false"]').waitFor();
 assert.equal(await page.evaluate(()=>window.audioStarts),0);

 const state=newGame({players:['catherine','nicholas'].map(persona=>({persona,bot:false}))});
 state.players[0].cash=2300;
 state.players[0].bonusVotes=6;
 const turn=text=>({id:++state.serial,turn:state.round,player:0,text});
 state.log.unshift(...Array.from({length:8},()=>turn('Екатерина II: 3 + 2 = 5.')).reverse());
 state.log.unshift(turn('Николай II → Екатерина II: 250 млн ₽ за остановку в Омск.'));
 await page.addInitScript(saved=>{
  Object.defineProperty(document,'fullscreenEnabled',{value:false});
  localStorage.setItem('president.campaign.v1',saved);
  localStorage.setItem('president.sound.v1','off');
 },JSON.stringify(state));
 const control=action=>page.locator('#dialog [data-action="'+action+'"]:visible').first();
 const tap=action=>control(action).tap();
 const tab=id=>page.locator('#dialog [data-tab="'+id+'"]').tap();
 const back=()=>page.locator('#dialog .edition-close').tap();
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('[data-action="resume"]:visible').first().tap();
 await page.locator('.mast-menu').tap();
 assert.match(await page.locator('.pause-figures').innerText(),/2,3\sмлрд\s₽\s*6%/);
 await tap('settings');
 assert.equal(await control('previewMusic').isDisabled(),true);
 assert.equal(await control('previewSound').isDisabled(),true);
 await tap('settingsEffects');
 assert.equal(await page.locator('#effects-volume').inputValue(),'0');
 await tap('settingsEffects');
 assert.equal(await page.locator('#effects-volume').inputValue(),'65');
 assert.equal(await control('settingsSound').getAttribute('aria-pressed'),'false');
 await tab('news');
 await tap('newsPreview');
 await page.keyboard.press('Escape');
 await page.locator('.edition-news-page').waitFor();
 await tap('helpDesk');
 await page.keyboard.press('Escape');
 await page.locator('.edition-news-page').waitFor();
 await tab('motion');
 await tap('settingsMotionPreview');
 await back();
 await page.locator('.table-menu-dialog').waitFor();
 await tap('settings');
 await page.keyboard.press('Escape');
 await page.locator('.table-menu-dialog').waitFor();
 await tap('log');
 const journal=page.locator('#dialog .salon-journal');
 await journal.locator('.salon-pages:visible').waitFor();
 await page.evaluate(()=>document.fonts.ready);
 assert.equal(await journal.locator('.neutral:visible').first().textContent(),'250 млн ₽');
 const next=journal.locator('[data-step="1"]'),prev=journal.locator('[data-step="-1"]');
 const initial=await next.boundingBox();
 let pages=1;
 while(await next.isEnabled()){
  await next.tap();
  assert.ok(++pages<=state.log.length);
  const rect=await next.boundingBox();
  assert.ok(Math.abs(rect.y-initial.y)<1 && Math.abs(rect.x-initial.x)<1,'Page arrows moved');
  assert.ok(rect.y+rect.height<=480,'Page arrow is offscreen');
 }
 assert.match(await journal.locator('article:visible').last().innerText(),/Начало кампании/);
 await prev.tap();
 assert.ok(await next.isEnabled());
 await page.locator('[data-tab="news"]').tap();
 await journal.locator('.journal-empty').waitFor();
 await tap('newsSettings');
 await page.locator('#dialog .edition-done').tap();
 await page.locator('#dialog .salon-journal [data-tab="news"][aria-pressed="true"]').waitFor();
 await tap('close');
 await page.locator('#dialog').waitFor({state:'hidden'});
 assert.deepEqual(failures,[]);
 console.log('Pause, muted preferences, nested dialogs, journal and back navigation passed.');
}finally{await browser.close()}
