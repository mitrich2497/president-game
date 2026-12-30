// Run on the local development server (web/ with its vk.html alias).
// All room traffic is handled in memory.
import assert from 'node:assert/strict';
import {RoomCore} from '../multiplayer-core.mjs';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const source=new URL(process.argv[2]||'http://127.0.0.1:4175/');
assert(source.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(source.hostname));
const browser=await (process.argv[3]==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage({viewport:{width:320,height:480},hasTouch:true,isMobile:true,locale:'ru-RU',serviceWorkers:'block',reducedMotion:'reduce'});
 const failures=[];
 page.on('pageerror',err=>failures.push(err.message));
 page.setDefaultTimeout(15000);
 let time=0,offline=true,joins=0;
 const service=new RoomCore({now:()=>time}),host=service.create('Тест');
 const send=(seat,kind,fields={})=>{
  const revision=service.get(host.code).revision;
  return service.command(host.code,seat.token,{kind,revision,request:'command-'+revision,...fields});
 };
 await page.route('**/*',route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.pathname.endsWith('/network-launch.json'))return route.abort();
  if(!url.pathname.startsWith('/api/'))return url.origin===source.origin?route.continue():route.abort();
  if(offline)return route.abort();
  if(url.pathname==='/api/info')return route.fulfill({json:{hosted:true}});
  const path=url.pathname.split('/'),code=path[3],body=request.postDataJSON();
  const token=request.headers().authorization?.slice(7);
  try{
   if(path[4]==='join')joins++;
   const json=path[4]==='join'?service.join(code,body.name,body.seat):
    path[4]==='command'?service.command(code,token,body):
    service.poll(code,token,Number(url.searchParams.get('after')??-1));
   return route.fulfill({json});
  }catch(error){if(!error.status)throw error;return route.fulfill({status:error.status,json:{error:error.message}});}
 });
 await page.addInitScript(()=>{
  Object.defineProperty(document,'fullscreenEnabled',{value:false});
  localStorage.setItem('president.world.seen.v1','yes');
  localStorage.setItem('president.motion.v1','reduced');
  localStorage.setItem('president.sound.v1','off');
 });
 const first=s=>page.locator(s+':visible').first();
 const key=async s=>{const el=first(s);await el.waitFor();await el.focus();await page.keyboard.press('Enter');};
 const action=name=>'[data-action="'+name+'"]';
 const tap=name=>first(action(name)).tap();
 const online=()=>page.evaluate(()=>dispatchEvent(new Event('online')));
 const disconnect=async()=>{offline=true;await page.evaluate(()=>dispatchEvent(new Event('offline')));};
 const activate=async s=>{
  await key(s);
  await first(s+'[aria-pressed=true]').waitFor();
  assert.ok(await first(s).evaluate(el=>el===document.activeElement),s);
 };
 // Reproduce the VK top inset using local styles only. All six seats and the
 // code must be readable in both orientations, with no page or panel scroll.
 const checkLayout=async selector=>{
  await first(selector).waitFor();
  for(const [width,height] of [[320,480],[480,320],[320,480]]){
   await page.setViewportSize({width,height});
   const issues=await first(selector).evaluate(async root=>{
    await document.fonts.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const clipped=[];
    for(const node of root.querySelectorAll('.print .name,.ready-count,.salon-gold,.salon-code b')){
     const owner=node.closest('.inner,.conditions,.salon-sheet');
     const box=node.getBoundingClientRect(),limits=owner.getBoundingClientRect();
     if(box.bottom>Math.min(limits.bottom,innerHeight)+1||box.right>limits.right+1||
       node.scrollWidth>node.clientWidth+3)clipped.push(node.className);
     if(node.matches('.salon-code b')&&box.right>root.querySelector('[data-action=roomCode]').getBoundingClientRect().left)clipped.push('roomCode');
    }
    if(root.scrollHeight>root.clientHeight+1)clipped.push('scroll');
    return clipped;
   });
   assert.deepEqual(issues,[],selector+' at '+width+'×'+height);
  }
 };
 await page.goto(source.href,{waitUntil:'domcontentloaded'});
 await key(action('new'));
 await key(action('setupRoster'));
 await activate(action('playerCount')+'[data-count="6"]');
 assert.equal(await page.locator('.entries [data-bot="true"][aria-pressed=true]').count(),5);
 await activate(action('seatRole')+'[data-seat="1"][data-bot="false"]');
 assert.match(await first('.setup-roster-dialog footer').textContent(),/Передавайте устройство/);
 await activate(action('playerCount')+'[data-count="3"]');
 await activate(action('playerCount')+'[data-count="6"]');
 assert.equal(await page.locator('.entries [data-bot="true"][aria-pressed=true]').count(),4);
 assert.equal(await page.locator('.entries [data-seat="1"][data-bot="false"][aria-pressed=true]').count(),1);
 await page.keyboard.press('Escape');
 await first(action('setupRoster')+':focus').waitFor();
 // A prior room can be retained by code without being the automatic shortcut.
 await page.evaluate(({code,token})=>{
  localStorage.setItem('president.room.v1.'+code,JSON.stringify({code,token}));
 },{code:host.code,token:host.token});
 await page.goto(new URL('?multiplayer=1',source).href,{waitUntil:'domcontentloaded'});
 const error=first('#room-error:not(:empty)');
 await error.waitFor();
 assert.doesNotMatch(await error.textContent(),/Восстанавливаем|автоматически/);
 offline=false;
 await first('#room-code').fill(host.code==='ZZZZZZ'?'ZZZZZ2':'ZZZZZZ');
 await tap('roomJoin');
 await first('#room-code[aria-invalid=true]').waitFor();
 assert.match(await error.textContent(),/срок/);
 offline=true;
 await first('#room-code').fill(host.code);
 await tap('roomJoin');
 await first('.room-recovery').waitFor();
 assert.equal(await first('.net-ticket b').textContent(),host.code);
 assert.equal(await first(action('roomCreate')).count(),0);
 offline=false;await online();
 await first('.grand-lobby[data-count="1"]').waitFor();
 assert.equal(joins,1,'A known code restores a seat without another join');
 await tap('roomReady');
 await first('.room-wait').waitFor();
 const guests=[service.join(host.code,'Дмитрий')];await online();
 await first('.ready-count.changed').waitFor();
 await disconnect();
 await first('.status.unknown').waitFor();
 assert.equal(await first(action('roomStart')).count(),0);
 // Going back while disconnected keeps the seat. It must not issue a leave.
 await tap('roomBack');
 assert.match(await first(action('multiplayer')).textContent(),/Вернуться в комнату/);
 offline=false;await tap('multiplayer');
 await first('.ready-count.changed').waitFor();
 for(let i=2;i<6;i++)guests.push(service.join(host.code,'Участник '+(i+1)));
 for(const seat of guests)send(seat,'ready',{ready:true});
 await online();
 await first('.grand-lobby[data-count="6"]').waitFor();
 assert.match(await first('#inviteBtn').innerText(),/Ссылка/);
 await tap('roomReady');
 await first(action('roomStart')).waitFor();
 await page.evaluate(()=>document.body.classList.add('vk-launch'));
 await checkLayout('.grand-lobby');
 await tap('roomStart');
 await tap('roomInfo');
 await checkLayout('.salon-network');
 assert.equal(await page.locator('.salon-person').count(),6);
 await disconnect();
 await first('.salon-person .unknown').waitFor();
 assert.equal(await page.locator('.salon-person .online').count(),0);
 time+=13000;offline=false;await online();
 await first('.salon-person .online').waitFor();
 assert.equal(await page.locator('.salon-person .offline').count(),5);
 await tap('roomHelp');
 assert.match(await first('.salon-help').textContent(),/том же профиле и браузере/);
 await page.reload({waitUntil:'domcontentloaded'});
 await tap('roomInfo');
 assert.equal(await first('.salon-code b').textContent(),host.code);
 assert.equal(await first('.salon-person.active strong').textContent(),'Ваш ход');
 assert.equal(joins,1);
 // A guest in the same browser has no access to the regular profile's seat.
 // The guest hint must point to the original tab rather than a new invitation.
 await page.goto(new URL('vk.html?room='+host.code,source).href,{waitUntil:'domcontentloaded'});
 await first('.net-guest').waitFor();
 await tap('roomJoin');
 await error.waitFor();
 assert.match(await error.textContent(),/вкладке/);
 assert.doesNotMatch(await error.textContent(),/по ссылке/);
 assert.equal(service.get(host.code).members.length,6);
 assert.deepEqual(failures,[]);
 console.log('Seat settings, code recovery, presence, full lobby and reload passed.');
}finally{await browser.close()}
