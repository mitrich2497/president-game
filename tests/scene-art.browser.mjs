// Run against the local Pages build to include the runtime URL rewrites.
import assert from 'node:assert/strict';
import {newGame,reduce,scenario} from '../web/engine.js';
import {parseCampaign} from '../web/storage.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
const fresh=()=>newGame({players:['nicholas','lenin'].map(persona=>({persona,bot:false}))});
const cases=[];
const jailed=fresh();
jailed.phase='jailed';Object.assign(jailed.players[0],{position:12,jail:3});
cases.push([jailed,'.court-help-copy','courtHelp']);
const infra=scenario('infrastructure');
infra.scenario=null;
cases.push([infra,'.dl-infra','infraOpen']);
const travel=fresh();
travel.players[0].position=19;travel.decks.travel=['justice'];
cases.push([reduce(reduce(travel,{type:'ROLL',dice:[1,2]}),{type:'TRAVEL'}),'.dl-lawyer']);
const event=fresh();
event.players[0].position=1;event.decks.swan=['hotline'];
cases.push([reduce(event,{type:'ROLL',dice:[1,2]}),'.ev-swan']);
try{
 for(const [game,selector,action] of cases){
  const saved=JSON.stringify(game);
  assert.ok(parseCampaign(saved),selector);
  const errors=[];
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  page.setDefaultTimeout(11000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',resp=>{
   if(resp.status()>=400&&resp.request().resourceType()==='image')errors.push(resp.url());
  });
  await page.addInitScript(saved=>{
   Object.defineProperty(document,'fullscreenEnabled',{value:false});
   localStorage.setItem('president.campaign.v1',saved);
   localStorage.setItem('president.sound.v1','off');
  },saved);
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  const press=name=>page.locator('[data-action="'+name+'"]:visible').first().click();
  await press('resume');
  if(action)await press(action);
  await page.locator(selector).waitFor();
  const images=await page.locator(selector+' img').evaluateAll(async list=>{
   await Promise.all(list.map(i=>i.decode().catch(()=>{})));
   return list.map(i=>({url:i.currentSrc,ok:i.naturalWidth>0}));
  });
  assert.ok(images.length,selector);
  assert.deepEqual(images.filter(i=>!i.ok),[]);
  assert.deepEqual(errors,[]);
  console.log(selector,images.length,'images loaded');
  await page.close();
 }
}finally{await browser.close()}
