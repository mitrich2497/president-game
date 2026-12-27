export const VK_APP_ID='54891960';
export const VK_ENTRY_PATH='/vk.html';
export const VK_LAUNCH_LINK='https://vk.ru/app'+VK_APP_ID;
export const VK_FRAME_POLICY="frame-ancestors 'self' https://vk.ru https://*.vk.ru https://vk.com https://*.vk.com";

const roomCode=value=>typeof value==='string'&&/^[A-Z2-9]{6}$/i.test(value)?value.toUpperCase():'';
const roomFragment=code=>code?'/room/'+code:'';
function codeFromFragment(fragment){
 if(typeof fragment!=='string')return '';
 let value;
 try{value=decodeURIComponent(fragment).replace(/^#/,'');}catch{return '';}
 const route=/^\/?room\/([A-Z2-9]{6})\/?(?:\?.*)?$/i.exec(value);
 if(route)return roomCode(route[1]);
 // Older invitations used a room parameter instead of a route.
 const params=new URLSearchParams(value.replace(/^\/\?/,'?'));
 const rooms=params.getAll('room');
 return rooms.length===1?roomCode(rooms[0]):'';
}

function launchPaths({basePath='/'}={}){
 const path='/'+basePath.replace(/^\/+|\/+$/g,'');
 const directory=path==='/'?path:path+'/';
 return {directory,entry:directory+'vk.html'};
}

export function isVkLaunch(url,options){
 const id=url.searchParams.get('vk_app_id');
 const {directory,entry}=launchPaths(options);
 return url.pathname===entry?(id===null||id===VK_APP_ID):url.pathname===directory&&id===VK_APP_ID;
}
export function isLocalTest(url){
 return ['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.searchParams.get('test')==='1';
}
export function readRoomInvitation(url,options){
 const queryCode=roomCode(url.searchParams.get('room')?.trim());
 return isVkLaunch(url,options)?codeFromFragment(url.hash)||queryCode:queryCode;
}
// Only extract the public code. Never navigate to an address from the clipboard.
export function pastedRoomCode(text){
 const raw=text.trim();
 const plain=roomCode(raw.replace(/[\s-]/g,''));
 if(plain)return plain;
 try{
  const url=new URL(raw);
  if(!['https:','http:'].includes(url.protocol))return '';
  return codeFromFragment(url.hash)||roomCode(url.searchParams.get('room'));
 }catch{return '';}
}
export function updateRoomAddress(url,code,options){
 const target=new URL(url),valid=roomCode(code);
 if(valid)target.searchParams.set('room',valid);else target.searchParams.delete('room');
 target.searchParams.delete('multiplayer');
 if(isVkLaunch(target,options))target.hash=roomFragment(valid);
 return target;
}
export function vkRoomInvite(code){
 const valid=roomCode(code);
 return valid?VK_LAUNCH_LINK+'#'+roomFragment(valid):null;
}

async function loadVkBridge(){
 // The pinned official SDK is served by the game host.
 if(!window.vkBridge)await import('./vendor/vk-bridge-3.0.2.min.js');
 return window.vkBridge;
}
async function sendWithTimeout(bridge,method,params){
 let timeout;
 try{
  return await Promise.race([
   bridge.send(method,params),
   new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),1800);})
  ]);
 }finally{clearTimeout(timeout);}
}

// The SDK remembers webFrameId when it receives VKWebAppSettings. On a
// cold start this can arrive after the first Init. Preserve early invitations
// and allow one retry, without loading a second SDK or replaying an accepted Init.
export function startVkBridge(sdk,host){
 if(!sdk?.isEmbedded())return null;
 if(host?.presidentVkSession?.sdk===sdk)return host.presidentVkSession;
 let resolve,settled=false,attempts=0,timer;
 const session={sdk,ready:new Promise(done=>{resolve=done;}),pendingLocation:null,onEvent:null};
 if(host)host.presidentVkSession=session;
 sdk.subscribe(({detail})=>{
  if(!detail)return;
  if(detail.type==='VKWebAppViewHide'||detail.type==='VKWebAppViewRestore')session.hidden=detail.type==='VKWebAppViewHide';
  if(session.onEvent)session.onEvent(detail);
  else if(detail.type==='VKWebAppChangeFragment'||detail.type==='VKWebAppLocationChanged'){
   session.pendingLocation=detail;
  }
 });
 function stop(){
  if(settled)return;
  settled=true;
  clearTimeout(timer);
  host?.removeEventListener('message',onSettings);
  resolve();
 }
 function onSettings(event){
  if(event.source!==host.parent||event.data?.type!=='VKWebAppSettings'||
     !/^https:\/\/(?:[a-z0-9-]+\.)*vk\.(?:ru|com)$/i.test(event.origin))return;
  if(attempts===1)attempt();
 }
 function attempt(){
  if(settled)return;
  clearTimeout(timer);
  attempts++;
  timer=setTimeout(attempts<2?attempt:stop,1800);
  try{
   Promise.resolve(sdk.send('VKWebAppInit')).then(response=>{
    if(response?.result!==false)stop();
   },()=>{ /* A transient bridge failure gets the same bounded retry. */ });
  }catch{ /* The browser may still be attaching the native bridge. */ }
 }
 if(host&&host.parent!==host)host.addEventListener('message',onSettings);
 attempt();
 return session;
}

export function createVkPlatform({url,basePath='/',loadBridge=loadVkBridge,onRoomInvitation,onRestore,onHide}){
 const options={basePath},enabled=isVkLaunch(url,options);
 let bridge=null,latestRoom=readRoomInvitation(url,options);
 const ready=enabled?loadBridge().then(async sdk=>{
  const session=startVkBridge(sdk,typeof window==='undefined'?null:window);
  if(!session)return;
  session.onEvent=detail=>{
   if(detail?.type==='VKWebAppViewHide')onHide?.();
   if(detail?.type==='VKWebAppViewRestore')onRestore?.();
   if(detail?.type==='VKWebAppChangeFragment'||detail?.type==='VKWebAppLocationChanged'){
    const code=codeFromFragment(detail.data?.location);
    if(code&&code!==latestRoom)onRoomInvitation?.(code);
   }
  };
  if(session.hidden)onHide?.();
  if(session.pendingLocation){
   session.onEvent(session.pendingLocation);
   session.pendingLocation=null;
  }
  await session.ready;
  bridge=sdk;
  if(latestRoom!==readRoomInvitation(url,options))updateLocation();
 }).catch(()=>{}):Promise.resolve();

 function updateLocation(){
  if(bridge)bridge.send('VKWebAppSetLocation',{location:roomFragment(latestRoom),replace_state:true}).catch(()=>{});
 }
 return {
  enabled,ready,
  setRoom(code){latestRoom=roomCode(code);updateLocation();},
  async copyInvite(link){
   if(!bridge)return false;
   try{return (await sendWithTimeout(bridge,'VKWebAppCopyText',{text:link}))?.result===true;}
   catch{return false;}
  }
 };
}
