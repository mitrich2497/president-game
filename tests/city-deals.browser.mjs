// Run against the local game server. Set DEAL_SCREENSHOTS to an existing directory to save previews.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';

const base=new URL(process.argv[2]||'http://127.0.0.1:48969/');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(base.hostname));
const api=process.env.PLAYWRIGHT_MODULE?await import(process.env.PLAYWRIGHT_MODULE):createRequire(import.meta.url)('playwright');
const browser=await api[process.argv[3]||'chromium'].launch();
const errors=[];
async function check(width,height){
 const mobile=width<1000;
 const page=await browser.newPage({viewport:{width,height},locale:'ru-RU',hasTouch:mobile,isMobile:mobile,
  reducedMotion:'reduce',deviceScaleFactor:1});
 page.setDefaultTimeout(30000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('office'))errors.push(r.status()+' '+r.url())});
 await page.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
 const scene=id=>page.goto(new URL('?test=1&scene='+id,base).href,{waitUntil:'domcontentloaded'});
 const el=key=>page.locator('[data-deal="'+key+'"]');
 const press=key=>el(key)[mobile?'tap':'click']();
 const body=()=>page.locator('.office-deals').innerText();
 async function fit(name){
  await page.locator('#deals-title').waitFor();
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  const bad=await page.locator('.office-deals').evaluate(root=>{
   const errors=[];
   for(const node of root.querySelectorAll('button, input, .deal-letter, .mail-who h2, .mail-note, .deal-header, .deal-recipient, .deal-badge, .deal-ident, .deal-caption h3, .deal-note, .deal-row, .deal-row strong, .deal-stats, .deal-paper')){
    const r=node.getBoundingClientRect();
    if(r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1||node.scrollHeight>node.clientHeight+3||node.scrollWidth>node.clientWidth+3)
     errors.push(node.outerHTML.slice(0,100)+' '+[r.left,r.top,r.right,r.bottom,node.scrollWidth,node.clientWidth,node.scrollHeight,node.clientHeight]);
   }
   return errors;
  });
  if(bad.length)errors.push([width,height,name,bad]);
  if(process.env.DEAL_SCREENSHOTS&&[390,1440].includes(width))
   await page.screenshot({path:path.join(process.env.DEAL_SCREENSHOTS,name+'-'+width+'.png')});
 }
 try{
  await scene('deals');
  await el('review').waitFor();
  await fit('bank');
  assert.match(await body(),/500 млн.*250 млн/s);
  await press('review');await fit('confirm');await press('confirm');
  await page.locator('.office-receipt').waitFor();
  assert.match(await page.locator('.office-receipt').innerText(),/250 млн/);
  const payment=await page.locator('.office-receipt').boundingBox();
  for(const key of ['[data-deal="back"]','.deal-cash']){
   const rect=await page.locator(key).boundingBox();
   assert.ok(rect.x+rect.width<=payment.x||rect.x>=payment.x+payment.width||
    rect.y+rect.height<=payment.y||rect.y>=payment.y+payment.height,'Payment notice covers '+key);
  }
  assert.doesNotMatch(await body(),/Омск/);
  assert.equal(await el('city').inputValue(),'45','Сразу доступен следующий победный выкуп');
  await el('city').selectOption('1');assert.ok(await el('review').isDisabled());
  await press('private');
  await el('price').fill('0');assert.ok(await el('offer').isDisabled());
  await el('buyer').selectOption('2');await el('price').fill('2001');
  assert.match(await body(),/До победы.*350 млн.*покупателю не хватает 1 млн/s);
  assert.doesNotMatch(await body(),/Победа по бюджету/);
  await el('price').fill('580');
  assert.match(await body(),/Победа по бюджету/);
  await page.locator('.office-receipt').waitFor({state:'detached'});
  await fit('offer');
  await press('offer');await el('cancel').waitFor();await fit('pending');
  assert.equal(await page.locator('.office-receipt').count(),0);
  assert.match(await page.locator('.deal-subtitle[role=status]').innerText(),/Предложение отправлено/);
  await el('city').selectOption('45');
  await press('private');await el('buyer').selectOption('1');await el('price').fill('300');
  await press('offer');await el('cancel').waitFor();
  await el('city').selectOption('1');assert.match(await body(),/Ленин/);
  await press('cancel');await el('review').waitFor();
  await el('city').selectOption('45');await press('cancel');await el('review').waitFor();
  await press('back');await page.locator('[data-office=summary]').click();
  await page.locator('.atlas-deals').click();await el('review').waitFor();
  await press('back');await page.locator('#atlas[data-mode=ledger]').waitFor();
  await page.locator('.atlas-close').click();
  assert.match(await page.locator('.cab-note').textContent(),/Победа по бюджету/);
  await page.locator('[data-office=advice]').click();
  assert.equal(await el('city').inputValue(),'45');
  await press('review');await press('confirm');
  await page.locator('.election-dialog').waitFor();
  assert.match(await page.locator('.election-dialog').innerText(),/Колчак/);
  await scene('deal-inbox');
  await el('reveal').waitFor();
  assert.doesNotMatch(await body(),/Омск|450|Колчак/);
  assert.match(await body(),/Николай II[\s\S]*игроку\s+2/);
  assert.equal(await page.locator('[data-deal=accept],[data-deal=decline]').count(),0);
  assert.equal(await page.locator('.deal-panorama').count(),0);
  await fit('sealed');
  await page.keyboard.press('Escape');
  if(width===320&&height===480){
   // The bottom of the opener and the top of Buy can share one point.
   // Replaying both clicks in one task makes this independent of test load.
   const ignored=await el('reveal').evaluate(open=>{
    const r=open.getBoundingClientRect();
    const tap=detail=>new MouseEvent('click',{bubbles:true,cancelable:true,clientX:r.right-25,clientY:r.bottom-2,detail});
    open.dispatchEvent(tap(1));
    return !document.querySelector('[data-deal=accept]').dispatchEvent(tap(2));
   });
   assert.ok(ignored,'Opening a letter must not also agree to buy a city');
  }else await press('reveal');
  await fit('buy');
  assert.match(await body(),/Омск/);
  assert.match(await page.locator('.deal-header .deal-recipient').innerText(),/Николай II/);
  await page.keyboard.press('Escape');
  await press('accept');
  await page.locator('.deal-caption h3',{hasText:'Казань'}).waitFor();
  assert.ok(await el('accept').isDisabled());
  assert.match(await body(),/150 млн/);await fit('short');
  await press('decline');await page.locator('.office-host').waitFor({state:'detached'});
  assert.equal(await page.locator('#dialog[open]').count(),0);
  if(width===390||width===1440){
   await scene('deals&panoramas=1');
   await el('city').waitFor();
   const cities=await el('city').locator('option').evaluateAll(options=>options.map(o=>[o.value,o.textContent]));
   assert.equal(cities.length,24);
   const paintings=new Set();
   for(const [position,name] of cities){
    await el('city').selectOption(position);
    assert.equal(await page.locator('.deal-caption h3').textContent(),name);
    const art=await page.locator('.deal-panorama').evaluate(async el=>{
     const image=new Image();
     image.src=getComputedStyle(el).backgroundImage.match(/url\("(.+)"\)/)[1];
     await image.decode();
     return {src:new URL(image.src).pathname,width:image.naturalWidth};
    });
    if(['3','5','9','15','17','29','31','39','47'].includes(position))assert.ok(art.width>=1000,name);
    paintings.add(art.src);
   }
   assert.equal(paintings.size,cities.length);
  }
  console.log('OK',width,height);
 }catch(e){console.error(width,height,await page.locator('#dialog').innerText().catch(()=>''));throw e}
 finally{await page.close()}
}
try{
 for(const [w,h] of [[390,844],[1440,900],[320,480],[568,320]])await check(w,h);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
