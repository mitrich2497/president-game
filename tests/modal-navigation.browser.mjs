import assert from 'node:assert/strict';
import {newGame} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const mobile=process.argv.includes('--phone');
 const page=await browser.newPage({viewport:mobile?{width:320,height:480}:{width:1440,height:900},
  hasTouch:mobile,isMobile:mobile,locale:'ru-RU',reducedMotion:'reduce'});
 const failures=[];
 page.on('pageerror',err=>failures.push(err.message));
 page.setDefaultTimeout(7500);
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 const state=newGame({players:['catherine','nicholas'].map(persona=>({persona,bot:false}))});
 state.regions[1]={owner:0,level:'base',infrastructure:{}};
 await page.addInitScript(saved=>{
  localStorage.setItem('president.campaign.v1',saved);
  localStorage.setItem('president.sound.v1','off');
  localStorage.setItem('president.motion.v1','reduced');
 },JSON.stringify(state));
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 const visible=s=>page.locator(s+':visible').first();
 const key=async s=>{const el=visible(s);await el.waitFor();await el.focus();await page.keyboard.press('Enter');};
 const action=a=>'[data-action="'+a+'"]';
 const tap=a=>key('#dialog '+action(a));
 const open=a=>key('#app '+action(a));
 const focused=s=>visible(s+':focus').waitFor();
 const back=async s=>{await page.keyboard.press('Escape');await focused(s);};
 const named=async()=>{
  const scope=page.locator('#dialog[open]');
  assert.equal(await scope.getByRole('button',{name:'',exact:true}).count(),0,'Unnamed control in '+await scope.getAttribute('aria-label'));
 };
 await open('settings');
 await key('#dialog [data-tab="news"]');
 await named();
 await tap('newsPreview');
 await visible('.settings-example').waitFor();
 await named();
 await back('#dialog '+action('newsPreview'));
 await tap('helpDesk');
 await visible('.settings-help').waitFor();
 await back('#dialog '+action('helpDesk'));
 await key('#dialog [data-tab="audio"]');
 // Rebuilding the muted main menu should not lose the place of the launcher.
 await tap('settingsSound');await visible('#dialog [data-action="settingsSound"][aria-pressed=true]').waitFor();
 await tap('settingsSound');await visible('#dialog [data-action="settingsSound"][aria-pressed=false]').waitFor();
 await back('#app '+action('settings'));
 await open('decks');
 await named();
 await tap('deckSearchOpen');
 await focused('[data-deck-search]');
 await tap('deckHome');
 await focused(action('deckSearchOpen'));
 await tap('deckKind');
 await tap('deckCard');
 await named();
 await key('#dialog [data-direction="1"]');
 await focused('.folio-reading[data-index="1"] [data-direction="1"]');
 await page.keyboard.press('Enter');
 await focused('.folio-reading[data-index="2"] [data-direction="1"]');
 await tap('deckBackToList');
 assert.equal(await page.locator('#dialog [data-action="deckCard"]').nth(2).evaluate(el=>el===document.activeElement),true);
 await tap('deckHome');
 await focused('.folio-shelf');
 await back('#app '+action('decks'));
 await open('resume');
 await visible('body:not(.campaign-entering) .mast-menu').waitFor();
 // WebKit reserves the first Escape after entering fullscreen for the browser.
 await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen();});
 await key('.mast-menu');
 await tap('settings');
 await back('#dialog .pause-key'+action('settings'));
 await back('.mast-menu');
 await open('log');
 await key('#dialog [data-tab="news"]');
 await tap('newsSettings');
 await visible('.edition-news-page').waitFor();
 await back('#dialog '+action('newsSettings'));
 await back('#app '+action('log'));
 await open('office');
 await visible('#cabinet-title').waitFor();
 await named();
 for(const name of ['map','summary','deals']){
  const trigger='#dialog [data-office="'+name+'"]';
  await key(trigger);
  await focused(name==='deals'?'#deals-title':mobile?'.atlas-tabs [aria-pressed=true]':'#atlas-title');
  // The atlas paints the active city's details in the next animation frame.
  if(name!=='deals')await visible('.atlas-open-city[aria-label]').waitFor();
  await named();
  if(name==='map'){
   await key('.atlas-open-city');
   await visible('.cl-back').waitFor();
   assert.equal(await visible('.cl-back').getAttribute('aria-label'),'К карте');
   await back('.atlas-open-city');
  }
  if(name==='summary'){
   for(const [selector,expected] of [['.atlas-portfolio','.salon-regions'],['.atlas-deals','#deals-title'],['.atlas-open-city','.city-dialog']]){
    await key(selector);await visible(expected).waitFor();
    if(selector==='.atlas-open-city')assert.equal(await visible('.cl-back').getAttribute('aria-label'),'К городам');
    await back(selector);
   }
  }
  await back(trigger);
 }
 await back('#app '+action('office'));
 assert.deepEqual(failures,[]);
 console.log('Keyboard return, named actions and Escape passed.');
}finally{await browser.close()}
