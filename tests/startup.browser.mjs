// Serve dist/pages (or dist/client) locally. Pass its entry URL and engine:
// node tests/startup.browser.mjs http://127.0.0.1:4175/vk.html [chromium|webkit]
import assert from 'node:assert/strict';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/vk.html');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();

async function visit(ts,fail=''){
 // Isolated contexts let both engines exercise real failures, even with a warm memory cache.
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 page.setDefaultTimeout(12000);
 const calls=new Set();
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin!==url.origin)return route.abort();
  if(/\/campaign\.(js|css)$/.test(u.pathname)){
   u.searchParams.delete('retry');
   calls.add(u.href);
   if(fail&&u.pathname.endsWith(fail))return route.abort();
   if(u.pathname.endsWith('.css'))await new Promise(resolve=>setTimeout(resolve,450));
  }
  return route.continue();
 });
 const menu=page.locator('body[data-screen=menu] button[data-action=new]');
 const retry=page.locator('#launch-retry');
 url.searchParams.set('vk_ts',ts);
 await page.goto(url.href,{waitUntil:'commit'});
 if(fail){
  await retry.waitFor();
  assert.equal(await menu.count(),0);
  fail='';
  await retry.click();
 }
 await menu.waitFor();
 assert.equal(await retry.count(),0);
 const keys=[...calls].sort();
 assert.equal(keys.length,2);
 for(const key of keys)assert.match(key,/\/campaign\.(css|js)\?v=[a-f0-9]+$/);
 const result=await page.evaluate(async()=>{
  await document.fonts.ready;
  const painting=document.querySelector('.reference-menu-panorama');
  await painting.decode();
  return {
   documentSize:performance.getEntriesByType('navigation')[0].decodedBodySize,
   source:painting.currentSrc,style:getComputedStyle(document.querySelector('.palace-menu')).height,
   viewport:innerHeight
  };
 });
 assert(result.documentSize>0&&result.documentSize<16384);
 assert.match(result.source,/\/compact\/reference-v30\/menu-panorama\.(webp|avif)$/);
 assert(Math.abs(parseFloat(result.style)-result.viewport)<2);
 await menu.tap();
 await page.locator('button[data-action=worldBegin]:visible').first().waitFor();
 await page.close();
 return keys;
}
try{
 const first=await visit('1');
 assert.deepEqual(await visit('2','.css'),first);
 assert.deepEqual(await visit('3','.js'),first);
 console.log('PASS stable launch keys, delayed CSS, mobile artwork, recovery and first action');
}finally{await browser.close()}
