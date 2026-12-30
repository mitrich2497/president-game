// Start, midpoint and end of an actual turn. The hit test samples frames,
// not a timeout chosen to approximate when the animation should be over.
import assert from 'node:assert/strict';
import {newGame,reduce} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';

const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
const start=()=>newGame({players:['nicholas','lenin'].map(persona=>({persona,bot:false}))});
const land=s=>reduce(s,{type:'ROLL',dice:[2,1]});
const key='president.campaign.v1',errors=[];
async function fixed(node){
 const findings=await node.evaluate(async root=>{
  await document.fonts.ready;
  const animations=document.getAnimations().filter(a=>a.effect?.target&&
   (root.contains(a.effect.target)||a.effect.target.contains(root))&&a.effect.getTiming().iterations===1);
  const buttons=[...root.querySelectorAll('button:enabled')].filter(e=>e.offsetWidth&&e.offsetHeight);
  const before=buttons.map(b=>b.getBoundingClientRect()),errors=[];
  if(!buttons.length)errors.push('no buttons');
  const times=[0,.18,.51,.89,1];
  for(const a of animations)a.pause();
  for(const fraction of times){
   for(const a of animations)a.currentTime=Math.max(0,a.effect.getComputedTiming().endTime*fraction-.1);
   await new Promise(r=>requestAnimationFrame(r));
   for(const [i,el] of buttons.entries()){
    if(!el.isConnected)continue;
    const rect=el.getBoundingClientRect(),label=el.dataset.action||el.title||el.className;
    if(['x','y','width','height'].some(k=>Math.abs(rect[k]-before[i][k])>1.5))errors.push(label+' moved at '+fraction);
    for(const x of [.25,.5,.75]){
     if(!el.contains(document.elementFromPoint(rect.left+rect.width*x,rect.top+rect.height*.5)))errors.push(label+' covered at '+fraction);
    }
   }
  }
  for(const a of animations)a.play();
  return [...new Set(errors)];
 });
 assert.deepEqual(findings,[]);
}
try{
 for(const [width,height]of [[390,844],[1440,900]]){
  const page=await browser.newPage({viewport:{width,height},locale:'ru-RU',isMobile:width<600,hasTouch:width<600,reducedMotion:'no-preference'});
  page.setDefaultTimeout(10500);
  await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>{
   Object.defineProperty(document,'fullscreenEnabled',{value:false});
   window.cues=[];
   const animate=Element.prototype.animate;
   Element.prototype.animate=function(...args){
    if(this.matches('.seat-budget,.seat-votes,.kicker,.balance,.rail-train,.sw-fleur'))window.cues.push(this.getAttribute('class'));
    return animate.apply(this,args);
   };
  });
  const locate=selector=>page.locator(selector+':visible').first();
  const click=selector=>locate(selector).click();
  async function load(s,reduced=false){
   const raw=JSON.stringify(s);
   assert.ok(parseCampaign(raw));
   await page.evaluate(({key,raw,reduced})=>{
    localStorage.clear();sessionStorage.clear();
    localStorage.setItem('president.sound.v1','off');
    localStorage.setItem('president.motion.v1',reduced?'reduced':'full');
    localStorage.setItem(key,raw);
   },{key,raw,reduced});
   await page.reload({waitUntil:'domcontentloaded'});
   await click('[data-action=resume]');
   await locate('.study').waitFor();
   await page.locator('.campaign-entrance').waitFor({state:'detached'});
  }
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await load(land(start()));
  await click('[data-action=buy]');
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).regions[3]?.owner===0,key);
  await click('.order [data-action=end]');
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).current===1,key);
  await locate('.turn-identity[data-actor="1"]').waitFor();
  const cues=await page.evaluate(()=>window.cues);
  assert.ok(cues.includes('kicker'),'next player label '+width+' '+cues);
  assert.ok(cues.some(c=>/balance|seat-budget/.test(c)),'cash feedback '+width+' '+cues);
  assert.equal(await page.locator('#effects-layer .vfx-resource,.cinematic-moment').count(),0);
  // The next human receives the news about the opponent's purchase.
  await click('#campaign-news .chronicle-ok');
  await click('[data-action=menu]');
  await fixed(locate('#dialog[open]'));
  await click('#dialog button[data-action=close]');
  await page.locator('#dialog[open]').waitFor({state:'detached'});
  await click('[data-action=cards]');
  await fixed(locate('#dialog[open]'));
  const snow=start();snow.players[0].position=1;snow.decks.swan=['blizzard'];
  await load(land(snow));
  const effect=page.locator('.sw-art canvas');
  await effect.waitFor({state:'attached'});
  await fixed(locate('#dialog[open]'));
  await page.emulateMedia({reducedMotion:'reduce'});
  await effect.waitFor({state:'detached',timeout:1500});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await load(land(snow),true);
  await locate('.swan-scene').waitFor();
  assert.equal(await effect.count(),0);
  assert.deepEqual(await page.evaluate(()=>window.cues),[]);
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('Stable turn, cards, pause, snow, payment and player change on phone and desktop.');
}finally{await browser.close()}
