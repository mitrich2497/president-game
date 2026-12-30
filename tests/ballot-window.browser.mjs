// Local VK entry, with a desktop pointer and an ordinary window / fullscreen round trip.
import assert from 'node:assert/strict';
import {CANDIDATE_ORDER} from '../web/nomination-copy.js';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL('vk.html?vk_platform=desktop_web',process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage({locale:'ru-RU',viewport:{width:1470,height:700},deviceScaleFactor:2,reducedMotion:'reduce'});
 page.setDefaultTimeout(15000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('[data-action=new]').click();
 await page.locator('[data-action=worldBegin]').click();
 await page.locator('.vk-launch .nom-final').waitFor();
 const failures=[];
 for(const [width,height] of [[1470,700],[1470,923],[1470,681],[1280,600],[1366,640],[1024,550],
    [900,540],[1090,732],[1091,733],[1280,768],[1440,900],[1470,700]]){
  await page.setViewportSize({width,height});
  await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height]);
  const issues=await page.evaluate(async order=>{
   await document.fonts.ready;
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const errors=[];
   for(const id of order){
    const root=document.querySelector('.nomination');
    const box=sel=>root.querySelector(sel).getBoundingClientRect();
    const check=(ok,name)=>{if(!ok)errors.push(id+' '+name)};
    check(root.dataset.previewPersona===id,'unexpected selection');
    check(box('.nom-tabs').height>=40&&box('.list h2').width>0,'missing desktop ballot');
    check(box('.list').bottom<=box('.select').top+1,'paper overlaps footer');
    check(box('.ability').bottom<=box('.poster').bottom+1,'ability outside print');
    const art=box('.nom-art'),label=box('.nom-art h2');
    check(art.width>=art.height&&art.height>=135,'portrait crop');
    check(label.bottom<=art.bottom&&label.top>=art.top&&label.right<=art.right,'name outside portrait');
    if(innerHeight<=809)check(label.left>=art.left+.42*art.width,'name over face');
    if(innerHeight===700)check(innerHeight-box('.nom-final').bottom>=20,'window clips start');
    for(const node of root.querySelectorAll('.nom-roll button div span,.nom-box,.ability p,.example,.info')){
     check(node.clientWidth>0&&node.scrollWidth<=node.clientWidth+2,'missing or truncated '+(node.className||node.tagName));
    }
    for(const el of document.querySelectorAll('#fullscreen-toggle,.nomination button,.nomination summary')){
     const r=el.getBoundingClientRect();
     if(!r.width)continue;
     const key=el.dataset.action||el.id||el.tagName;
     check(r.left>=0&&r.right<=innerWidth+.5&&r.top>=0&&r.bottom<=innerHeight+.5,key+' outside');
     check(el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),key+' covered');
    }
    root.querySelector('.nom-next').click();
   }
   return errors;
  },CANDIDATE_ORDER);
  if(issues.length)failures.push(width+'×'+height+' '+issues.length+' errors: '+issues.slice(0,5).join(', '));
 }
 assert.deepEqual(failures,[]);
 await page.locator('.nom-tabs [data-faction=empire]').click();
 await page.locator('.nom-roll [data-persona=nicholas]').click();
 await page.locator('.nom-final[data-persona=nicholas]').click();
 await page.locator('.study .board-window').waitFor();
 console.log('Windowed VK ballot, all 16 candidates, fullscreen resize and start passed.');
}finally{await browser.close()}
