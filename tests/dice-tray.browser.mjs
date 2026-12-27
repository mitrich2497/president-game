// Run against the local game or a local Pages build, like mobile-board.browser.mjs.
import assert from 'node:assert/strict';
import {newGame,reduce} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
const fresh=()=>newGame({players:['kerensky','nicholas','lenin','kolchak'].map(persona=>({persona,bot:false}))});
const jail=fresh();jail.phase='jailed';Object.assign(jail.players[0],{position:12,jail:3});
const event=fresh();event.players[0].position=1;event.decks.swan=['hotline'];
const card=reduce(event,{type:'ROLL',dice:[1,2]});
try{
 for(const [width,height] of [[1440,850],[390,844],[320,480],[568,320]]){
  for(const [game,action] of [[fresh(),'roll'],[jail,'jailTry'],[card,'cardChoice']]){
   const page=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   page.setDefaultTimeout(15000);
   await page.addInitScript(saved=>{
    Object.defineProperty(document,'fullscreenEnabled',{value:false});
    localStorage.setItem('president.campaign.v1',saved);
    localStorage.setItem('president.sound.v1','off');
   },JSON.stringify(game));
   await page.goto(url.href,{waitUntil:'domcontentloaded'});
   const press=name=>page.locator('[data-action="'+name+'"]:visible').first().click();
   await press('resume');
   await page.locator('.board-window').waitFor();
   await page.locator('.campaign-entrance').waitFor({state:'detached'});
   if(width===1440&&action==='roll')await press('zoomIn');
   const selector='[data-action="'+action+'"]'+(action==='cardChoice'?'[data-value="roll"]':'');
   const button=page.locator(selector+':visible').first();
   await button.waitFor();
   await page.evaluate(()=>document.fonts.ready);
   // Observe both phases before the short auto-dismiss timer expires.
   const checks=await button.evaluate(el=>new Promise(resolve=>{
    const report=[];
    const timer=setTimeout(()=>resolve(report),5000);
    const observer=new MutationObserver(()=>{
     const tray=document.querySelector('.dice-theatre');
     if(!tray||tray.classList.contains('settled')!==(report.length===1))return;
     const bounds=tray.getBoundingClientRect();
     const area=document.querySelector('.board-viewport').getBoundingClientRect();
     const next=tray.querySelector('.dice-skip'),b=next.getBoundingClientRect();
     const target=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
     report.push({
      boardVisible:bounds.top>area.top&&bounds.bottom<area.bottom&&getComputedStyle(document.querySelector('.board-window')).visibility==='visible',
      compact:bounds.width*bounds.height<innerWidth*innerHeight*.25,
      clickable:b.height>=38&&next.contains(target)&&next.scrollWidth<=next.clientWidth+1,
      fits:bounds.left>=0&&bounds.right<=innerWidth&&bounds.top>=0&&bounds.bottom<=innerHeight,
      revealed:tray.querySelector('.dice-outcome').getAttribute('aria-hidden')==='false'
     });
     if(report.length===2){clearTimeout(timer);observer.disconnect();resolve(report);}
     next.click();
    });
    observer.observe(document.querySelector('#app'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    el.click();
   }));
   const label=width+'×'+height+' '+action;
   assert.deepEqual(checks,[false,true].map(revealed=>({boardVisible:true,compact:true,clickable:true,fits:true,revealed})),label);
   await page.locator('.dice-theatre').waitFor({state:'detached'});
   assert.deepEqual(errors,[],label);
   console.log(label,'OK');
   await page.close();
  }
 }
}finally{await browser.close()}
