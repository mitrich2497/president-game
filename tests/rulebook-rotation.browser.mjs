// A keyboard resize must not reset a search. Closing it must reapply the page layout.
import assert from 'node:assert/strict';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const portrait={width:390,height:844},landscape={width:568,height:320};
 const page=await browser.newPage({viewport:portrait,hasTouch:true,isMobile:true,locale:'ru-RU',reducedMotion:'reduce'});
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 await page.addInitScript(()=>{localStorage.setItem('president.sound.v1','off')});
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 const tap=selector=>page.locator(selector+':visible').first().tap();
 await tap('[data-action="helpDesk"]');
 await tap('[data-action="rules"]');
 const search=page.locator('[data-rule-search]');
 async function rotateWithSearch(size,escape=false){
  await tap('.rb-search-trigger');
  await search.fill('штаб');
  await page.setViewportSize(size);
  await page.waitForTimeout(180); // Allow the debounced rulebook resize to run.
  assert.equal(await search.inputValue(),'штаб');
  if(escape)await page.keyboard.press('Escape');
  else await tap('.rb-search-close');
  await search.waitFor({state:'hidden'});
  const compact=size===landscape;
  assert.equal(await page.locator('.rb-compact-reading').count(),Number(compact));
  assert.equal(await page.locator('.rb-search-trigger').getAttribute('aria-expanded'),'false');
  assert.equal(await page.locator('.rb-search-trigger:focus,[data-rule-select]:focus').count(),1);
 }
 async function checkPanel(title){
  await page.locator('.rb-sliced>.rb-panel h4').filter({hasText:title}).waitFor();
  const errors=await page.evaluate(async()=>{
   await document.fonts.ready;
   const misses=[];
   const panel=document.querySelector('.rb-sliced>.rb-panel'),bounds=panel.getBoundingClientRect();
   for(const node of panel.querySelectorAll(':scope>h4,:scope>strong,:scope>p,:scope>.rb-face-row,:scope>.rb-infra-row,.rb-flag')){
    const r=node.getBoundingClientRect();
    if(r.top<bounds.top-1||r.bottom>bounds.bottom+1||r.left<bounds.left-1||r.right>bounds.right+1)misses.push(node.textContent);
   }
   for(const button of document.querySelectorAll('.rb-tabs button,.rb-footer button:not(:disabled)')){
    const r=button.getBoundingClientRect();
    if(!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height*.8)))misses.push(button.textContent);
   }
   return misses;
  });
  assert.deepEqual(errors,[],title);
 }
 await rotateWithSearch(landscape);
 await tap('.rb-tabs [data-rule-page="1"]');
 await checkPanel('Ваша личность');
 await tap('.rb-sidebar [data-chapter="infrastructure"]');
 await tap('.rb-footer [data-direction="1"]');
 await tap('.rb-footer [data-direction="1"]');
 await checkPanel('Построить штаб');
 await rotateWithSearch(portrait,true);
 await page.setViewportSize(landscape);
 await checkPanel('Построить штаб');
 await tap('.rb-tabs [data-rule-page="2"]');
 await checkPanel('Счётчик каждого застройщика');
 await tap('.rb-sidebar [data-chapter="cards"]');
 await tap('.rb-tabs [data-rule-page="1"]');
 const narrow={width:320,height:480};
 for(const size of [landscape,narrow,portrait]){
  await page.setViewportSize(size);
  await page.waitForTimeout(180);
  const tabs=page.locator('.rb-tabs>button[data-chapter="cards"]');
  assert.equal(await tabs.count(),3);
  assert.equal(await tabs.nth(1).getAttribute('aria-pressed'),'true');
  const clipped=await tabs.evaluateAll(async buttons=>{
   await document.fonts.ready;
   return buttons.filter(button=>{
    const text=document.createRange(),box=button.getBoundingClientRect();
    text.selectNodeContents(button);
    // The active line is drawn two pixels inside the button, even when it doesn't overflow.
    const r=text.getBoundingClientRect();
    return r.left<box.left||r.right>box.right||r.top<box.top||r.bottom>box.bottom-2;
   }).map(button=>button.textContent);
  });
  assert.deepEqual(clipped,[],size.width+'×'+size.height+' card labels hit a divider');
 }
 await page.locator('[data-rule-select]').selectOption('abilities');
 const names=page.locator('.rb-hero-picker button>span:not(.portrait)');
 assert.deepEqual(await names.allTextContents(),['Екатерина II','Елизавета','Екатерина I','Анна']);
 for(const size of [narrow,{width:480,height:320}]){
  await page.setViewportSize(size);
  await page.waitForTimeout(180);
  const outside=await names.evaluateAll(async labels=>{
   await document.fonts.ready;
   return labels.filter(el=>{
    const b=el.closest('button').getBoundingClientRect(),r=el.getBoundingClientRect();
    return r.top<b.top||r.bottom>b.bottom||r.left<b.left||r.right>b.right;
   }).map(el=>el.textContent);
  });
  assert.deepEqual(outside,[],size.width+'×'+size.height+' candidate labels leave their buttons');
 }
 console.log('Rulebook rotation, search, short-screen diagrams, card and candidate labels passed');
}finally{await browser.close()}
