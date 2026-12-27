// Run against a local copy of the development or Pages build.
import assert from 'node:assert/strict';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
const engine=process.argv[3]||'chromium';
const browser=await ({chromium,webkit}[engine]).launch();
const sizes=[[320,568],[360,720],[390,844],[568,320],[844,390],[960,540],[600,550],[740,600],[900,640],[980,720],[1024,768],[1366,768]];
try{
 const page=await browser.newPage({locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
 page.setDefaultTimeout(12000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}));
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.locator('button[data-action=new]').first().click();
 const actions=page.locator('.opening-scene footer button');
 await actions.last().waitFor();
 const [lesson,candidates]=await actions.allTextContents();
 assert.match(lesson,/Учебный ход\s*4 шага/);
 assert.match(candidates,/Выбрать кандидата/);
 const failures=[];
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  const issues=await actions.evaluateAll(async buttons=>{
   await document.fonts.ready;
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const errors=[];
   for(const btn of buttons){
    const box=btn.getBoundingClientRect();
    const fail=msg=>errors.push(btn.dataset.action+' '+msg);
    if(box.left<0||box.right>innerWidth||box.top<0||box.bottom>innerHeight)fail('outside screen');
    // Measure rendered text separately: the absolutely positioned chevron can overlap it
    // even when the button itself has no horizontal overflow.
    const text=document.createTreeWalker(btn,NodeFilter.SHOW_TEXT);
    const icons=[...btn.querySelectorAll('svg')].flatMap(svg=>[...svg.getClientRects()]);
    while(text.nextNode()){
     const node=text.currentNode;
     if(!node.textContent.trim())continue;
     const range=document.createRange();
     range.selectNodeContents(node);
     const lines=[...range.getClientRects()].filter(r=>r.width>0);
     if(!lines.length)fail('hidden '+node.textContent);
     for(const r of lines){
      if(r.left<box.left||r.right>box.right||r.top<box.top||r.bottom>box.bottom)fail('clipped '+node.textContent);
      if(icons.some(i=>i.left<r.right+2&&i.right>r.left-2&&i.bottom>r.top&&i.top<r.bottom))fail('icon overlaps '+node.textContent);
     }
    }
    for(const r of [box,...icons]){
     if(!btn.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))fail('blocked hit target');
    }
   }
   return errors;
  });
  if(issues.length)failures.push({width,height,issues});
 }
 assert.deepEqual(failures,[]);
 console.log(engine,'Prologue action labels, icons and hit targets passed at',sizes.length,'sizes.');
}finally{await browser.close()}
