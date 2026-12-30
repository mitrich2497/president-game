// An arrival, an exchange, a private decision, a hand-off and a paged list.
// Game actions always go through the public buttons on a local server.
import assert from 'node:assert/strict';
import {newGame,reduce,swapResponder} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
const start=(who='nicholas')=>newGame({players:[who,'kerensky','catherine','lenin'].map(persona=>({persona,bot:false}))});
const roll=s=>reduce(s,{type:'ROLL',dice:[2,1]});
function swan(name,hero){
 const s=start(hero);s.decks.swan=[name];s.players[0].position=1;
 return roll(s);
}
function works(){
 const s=swan('construction');
 for(const [i,n]of [3,5,15,19,21,47,37,29].entries())s.regions[n]={owner:1+(i%3),level:'base'};
 return reduce(s,{type:'SWAN',accept:true});
}
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ru-RU',reducedMotion:'reduce'});
 page.setDefaultTimeout(12500);
 await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}));
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('response',r=>{if(r.status()>=400&&r.request().resourceType()==='image')errors.push(r.url())});
 const find=selector=>page.locator(selector).first();
 const key='president.campaign.v1';
 const saved=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 async function settle(){
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
 }
 // Start on the action itself. Chromium receives real touch input, including
 // any compatibility click. WebKit exposes touch events but no drag driver.
 const cdp=browser.browserType()===chromium?await page.context().newCDPSession(page):null;
 async function swipe(button,direction,{vertical=false,cancel=false}={}){
  const box=await button.boundingBox();
  const dx=vertical?6:direction*box.width*.62,dy=vertical?82:3;
  for(const [phase,t] of [['start',0],['move',.33],['move',.66],['move',1],[cancel?'cancel':'end',1]]){
   const x=box.x+box.width/2+dx*(t-.5),y=box.y+box.height/2+dy*t;
   const down=phase==='start'||phase==='move';
   if(cdp){
    const type='touch'+phase[0].toUpperCase()+phase.slice(1);
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:down?[{x,y,id:1}]:[]});
   }else{
    const point={clientX:x,clientY:y,pageX:x,pageY:y,identifier:1};
    await button.dispatchEvent('touch'+phase,{touches:down?[point]:[],changedTouches:[point]});
   }
  }
  await settle();
 }
 async function checkPaging(list){
  const all=page.locator(list+'>:first-child>button');
  const visible=page.locator(list+'>:first-child>button:not([hidden])');
  await visible.first().waitFor();await settle();
  const ids=buttons=>buttons.evaluateAll(nodes=>nodes.map(b=>b.dataset.value??b.dataset.card));
  const order=await ids(all),first=await ids(visible);
  assert.ok(order.length>first.length);
  const second=order.slice(first.length,2*first.length);
  const before=await saved();
  await swipe(visible.first(),1);
  assert.deepEqual(await ids(visible),first,'Right swipe cannot wrap the first page');
  await swipe(visible.first(),-1,{vertical:true});
  await swipe(visible.first(),-1,{cancel:true});
  assert.deepEqual(await ids(visible),first,'Vertical and cancelled gestures leave the page intact');
  await swipe(visible.first(),-1);
  assert.deepEqual(await ids(visible),second,list+' left swipe advances exactly one page');
  await swipe(visible.first(),1);
  assert.deepEqual(await ids(visible),first,list+' right swipe returns to the first page');
  await swipe(visible.first(),-1);
  assert.deepEqual(await saved(),before,'Dragging over a button must not submit the decision');
  await visible.first().tap();
  return {value:second[0],index:first.length};
 }
 async function size(width,height){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&
   Math.abs(visualViewport.width-w)<1&&Math.abs(visualViewport.height-h)<1,[width,height]);
  await settle();
 }
 async function restore(state){
  const raw=JSON.stringify(state);assert.ok(parseCampaign(raw));
  await page.evaluate(({key,raw})=>{localStorage.clear();sessionStorage.clear();localStorage.setItem('president.sound.v1','off');localStorage.setItem(key,raw)},{key,raw});
  await page.reload({waitUntil:'domcontentloaded'});
  await find('[data-action=resume]').click();
  await settle();
 }
 async function check(selector){
  await find(selector).waitFor();
  await settle();
  const problems=await find(selector).evaluate(node=>{
   const issues=[];
   for(const el of node.querySelectorAll('button:not([hidden]),strong,b,small,p')){
    const r=el.getBoundingClientRect();
    if(!r.width||!r.height||el.closest('[hidden]'))continue;
    const label=el.textContent.trim().slice(0,27);
    if(el.tagName==='BUTTON'){
     if(!el.disabled&&(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||r.left< -2||r.right>innerWidth+2||r.bottom>innerHeight+2))issues.push('hit '+label);
     continue;
    }
    const range=document.createRange();range.selectNodeContents(el);
    const parent=el.closest('button')||node;
    const box=parent.getBoundingClientRect();
    for(const text of range.getClientRects()){
     if(text.top<box.top-4||text.bottom>box.bottom+4||text.left<box.left-4||text.right>box.right+4)issues.push('clip '+label);
    }
   }
   return issues;
  });
  assert.deepEqual(problems,[],selector+' '+JSON.stringify(page.viewportSize())+' '+problems.join(', '));
 }
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await find('[data-action=decks]').tap();
 await find('.folio-shelf[data-deck=swan]').tap();
 const card=await checkPaging('.fp-library');
 await find('.folio-reading[data-index="'+card.index+'"]').waitFor();
 await swipe(find('.folio-reading'),-1);
 await find('.folio-reading[data-index="'+(card.index+1)+'"]').waitFor();
 await swipe(find('.folio-reading'),1);
 await find('.folio-reading[data-index="'+card.index+'"]').waitFor();
 await restore(works());
 const projectState=await saved();
 const project=await checkPaging('.fp-projects');
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).decision?.kind!=='cardChoice',key);
 assert.deepEqual((await saved()).regions,reduce(projectState,{type:'CARD_CHOICE',value:project.value}).regions);
 await cdp?.detach();
 const visit=start();visit.players[0].position=31;
 visit.players[0].hand=['false-votes','voter-bribery'];
 const consult=roll(visit);assert.ok(swapResponder(consult));
 await restore(consult);
 for(const [w,h]of [[390,844],[1440,900],[568,320],[320,480],[280,460]]){
  await size(w,h);await check('.counsel[data-note=true]');
 }
 await find('.counsel [data-action=swap]').click();
 await check('dialog[open] .dl-lawyer');
 const choose=find('dialog[open] [data-action=chooseLawyer]');
 await choose.click();
 const submit=find('dialog[open] [data-confirm-slot="0"]:enabled');
 await submit.waitFor();
 assert.deepEqual((await saved()).players[0].hand,visit.players[0].hand);
 await submit.click();
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).decision?.kind==='reaction',key);
 // A private receipt can remain in front of the response until dismissed.
 if(await page.locator('dialog[open]').count())await find('dialog[open] [data-action=close]:visible').click();
 await check('.counsel[data-counter=true]');
 await find('.counsel [data-action=reactionNo]').click();
 const declined=await saved();
 assert.equal(declined.current,0);assert.equal(declined.decision.kind,'end');
 await size(390,844);
 await restore(swan('debates','milyukov'));
 await page.evaluate(()=>document.body.classList.add('vk-launch'));
 for(const [w,h]of [[768,1024],[390,844],[480,320],[568,320]]){
  await size(w,h);
  const clear=await find('dialog[open] .sw-tools').evaluate(bar=>{
   const name=bar.parentElement.querySelector('.sw-identity b');
   const text=document.createRange();text.selectNodeContents(name);
   // The portrait layout puts the candidate on the next line.
   const tools=bar.getBoundingClientRect();
   return [...text.getClientRects()].every(r=>r.right<=tools.left+1||r.top>=tools.bottom-1||r.bottom<=tools.top+1)&&
    [...bar.querySelectorAll('button')].every(b=>{
     const r=b.getBoundingClientRect();
     return (r.top>=48||r.right<=innerWidth-98)&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
  });
  assert.ok(clear,'Candidate name and VK menu must clear the event controls '+w+'×'+h);
 }
 await size(390,844);
 await find('dialog[open] [data-action=swanPass]').click();
 await find('.st-return button').click();
 assert.equal((await saved()).decision.recipient,undefined);
 await find('dialog[open] [data-action=swanPass]').click();
 await find('dialog[open] [data-action=swanTarget][data-target="2"]').click();
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).decision?.recipient===2,key);
 assert.equal(await page.locator('dialog[open] [data-action=swanPass]').count(),0);
 await size(1440,900);
 await restore(works());
 const list='.fp-projects',items=list+' .pr-ticket:not([hidden])';
 const tickets=page.locator(items);
 await tickets.nth(2).waitFor();await tickets.nth(2).focus();
 const anchor=await tickets.nth(2).getAttribute('data-value');
 await size(320,480);
 await page.waitForFunction(v=>document.activeElement?.dataset.value===v&&!document.activeElement.hidden,anchor);
 const state=await saved();
 const snapshot=async()=>tickets.evaluateAll(all=>all.map(el=>el.dataset.value));
 const first=await snapshot();
 await page.keyboard.press('ArrowRight');await settle();
 const next=await snapshot();
 assert.ok(!next.some(n=>first.includes(n)));
 assert.equal(await page.locator(items+':focus').count(),1);
 await page.keyboard.press('ArrowLeft');await settle();
 assert.deepEqual(await snapshot(),first);
 const forward=find(list+' [data-spread="1"]');
 for(let i=0;i<10&&await forward.isEnabled();i++)await forward.click();
 assert.ok(await forward.isDisabled());
 assert.deepEqual(await saved(),state);
 assert.equal(await page.locator('body :focus[hidden]').count(),0);
 await check(list);
 const selected=await tickets.last().getAttribute('data-value');
 await tickets.last().click();
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).decision?.kind!=='cardChoice',key);
 assert.deepEqual((await saved()).regions,reduce(state,{type:'CARD_CHOICE',value:selected}).regions);
 const travel=start();travel.players[0].position=43;travel.decks.travel=['industry'];
 await restore(roll(travel));
 for(const [w,h]of [[568,320],[480,320],[320,480],[390,844],[1440,900]]){
  await size(w,h);await check('.rail-pass[data-payment=true]');
 }
 await find('.rail-pass [data-action=travel]').click();
 await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).players[0].position===14,key);
 assert.deepEqual(errors,[]);
 console.log('Counsel, private hand, reaction, transfer, paging, swipes, rotation, ticket and real decisions passed.');
}finally{await browser.close()}
