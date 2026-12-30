// A court visit asks the other players in order. Only a card pick commits a lawsuit.
import assert from 'node:assert/strict';
import {newGame,reduce,canSwapAfterCourt} from '../web/engine.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL('vk.html?vk_platform=mobile_android',process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const initial=newGame({players:['elizabeth','kerensky','lenin','kolchak'].map(persona=>({persona,bot:false}))});
initial.players[0].position=7;
initial.players[0].hand=['clean','false-votes'];
const game=reduce(initial,{type:'ROLL',dice:[2,3]});
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,locale:'ru-RU',reducedMotion:'reduce'});
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 await page.addInitScript(game=>{
  Object.defineProperty(document,'fullscreenEnabled',{value:false});
  localStorage.setItem('president.sound.v1','off');
  localStorage.setItem('president.campaign.v1',JSON.stringify(game));
 },game);
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('president.campaign.v1')));
 const dialog=page.locator('#dialog[open]');
 const tap=action=>dialog.locator('[data-action="'+action+'"]').tap();
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('[data-action=resume]').tap();
 assert.ok(await page.evaluate(()=>document.body.classList.contains('vk-launch')));
 const parties=dialog.locator('.court-caption strong');
 await parties.first().waitFor();
 assert.deepEqual(await parties.allTextContents(),[game.players[1].name,game.players[0].name]);
 for(const [width,height] of [[320,568],[568,320],[390,844]]){
  await page.setViewportSize({width,height});
  // On WebKit the visual viewport can finish rotating after innerWidth.
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&
   Math.abs(visualViewport.width-w)<1&&Math.abs(visualViewport.height-h)<1,[width,height]);
  const issues=await dialog.evaluate(async el=>{
   await document.fonts.ready;
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const errors=[];
   if(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)errors.push('scroll');
   const question=el.querySelector('.court-question').getBoundingClientRect();
   for(const name of el.querySelectorAll('.court-caption')){
    if(name.getBoundingClientRect().bottom>question.top+1)errors.push(name.textContent);
   }
   for(const button of el.querySelectorAll('button')){
    const r=button.getBoundingClientRect();
    if(r.right>innerWidth-98&&r.top<48||!button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))errors.push(button.dataset.action);
   }
   return errors;
  });
  assert.deepEqual(issues,[],width+' × '+height);
 }
 await tap('courtDecline');
 await parties.filter({hasText:game.players[2].name}).waitFor();
 await tap('courtAccuse');
 const cards=dialog.locator('[data-action=sueCard]');
 await cards.first().waitFor();
 assert.equal(await cards.count(),2);
 assert.doesNotMatch(await dialog.innerText(),/Чистая репутация|Фальшивые голоса/);
 assert.deepEqual((await saved()).decision.queue,[2,3]);
 await cards.first().tap();
 await dialog.locator('.folio-verdict').waitFor();
 assert.equal((await saved()).decision.caseResult.cardId,'clean');
 await dialog.locator('.folio-verdict .deck-button').tap();
 await parties.filter({hasText:game.players[3].name}).waitFor();
 await tap('courtDecline');
 await dialog.waitFor({state:'hidden'});
 assert.ok(canSwapAfterCourt(await saved()));
}finally{await browser.close()}
