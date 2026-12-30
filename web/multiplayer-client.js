// Only the seat credential and an unacknowledged command are stored locally.
// The server remains authoritative for progress, dice and private cards.
const SESSION_KEY='president.room.v1';
const validCode=code=>/^[A-Z2-9]{6}$/.test(code);
const entryKey=code=>SESSION_KEY+'.entry'+(code?'.'+code:'');
export function validVkUserId(value){
 return typeof value==='string'&&/^[1-9][0-9]{0,19}$/.test(value);
}
export function createRoomStorage(getStorage,vkUserId,{inVk=vkUserId!=null}={}){
 // Unscoped credentials belong to the standalone game. There is no proof
 // that an incoming VK account owns any of those seats or pending actions.
 const account=validVkUserId(vkUserId)?vkUserId:'';
 const temporary=inVk&&!account;
 const prefix=account?'president.vk.'+account+'.':temporary?'president.vk.guest.':'';
 return {
  temporary,
  getItem:key=>getStorage().getItem(prefix+key),
  setItem:(key,value)=>getStorage().setItem(prefix+key,value),
  removeItem:key=>getStorage().removeItem(prefix+key)
 };
}
function readEntry(storage,code){
 try{
  const entry=JSON.parse(storage?.getItem(entryKey(code))||'null');
  if(entry&&/^[a-f0-9]{48}$/.test(entry.seat)&&(entry.code===null||validCode(entry.code))&&(!code||entry.code===code))return entry;
 }catch{}
 return null;
}
function readSeat(storage,code){
 // A damaged shortcut must not mask a valid copy for the requested room.
 for(const key of code?[SESSION_KEY+'.'+code,SESSION_KEY]:[SESSION_KEY])try{
  const value=JSON.parse(storage?.getItem(key)||'null');
  if(value&&validCode(value.code)&&/^[a-f0-9]{48}$/.test(value.token)&&(!code||value.code===code))return value;
 }catch{}
 return null;
}
// A later server revision supersedes a lost acknowledgement. With equal
// revisions, keep the first request ID so a retry cannot mean a new move.
const newerCommand=(next,prior)=>next&&(!prior||next.revision>prior.revision);
export function createRoomClient({storage,legacyStorage,onUpdate,onConnection,onError,onStorageWarning=onError,onExpired,onEntryChange,onLeft,fetcher=fetch,roomCode=null,apiOrigin}={}){
 const invited=validCode(String(roomCode||'').toUpperCase())?String(roomCode).toUpperCase():null;
 function restoreSeat(code){
  let seat=readSeat(storage,code)||readSeat(legacyStorage,code);
  if(!seat)return null;
  // The pending request can fit in just the per-room record or session
  // storage. Never borrow a command from a different seat or account.
  for(const target of [storage,legacyStorage]){
   const copy=readSeat(target,seat.code);
   if(copy?.token===seat.token&&newerCommand(copy.command,seat.command))seat=copy;
  }
  return seat;
 }
 let credential=restoreSeat(invited);
 let entry=readEntry(storage,invited)||readEntry(legacyStorage,invited);
 if(!entry&&invited&&!credential){
  const latest=readEntry(storage)||readEntry(legacyStorage);
  if(latest?.invitation===invited)entry=latest;
 }
 if(entry?.seat===credential?.token||(invited&&credential))entry=null;
 if(entry)credential=null;
 let snapshot=null,connected=false,pending=false,stopped=true,timer=null,queue=Promise.resolve(),generation=0,polling=null,commandSerial=0;
 let seatStorage=storage?.temporary?'tab':'browser',lastWarning='';
 const controllers=new Set();
 const status=value=>{if(connected!==value){connected=value;onConnection?.(value);}};
 const requestId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 // Persist the initial request as well as the confirmed seat. If the response
 // is lost during reload, resubmitting the same seat cannot add a second player.
 function remember(write){
  let saved='memory';
  for(const target of [storage,legacyStorage]){
   try{
    if(!target)continue;
    write(target);
    if(target===storage&&!target.temporary)saved='browser';
    else if(saved==='memory')saved='tab';
   }catch{}
  }
  seatStorage=saved;
  // Don't announce a seat before the server has accepted the request.
  let warning='';
  if(saved==='memory')warning='Браузер не сохранил место. Не закрывайте вкладку и не обновляйте страницу.';
  else if(saved==='tab'&&credential)warning=storage?.temporary
   ?'Гостевое место сохранится до закрытия этой вкладки.'
   :'Не закрывайте вкладку. Место сохранено только в ней.';
  if(warning&&warning!==lastWarning)onStorageWarning?.(warning);
  lastWarning=warning;
 }
 function saveSeat(makeLatest=false,completedRequest){
  if(!credential)return;
  const value=JSON.stringify(credential);
  remember(target=>{
   // A restored tab can predate a rejoin or an unacknowledged move in
   // another tab. Only the matching entry or command can replace its record.
   const saved=readSeat(target,credential.code);
   if(saved&&saved.token!==credential.token){
    if(!entry||readEntry(target,entry.code)?.seat!==entry.seat)return;
   }else if(saved?.command&&saved.command.request!==(completedRequest??credential.command?.request)
    &&!newerCommand(credential.command,saved.command))return;
   target.setItem(SESSION_KEY+'.'+credential.code,value);
   if(makeLatest||readSeat(target)?.code===credential.code)target.setItem(SESSION_KEY,value);
  });
 }
 function clearCommand(){
  const completed=credential.command?.request;
  delete credential.command;
  saveSeat(false,completed);
 }
 async function request(url,body,token=credential?.token){
  const controller=new AbortController(),deadline=setTimeout(()=>controller.abort(),8000);controllers.add(controller);
  try{
   const endpoint=apiOrigin?new URL(url,apiOrigin).href:url;
   const response=await fetcher(endpoint,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'omit',signal:controller.signal});
   let data;try{data=await response.json();}catch{throw new Error('Сервер игры временно недоступен. Подключение восстановится автоматически.');}
   if(!response.ok)throw Object.assign(new Error(data.error||'Сервер не ответил.'),{status:response.status});return data;
  }catch(error){if(error.name==='AbortError'||error instanceof TypeError)throw new Error('Нет связи с сервером. Восстанавливаем подключение…');throw error;}
  finally{clearTimeout(deadline);controllers.delete(controller);}
 }
 function hiddenBatch(previous,next){
  // Several private offers can arrive between polls. The last event alone
  // cannot tell us whether this viewer also sold a city or received a reply.
  if(next.event!==null||!previous.game||!next.game||next.revision<=previous.revision+1||next.game.serial!==previous.game.serial)return false;
  const visible=game=>JSON.stringify({...game,network:undefined});
  return visible(previous.game)===visible(next.game);
 }
 function deliver(data,epoch=generation){
  queue=queue.catch(()=>{}).then(async()=>{
   if(epoch!==generation||stopped||!credential||data.code!==credential.code)return;
   if(snapshot&&data.revision<snapshot.revision)return;
   const changed=!snapshot||data.revision!==snapshot.revision&&!hiddenBatch(snapshot,data),previous=snapshot;
   snapshot={...snapshot,...data};if(!data.game&&previous?.game)snapshot.game=previous.game;
   // Only the seat that lost its ready flag needs to confirm again. Presence
   // updates and a deliberate change of candidate must not trigger the hint.
   if(previous&&!snapshot.started){
    const mine=room=>room.members?.find(m=>m.id===room.you);
    const before=mine(previous),after=mine(snapshot);
    const reset=before?.ready&&before.persona===after?.persona&&previous.rosterRevision!==snapshot.rosterRevision;
    snapshot.confirmRoster=!after?.ready&&(reset||!!previous.confirmRoster);
   }
   if(snapshot.game)snapshot.game.network={...snapshot.game.network,members:data.members,connected:true};
   status(true);await onUpdate?.(snapshot,{changed,initial:!previous});
  });return queue;
 }
 function schedule(){clearTimeout(timer);if((credential||entry)&&!stopped)timer=setTimeout(poll,1000);}
 function terminal(error){
  if(error.status!==401&&error.status!==404)return false;
  const code=credential?.code;reset();onExpired?.({code,message:error.message});onError?.(error.message);return true;
 }
 // Keep the original request ID until the server acknowledges it. Reopening
 // after a lost response can never charge twice or produce a second dice roll.
 async function flush(epoch){
  const body=credential?.command;if(!body)return true;
  let data;
  try{data=await request('/api/rooms/'+credential.code+'/command',body);}
  catch(error){
   if(body.kind!=='leave'||![401,404].includes(error.status))throw error;
   data={left:true}; // The seat is already gone, even if the departure response was lost.
  }
  if(epoch!==generation||stopped)return false;
  if(data.left){reset();onLeft?.();return true;}
  clearCommand();await deliver(data,epoch);return true;
 }
 async function poll(){
  if(stopped)return;
  if(polling)return polling;
  if(pending){schedule();return;}
  if(entry)return submitEntry();
  if(!credential)return;
  const epoch=generation,serial=commandSerial;
  const run=(async()=>{
   try{
    if(credential.command){
     try{await flush(epoch);}catch(error){
      if(epoch!==generation)return;
      if(!error.status||error.status>=500||error.status===429)throw error;
      if(terminal(error))return;
      clearCommand();onError?.(error.message);
     }
    }
    if(epoch===generation&&credential&&!stopped&&serial===commandSerial){
     const data=await request('/api/rooms/'+credential.code+'?after='+(snapshot?.revision??-1));
     if(serial===commandSerial)await deliver(data,epoch);
    }
   }catch(error){
    // A poll sent before a command cannot decide that command's connection
    // status. During leave it can even see the removed seat before the POST.
    if(epoch!==generation||serial!==commandSerial)return;
    status(false);terminal(error);
   }
  })();
  polling=run;
  try{await run;}finally{if(polling===run)polling=null;if(epoch===generation)schedule();}
 }
 async function connect(code,name){
  if(pending)return;
  // Entering a known room's code also restores its existing seat.
  const existing=code&&restoreSeat(code);
  if(existing){stop();credential=existing;snapshot=null;return resume();}
  const saved=readEntry(storage,code)||readEntry(legacyStorage,code);
  if(entry?.code!==code){
   try{
    entry=saved?.code===code?saved:{
     code,name,invitation:invited,seat:Array.from(crypto.getRandomValues(new Uint8Array(24)),byte=>byte.toString(16).padStart(2,'0')).join('')
    };
   }catch{onError?.('Не удалось подготовить безопасный ключ комнаты. Попробуйте открыть игру в другом браузере.');return;}
  }
  stop();credential=null;snapshot=null;
  const data=JSON.stringify(entry);
  remember(target=>{
   target.setItem(entryKey(null),data);
   if(code)target.setItem(entryKey(code),data);
  });
  stopped=false;onEntryChange?.();
  return submitEntry();
 }
 function clearEntry(){
  if(!entry)return;
  for(const target of [storage,legacyStorage])for(const key of new Set([entry.code,null]))try{
   if(readEntry(target,key)?.seat===entry.seat)target?.removeItem(entryKey(key));
  }catch{}
  entry=null;
 }
 async function submitEntry(){
  if(pending||!entry||stopped)return;
  pending=true;
  const epoch=generation,{code,name,seat}=entry;
  try{
   const data=await request(code?'/api/rooms/'+code+'/join':'/api/rooms',{name,seat},null);
   if(epoch!==generation)return;
   credential={code:data.code,token:data.token};delete data.token;snapshot=null;saveSeat(true);
   clearEntry();await deliver(data,epoch);
  }catch(error){
   if(epoch!==generation)return;
   if(error.status&&error.status<500&&error.status!==429){clearEntry();onEntryChange?.();onError?.(error.message);}
   else if(connected)status(false);
  }finally{if(epoch===generation){pending=false;schedule();}}
 }
 async function command(kind,details={}){
  if(pending||!credential||!snapshot||stopped||credential.command)return false;
  pending=true;commandSerial++;const epoch=generation;
  credential.command={kind,...details,revision:snapshot.revision,request:requestId()};
  if(kind==='ready')credential.command.rosterRevision=snapshot.rosterRevision;
  saveSeat();
  try{
   try{return await flush(epoch);}catch(error){
    if(error.status||epoch!==generation)throw error;
    return await flush(epoch);
   }
  }catch(error){
   if(epoch===generation){
    if(terminal(error))return false;
    if(error.status&&error.status<500&&error.status!==429)clearCommand();
    else status(false);
    onError?.(error.message);
   }return false;
  }finally{if(epoch===generation){pending=false;schedule();}}
 }
 function stop(){
  stopped=true;generation++;clearTimeout(timer);polling=null;pending=false;
  for(const controller of controllers)controller.abort();
 }
 // Leave the finished campaign out of automatic restoration. Its invitation
 // still opens the results with this seat, even after starting a new room.
 function exitFinished(){
  if(!credential||snapshot?.game?.phase!=='finished')return false;
  const code=credential.code;
  stop();
  for(const target of [storage,legacyStorage])try{
   const latest=readSeat(target);
   if(latest?.code===code&&latest.token===credential.token)target.removeItem(SESSION_KEY);
  }catch{}
  credential=null;snapshot=null;status(false);return true;
 }
 function reset(){
  const old=credential;stop();clearEntry();credential=null;snapshot=null;status(false);
  for(const target of [storage,legacyStorage])try{
   if(!old)continue;
   if(readSeat(target,old.code)?.token===old.token)target.removeItem(SESSION_KEY+'.'+old.code);
   const latest=readSeat(target);
   if(latest?.code===old.code&&latest.token===old.token)target.removeItem(SESSION_KEY);
  }catch{}
 }
 function resume(){
  if(stopped&&credential&&snapshot){
   const saved=restoreSeat(credential.code);
   if(saved?.token===credential.token&&newerCommand(saved.command,credential.command))credential.command=saved.command;
  }
  stopped=false;saveSeat(true);return poll();
 }
 return {
  get seatStorage(){return seatStorage;},
  get active(){return !!(credential||entry);},get entering(){return !!entry;},get code(){return credential?.code||entry?.code||null;},get snapshot(){return snapshot;},get connected(){return connected;},get pending(){return pending||!!credential?.command;},
  info:()=>request('/api/info',null,null),create:name=>connect(null,name),join:(code,name)=>connect(code.trim().toUpperCase(),name),command,play:action=>command('action',{action}),resume,reset,stop,
  exitFinished,reconnect:()=>{if(!stopped)return poll();},disconnect:()=>status(false),
  async leave(){if(!connected)return false;return command('leave');}
 };
}
