import {createCardReview} from './card-review.js';
import {transferContent} from './swan-transfer.js';
import {createOffice} from './office.js';
import {firstTurn,advanceLesson,lessonView,helpDesk} from './first-turn.js';
import {installVkResultsBanner} from './vk-results-banner.js';
import {showHistory} from './history-book.js';
import {fitTablePanel} from './mobile-table.js';
import {emblem} from './emblems.js';
import {showResults,electionResult} from './finale.js';
import {openCampaignHand} from './campaign-hand.js';
import {installFreedom} from './freedom.js';
import {installListSwipes} from './list-swipes.js';
import {createRoomClient,createRoomStorage} from './multiplayer-client.js';
import {verifyVkLaunch} from './vk-launch-validation.js';
import {createVkPlatform,isLocalTest,isVkLaunch,pastedRoomCode,readRoomInvitation,updateRoomAddress,vkRoomInvite} from './vk-platform.js';
import {roomPresence} from './room-grand.js';
import {sheet,journalContent,layoutPages,pageNav,archiveContent} from './salon-pages.js';
import {roomScreen,roomBadge,roomInfoContent,roomMembers,returnHint,ROOM_ACTIONS} from './multiplayer-ui.js';
import {createArrivalDirector} from './arrival-motion.js';
import {worldScreen,worldPrologue,worldChoice,worldStep,worldReadingCount} from './campaign-world.js';
import {arrivalKind} from './arrival-ui.js';
import {prepareBoard,warmArt} from './art-loading.js';
import {installBoardArtRecovery} from './concept-board.js';
import {publicArrivalArt} from './arrival-art.js';
import {newsPreferences,withCampaignNews} from './campaign-news.js';
import {createNewsOverlay,newsStoryCard,newsCard,NEWS_SAMPLE} from './news-ui.js';
import {installNominationInput,showNomination} from './nomination-motion.js';
import {heroChoiceState,heroHistoryDetails,heroMeaningDetails,setupRosterContent} from './character-selection.js';
import {infrastructurePanel} from './infrastructure-ui.js';
import {installFullscreen,addDialogFullscreen} from './fullscreen.js';
import {CAMPAIGN_PLAYLIST} from './ambient-music.js';
import {settingsContent,settingsEffect,effectHint,animateMotionPreview,SETTINGS_TABS} from './settings-edition.js';
import {getChipStyle,setChipStyle} from './table-chips.js';
import {pauseGuide} from './pause-guide.js';
import {presentationPlayerId} from './campaign-ui.js';
import {createCampaignEntrance} from './campaign-entrance.js';
import {courtHelp} from './court-choice.js';
import {DECK_NAMES,deckEventContent,deckCollection,deckVerdictContent,courtResult,courtOfferContent,searchDeckCollection,matchingDeckCards,lawsuitPanel,lawyerSwapContent,receivedLawyerCard,lawyerSwapResultContent} from './deck-ui.js';
import {botTurnAction} from './ability-actions.js';
import {rulesContent,ruleLocation,ruleStep,ruleSearchMarkup} from './rulebook.js';
import {adaptRuleLayout,ruleReadingLayout} from './rulebook-layout.js';
import {bindAirportDrag,airportClickGuard} from './airport-drive.js';
import {airportArrival,airportDirection,routeKey,spinAirportWheel} from './airport-instrument.js';
import {palaceFlourish} from './palace-art.js';
import {launchScreen,prepareFirstBallot,setupScreen,heroesContent,defaultRoster,resizeRoster,chooseHero} from './lobby.js';
import {animateDice,settleDice,skipDice} from './dice-motion.js';
import {createVisualDirector,installVisualInteractions,clearVisualEffects,revealVisualDialog,dismissVisualDialog,showActorChange,showResourceFeedback,emphasizeDevelopment,revealAirportRoute,revealMovementPhase,visualMotionAllowed} from './visual-director.js';
import {createSoundscape} from './sound.js';
import {momentFor,showMoment,clearMoments,floatIncome} from './experience.js';
import {actionSoundCues} from './audio-events.js';
import {animateJourney,celebrateArrival,settleAnimations} from './motion.js';
import {menuContent,newCampaignContent,illustratedCollection} from './interface.js';
import {parseCampaign,campaignForArchive,createCampaignStorage} from './storage.js';
import {presentTurn,turnDice} from './turn-flow.js';
import {CITY_THUMBNAILS} from './design-assets.js';
import {newAtlasView,atlasCities,selectAtlasCity,stepAtlasDistrict,atlasNavigation,atlasCity,atlasContent} from './city-atlas.js';
import {districtGuide} from './district-guide.js';
import {CITIES,TILES} from './data.js';
import {debateScreen} from './debate-ui.js';
import {airportModeContent} from './airport-mode.js';
import {incomingCityOffer,cardChoice,isDieCard,CITY_BY_ID,TILE_BY_ID,AIRPORTS,airportExits,randomAirportAction,canChooseAirportTile,PERSONAS,SWAN,LAWYERS,newGame,reduce,scenario,getVotes,money,canHQ,canOffice,tileName,viewerId,cityVotes,actionPlayerId,canControl,infrastructureTurn,canSettleSwan} from './engine.js';
import {flightPlan,choosingDestination,updateDestinationPreview,renderGameInto,primary,secondary,icon,frame,point,tileRect,GATES,EXIT_GATES,cityDetails,overviewContent,regionPortfolio} from './view.js';
const $=s=>document.querySelector(s),app=$('#app'),dialog=$('#dialog');
const fullscreen=installFullscreen(document,{notify:message=>toast(message)});
installBoardArtRecovery(app);
const visualDirector=createVisualDirector(app);
const arrivalDirector=createArrivalDirector(app);
const campaignEntrance=createCampaignEntrance(app);
installVisualInteractions(app);installVisualInteractions(dialog);
const KEY='president.campaign.v1',BACKUP='president.campaign.backup.v1',PREVIOUS='president.campaign.before-new.v1';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const delay=ms=>new Promise(r=>setTimeout(r,(document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches)?Math.min(ms,30):ms));
const randomDie=()=>1+Math.floor(Math.random()*6);
function rollDice(){
 const qa=new URLSearchParams(location.search);
 if(isolatedTest&&state.phase==='jailed'&&['double','miss','bot-double','bot-miss'].includes(qa.get('jail')))return qa.get('jail').endsWith('double')?[3,3]:[2,5];
 return [randomDie(),randomDie()];
}
let storageAvailable=true;
// A visible QA session never reads or writes browser storage, even on the same origin.
const isolatedTest=isLocalTest(new URL(location.href)),testRecords=new Map();
const testStorage={getItem:key=>testRecords.get(key)??null,setItem:(key,value)=>testRecords.set(key,value),removeItem:key=>testRecords.delete(key)};
const storage=createCampaignStorage(()=>isolatedTest?testStorage:window.localStorage,()=>{storageAvailable=false;queueMicrotask(()=>toast('Сохранение в браузере недоступно. Партия работает до закрытия вкладки.'));});
const stored=storage.read(KEY);let state=parseCampaign(stored);
installFreedom(dialog,()=>state);
installListSwipes(document);
if(!state){
 if(stored){storage.write(KEY+'.damaged',stored);state=parseCampaign(storage.read(KEY+'.previous'));const message=state?'Восстановлена предыдущая сохранённая позиция.':'Сохранение повреждено. Открыта новая кампания; исходная запись сохранена отдельно.';queueMicrotask(()=>toast(message));}
 state??=newGame();
}
let screen='menu',roster=defaultRoster(),activeSeat=0,selectedFaction=null,previewPersona=null,hasSaved=!!parseCampaign(stored)||!!(stored&&parseCampaign(storage.read(KEY+'.previous'))),campaignEpoch=0;
const WORLD_SEEN='president.world.seen.v1';
let worldView={tab:'premise',faction:'empresses',persona:'catherine',detail:'ability',page:0,origin:'menu'},worldOnboarding=false;
// This preference belongs to this device, never to the saved game or room.
const forecastPreference='president.forecast.v1';
let forecastEnabled=storage.read(forecastPreference)==='on',forecast=false,forecastSum=7;
// A preview belongs to this decision. Only the confirm button sends a card index to the engine.
const swapPreview=new WeakMap();
// Previewing a destination never mutates a save or broadcasts a move.
const airportPreview=new WeakMap();
let setupAirport='classic';
let debateTrial=null;
// The practice duel is transient. Leave the user's current game, backup and
// roster untouched, even when the browser is closed in the middle of a pick.
function tryDebate(){
 debateTrial={state,sheet:!!app.querySelector('.nomination.sheet')};
 campaignEpoch++;
 state=scenario('debate');
 screen='game';
 dialog.close();
 render();
}
function leaveDebateTrial(){
 const {state:campaign,sheet}=debateTrial;
 debateTrial=null;
 // A reload after returning to setup must not reopen the practice duel.
 const url=new URL(location.href);
 if(url.searchParams.get('trial')==='debate'){
  url.searchParams.delete('trial');
  history.replaceState(history.state,'',url);
 }
 campaignEpoch++;
 state=campaign;
 selected=state.players[state.current].position;
 screen='setup';
 render({sheet});
 app.querySelector('[data-action="airportMode"]')?.focus({preventScroll:true});
}
// A tentative strategy belongs to one participant in one decision.
// Do not persist it, send it on hover, or pass it to the next seat.
const debateViews=new WeakMap();
function debateView(){
 const d=state.decision;
 if(!debateViews.has(d))debateViews.set(d,{
  choice:'defense',help:false,
  handoff:!state.network&&d.stage==='pick'&&d.actor!==state.current&&
   !state.players[d.actor].bot&&!state.players[state.current].bot
 });
 return debateViews.get(d);
}
// Several consecutive steps put a new action under the same fingertip.
// Retain the deadline across re-renders, including opening and closing help.
function guardDebateAction(view){
 const button=app.querySelector('.db-accept');
 if(!button||button.disabled)return;
 const {stage}=state.decision;
 if(view.enableAt==null){
  const toss=stage==='result'||stage==='tie';
  const animation=quietWheel()?0:toss?940:stage==='reveal'?550:0;
  // Give other seats time to receive the scores on their next room refresh.
  const delay=state.network&&toss?1800:Math.max(animation,320);
  view.enableAt=performance.now()+delay;
 }
 const remaining=view.enableAt-performance.now();
 if(remaining<=0)return;
 button.disabled=true;
 setTimeout(()=>{if(button.isConnected)button.disabled=false;},Math.ceil(remaining));
}
function toggleDebateHelp(){
 const view=debateView();
 view.help=!view.help;
 render();
 app.querySelector(view.help?'.db-confirm':'.db-help')?.focus({preventScroll:true});
 if(!view.help)runBot();
}
function syncFullscreenControls(){
 if(dialog.open)addDialogFullscreen(dialog);
 fullscreen.sync();
}
let soundPreferences={};try{soundPreferences=JSON.parse(storage.read('president.audio.v2')||'{}')||{};}catch{}
let lastEffectsVolume=Number(soundPreferences.effectsVolume)||Number(soundPreferences.lastEffectsVolume)||.65;
const soundscape=createSoundscape({enabled:storage.read('president.sound.v1')!=='off',effectsVolume:soundPreferences.effectsVolume,musicVolume:soundPreferences.musicVolume,musicEnabled:soundPreferences.musicEnabled===true,onChange:enabled=>storage.write('president.sound.v1',enabled?'on':'off'),onSettingsChange:value=>{if(value.effectsVolume>0)lastEffectsVolume=value.effectsVolume;storage.write('president.audio.v2',JSON.stringify({...value,lastEffectsVolume}));updateMusicStatus();},onMusicStateChange:()=>updateMusicStatus()});
let newsSettings;try{newsSettings=newsPreferences(JSON.parse(storage.read('president.news.v1')||'{}'));}catch{newsSettings=newsPreferences();}
const newsOverlay=createNewsOverlay({document,initial:state.news||[],onSound:()=>soundscape.play('arrival',{gain:.35})});
let campaignPaused=false;
document.body.classList.toggle('reduce-motion',storage.read('president.motion.v1')==='reduced');
const chipPreference='president.chips.v1';
setChipStyle(storage.read(chipPreference));
let busy=false,botRunning=false,selected=state.players[state.current].position,zoom=1,newPersona='catherine',newMode='bot',wheelValue=null,wheelBusy=false,stagedDice=null,stagedDicePurpose='move';
let boardExpanded=false;
const dealRevealed=new WeakSet();
const office=createOffice({
 playDeal:async action=>{
  if(screen!=='game'||busy||network.pending||!canControl(state))return false;
  const ok=await commit(action);
  if(ok&&action.type==='CITY_REPLY'&&incomingCityOffer(state))dealRevealed.add(state);
  return ok;
 },
 continueTurn:()=>{showPendingEvent();runBot();},
 dialog,currentState:()=>state,syncControls:syncFullscreenControls,playPage:()=>soundscape.play('page'),
 showCity:(position,origin)=>{
  const before=selected;
  selected=position;
  openCity(origin);
  return ()=>{selected=before;};
 },showPortfolio:openCandidate
});
let roomServerInfo=null,offlineCampaign=null,roomBallot=null;
const launchUrl=new URL(location.href);
const pagesRoomServer=document.querySelector('meta[name="president-room-server"]')?.content;
const vkOptions={basePath:pagesRoomServer?new URL('.',import.meta.url).pathname:'/'};
const inVk=!isolatedTest&&isVkLaunch(launchUrl,vkOptions);
document.body.classList.toggle('vk-launch',inVk);
let needsVkProfile=inVk&&(launchUrl.searchParams.has('vk_user_id')||launchUrl.searchParams.has('sign'));
const roomApiOrigin=inVk?pagesRoomServer:undefined;
let invitationCode=readRoomInvitation(launchUrl,vkOptions),openingVkInvitation=false;
if(inVk&&invitationCode)history.replaceState(history.state,'',updateRoomAddress(launchUrl,invitationCode,vkOptions));
function openVkInvitation(code){
 if(!code||code===invitationCode||openingVkInvitation)return;
 openingVkInvitation=true;network.stop();
 location.replace(updateRoomAddress(new URL(location.href),code,vkOptions).href);
}
let vkHidden=false;
const vkPlatform=inVk?createVkPlatform({url:launchUrl,...vkOptions,onRoomInvitation:openVkInvitation,
 onHide(){vkHidden=true;syncVisibility();},
 onRestore(){vkHidden=false;syncVisibility();network.reconnect();}
}):null;
vkPlatform?.ready.then(()=>installVkResultsBanner(dialog,window.presidentVkSession?.sdk,vkHidden));
if(inVk)window.addEventListener('hashchange',()=>openVkInvitation(readRoomInvitation(new URL(location.href),vkOptions)));
let roomNameDraft='Игрок',roomCodeDraft=invitationCode;
function replaceRoomAddress(code){
 const url=updateRoomAddress(new URL(location.href),code,vkOptions);
 if(url.href!==location.href)history.replaceState(history.state,'',url);
 invitationCode=code||'';roomCodeDraft=invitationCode;
 vkPlatform?.setRoom(invitationCode);
}
function entryError(message='',code=false){
 const el=app.querySelector('.room-error');
 if(!el){if(message)toast(message);return;}
 const invalid=message.startsWith('Комната не найдена');
 // A guest seat is bound to the original tab. Reopening its invitation in
 // another tab of the same browser cannot restore that seat.
 if(message.startsWith('Партия уже началась. Вернитесь'))message=network.seatStorage==='browser'?
  'Партия уже идёт. Участники могут вернуться через тот же профиль и браузер.':
  'Партия уже идёт. Участники могут вернуться к игре в той же вкладке.';
 el.textContent=invalid?'Код неверен или срок истёк.':message;
 const field=app.querySelector('#room-code');
 if(field){
  if(message&&(code||invalid))field.setAttribute('aria-invalid','true');
  else field.removeAttribute('aria-invalid');
 }
}
// In a mobile WebView the keyboard can cover the bottom of a 100dvh form.
// Only adapt the invitation, and leave pinch zoom under the user's control.
function fitRoomKeyboard(){
 const view=window.visualViewport;
 const hall=app.querySelector('.net-invitation');
 if(!view||!hall)return;
 const compact=view.scale===1&&view.height<window.innerHeight-80;
 hall.classList.toggle('net-keyboard',compact);
 if(compact){
  hall.style.setProperty('--visible-top',view.offsetTop+'px');
  hall.style.setProperty('--visible-height',view.height+'px');
 }
}
window.visualViewport?.addEventListener('resize',fitRoomKeyboard);
window.visualViewport?.addEventListener('scroll',fitRoomKeyboard);
function refreshPeople(){
 const roster=dialog.open&&dialog.querySelector('.salon-roster');
 if(!roster||!network.snapshot||!state.network)return;
 const html=roomMembers(network.snapshot,state);
 if(roster.dataset.roster!==html){roster.innerHTML=html;roster.dataset.roster=html;}
}
function roomStores(vkUserId){
 if(isolatedTest)return {storage:testStorage};
 if(inVk&&!vkUserId){
  // A signed launch must never read a guest's seat, even while verification is pending.
  if(needsVkProfile)return {};
  return {storage:createRoomStorage(()=>sessionStorage,null,{inVk:true})};
 }
 return {
  storage:createRoomStorage(()=>localStorage,vkUserId,{inVk}),
  legacyStorage:createRoomStorage(()=>sessionStorage,vkUserId,{inVk})
 };
}
function makeRoomClient(vkUserId=null){
 return createRoomClient({...roomStores(vkUserId),apiOrigin:roomApiOrigin,onStorageWarning:message=>{
 // A second notice would cover the retry action on small screens.
 const note=app.querySelector('.room-recovery .net-note');
 if(note)note.textContent=returnHint(network.seatStorage);
 else toast(message);
},onEntryChange:()=>{if(screen==='room')render();},onLeft:()=>{
 replaceRoomAddress(null);openMenu();
},onExpired:()=>{
 cardReview.close();
 campaignEpoch++;busy=false;settleAnimations();settleDice();
 if(state.network&&offlineCampaign){state=offlineCampaign.state;hasSaved=offlineCampaign.hasSaved;offlineCampaign=null;}
 if(dialog.open)dialog.close();screen='room';newsOverlay.reset(state.news||[]);render();
},roomCode:invitationCode,onError:message=>{
 // A pending command survives reconnect. Its status already has a permanent place on the board.
 if(state.network&&!state.network.connected&&network.pending&&app.querySelector('.room-game-badge'))return;
 entryError(message);
},onConnection:connected=>{
 if(state.network){state.network.connected=connected;if(screen==='game')render();refreshPeople();}
 else if(screen==='room')render();
},onUpdate:async(data,{changed,initial})=>{
 if(!isolatedTest&&(data.code!==invitationCode||inVk&&initial))replaceRoomAddress(data.code);
 if(!data.started){
  if(screen==='room'&&roomBallot){if(changed)render();return;}
  if(screen==='room'&&(changed||app.querySelector('.grand-lobby')?.dataset.presence!==roomPresence(data)))render();
  return;
 }
 const next=data.game;if(!next)return;next.network.revision=data.revision;
 if(!state.network){offlineCampaign={state,hasSaved};campaignEpoch++;campaignPaused=false;screen='game';if(dialog.open)dialog.close();state=next;newsOverlay.reset(state.news||[]);selected=state.players[state.current].position;render();if(state.phase!=='airport'||!canControl(state))soundscape.play('campaign');showPendingEvent();return;}
 // A masked offer or refusal has no visible effect on another seat. Preserve
 // the reader's dialog and its state object. Completed sales advance serial.
 const privateUpdate=data.event===null&&data.revision===state.network.revision+1
  &&next.serial===state.serial&&next.current===state.current&&next.phase===state.phase;
 if(changed&&!privateUpdate){
  cardReview.close();
  const onBoard=screen==='game';
  if(next.decision?.kind==='debate'||state.decision?.kind==='debate'){boardExpanded=false;zoom=1;}
  if(next.phase==='finished'){
   if(dialog.open)dialog.close();
   if(screen==='world'&&worldView.origin==='game')screen='game';
   campaignPaused=false;boardExpanded=false;zoom=1;
  }else if(dialog.open&&!wheelBusy&&!office.dispatching()&&dialog.querySelector('.office-host,.hand-dialog,.deck-event-dialog,.court-offer-dialog,.decision-dialog,.city-dialog,.airport-direction,.airport-arrival'))dialog.close();
  if(data.event&&data.event.previousRevision===state.network.revision&&onBoard){
   const {action}=data.event;
   // The player who initiated the spin is already waiting for this very
   // response. Other seats only replay the server's roll, never draw again.
   const replay=action.type==='AIRPORT'&&!wheelBusy&&!canControl(state);
   await commit(action,{remote:data});
   if(replay&&!dialog.open&&screen==='game'&&!campaignPaused&&state===next){
    showAirportWheel(false);
    await spin(action);
   }
  }
  else{state=next;selected=state.players[state.current].position;render();showPendingEvent();}
 }else{state.network={...next.network};const badge=document.querySelector('.room-game-badge');if(badge){const html=roomBadge(state);if(badge.outerHTML!==html)badge.outerHTML=html;}}
 refreshPeople();
}});
}
let network=makeRoomClient();
let profileCheck;
function checkVkProfile(){
 // Join concurrent clicks to the startup check. A failed request can be retried
 // from the menu and never opens, migrates or resets another account's seat.
 if(!profileCheck)profileCheck=verifyVkLaunch(launchUrl,{apiOrigin:roomApiOrigin}).then(id=>{
  if(!id)return false;
  network=makeRoomClient(id);
  needsVkProfile=false;
  return true;
 }).finally(()=>{profileCheck=null;});
 return profileCheck;
}
async function openRoom({automatic=false}={}){
 if(pagesRoomServer&&!inVk){
  const target=new URL(pagesRoomServer);
  target.searchParams.set(invitationCode?'room':'multiplayer',invitationCode||'1');
  location.assign(target.href);return;
 }
 if(needsVkProfile){
  const epoch=campaignEpoch;
  if(!automatic)toast('Проверяем профиль ВКонтакте…');
  const ok=await checkVkProfile();
  if(epoch!==campaignEpoch||openingVkInvitation||screen!=='menu'||dialog.open)return;
  if(!ok){
   if(!automatic||invitationCode||launchUrl.searchParams.has('multiplayer'))toast('Не удалось подтвердить профиль. Попробуйте ещё раз или откройте игру заново из ВКонтакте.');
   return;
  }
 }
 if(automatic){
  if(!network.active&&!invitationCode&&!launchUrl.searchParams.has('multiplayer'))return;
  // Give an incoming VK invitation priority over a saved seat.
  const epoch=campaignEpoch;
  if(inVk&&!invitationCode)await vkPlatform.ready;
  if(epoch!==campaignEpoch||openingVkInvitation||screen!=='menu'||dialog.open)return;
 }
 if(busy)return;if(dialog.open)dialog.close();campaignEpoch++;campaignPaused=false;screen='room';render();
 // Restoring a seat must retry even if the initial server-info request fails.
 if(network.active){
  const resuming=network.resume();
  prepareBoard({entering:true});
  await resuming;return;
 }
 const epoch=campaignEpoch;
 try{roomServerInfo=await network.info();}catch(error){
  if(epoch!==campaignEpoch||screen!=='room'||network.active)return;
  if(['127.0.0.1','localhost'].includes(location.hostname)){try{const response=await fetch('./network-launch.json',{cache:'no-store'}),config=await response.json(),target=new URL(config.url);if(target.protocol==='http:'&&(['127.0.0.1','localhost'].includes(target.hostname)||/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(target.hostname))){target.searchParams.set('multiplayer','1');if(invitationCode)target.searchParams.set('room',invitationCode);location.assign(target.href);return;}}catch{}}
  // Room discovery is a one-off request. Automatic reconnect starts with a seat.
  entryError(/Восстанавливаем подключение|восстановится автоматически/.test(error.message)?
   'Сервер недоступен. Повторите вход.':error.message);return;
 }
 // Server discovery should not replace a field under the user's cursor.
 if(epoch===campaignEpoch&&screen==='room'&&!network.active){
  const wifi=app.querySelector('[data-action="roomWiFi"]');
  if(wifi)wifi.hidden=inVk||roomServerInfo?.hosted||!roomServerInfo?.addresses?.length;
 }
}
function showRoomInfo(){
 const data=network.snapshot;
 if(data&&state.network)openSheet('Сетевая партия',roomInfoContent(data,state,network.seatStorage),'salon-network');
}
function roomInvite(){
 const code=network.snapshot.code;
 if(inVk)return vkRoomInvite(code);
 const base=['127.0.0.1','localhost','[::1]'].includes(location.hostname)?roomServerInfo?.addresses?.[0]||location.origin+'/':location.origin+'/';
 const url=new URL(base);url.searchParams.set('room',code);return url.href;
}
function roomControls(){
 if(!state.network)return;
 const label=app.querySelector('.arrival-goal');if(label)label.innerHTML=roomBadge(state);
 if(!canControl(state))for(const button of app.querySelectorAll('[data-action]'))if(ROOM_ACTIONS.has(button.dataset.action))button.disabled=true;
}
function syncNews(){newsOverlay.sync(state,newsSettings,{visible:screen==='game'&&state.decision?.kind!=='debate',suspended:vkHidden||document.hidden||dialog.open||cardReview.open||campaignEntrance.active});}
function render({sheet,direction}={}){
 queueMicrotask(syncNews);
 if(screen!=='game'||state.phase!=='ready'||state.airportDice||busy)forecast=false;
 if(screen!=='game'&&boardExpanded){boardExpanded=false;zoom=1;}
 document.body.dataset.screen=screen;
 document.body.classList.toggle('isolated-test',isolatedTest);
 const lobbyFocus=document.activeElement&&app.contains(document.activeElement)?{...document.activeElement.dataset}:null;
 const restoreLobbyFocus=()=>{if(lobbyFocus?.action)[...app.querySelectorAll('[data-action]')].find(el=>Object.entries(lobbyFocus).every(([k,v])=>el.dataset[k]===v))?.focus({preventScroll:true});};
 document.body.classList.toggle('in-lobby',screen!=='game');
 const room=screen==='room'?network.snapshot:null;
 if(!room||room.started||roomBallot?.code!==room.code)roomBallot=null;
 if(screen==='setup'||roomBallot){
  const before=app.querySelector('.nomination');
  const members=roomBallot?room.members:roster;
  const seat=roomBallot?members.findIndex(m=>m.id===room.you):activeSeat;
  const choice=roomBallot||{faction:selectedFaction,preview:previewPersona};
  app.innerHTML=setupScreen(members,seat,{...choice,airportMode:setupAirport,sheet:sheet??before?.classList.contains('sheet'),online:!!roomBallot,connected:network.connected});
  restoreLobbyFocus();
  visualDirector.rendered(screen);
  arrivalDirector.rendered(screen);
  showNomination(before,app.querySelector('.nomination'),direction);
  prepareBoard();
  return;
 }
 if(screen==='room'){
  const inputId=document.activeElement?.id,enteringLobby=!app.querySelector('.grand-lobby');
  app.innerHTML=roomScreen(network.snapshot,{info:inVk?{hosted:true}:roomServerInfo,connected:network.connected,recovering:network.active&&(!network.snapshot||network.snapshot.started),entering:network.entering,seatStorage:network.seatStorage,code:network.entering?network.code:network.code||invitationCode});
  if(enteringLobby)app.querySelector('.grand-lobby')?.classList.add('entering');
  if(room&&!room.started)prepareBoard();
  const nameInput=$('#room-name'),codeInput=$('#room-code');
  if(nameInput)nameInput.value=roomNameDraft;
  if(codeInput){codeInput.value=roomCodeDraft;fitRoomKeyboard();}
  if(app.querySelector('.join-hall'))syncFullscreenControls();
  if(inputId==='room-name')nameInput?.focus({preventScroll:true});
  if(inputId==='room-code')codeInput?.focus({preventScroll:true});
  restoreLobbyFocus();return;
 }
 if(screen==='menu'){
  app.innerHTML=launchScreen(offlineCampaign?.state||state,{saved:offlineCampaign?.hasSaved??hasSaved,
   sound:soundscape.enabled,online:network.active,previous:!!parseCampaign(storage.read(PREVIOUS)),
   skipPrologue:storage.read(WORLD_SEEN)==='yes'});
  restoreLobbyFocus();visualDirector.rendered(screen);arrivalDirector.rendered(screen);return;
 }
 if(screen==='world'||screen==='prologue'){
  app.innerHTML=screen==='prologue'?worldPrologue({onboarding:true}):worldScreen(state,{...worldView,onboarding:worldOnboarding,pageSize:worldReadingCount(window.innerWidth,window.innerHeight)});
  if(screen==='prologue')prepareFirstBallot();
  restoreLobbyFocus();visualDirector.rendered(screen);arrivalDirector.rendered(screen);return;
 }

 if(state.decision?.kind==='debate'&&!boardExpanded){
  document.body.dataset.screen='debate';
  const view=debateView();
  app.innerHTML=debateScreen(state,{...view,busy,trial:!!debateTrial});
  guardDebateAction(view);
  view.seen=true;
  syncFullscreenControls();
  return;
 }
 const focus=document.activeElement,focusData=focus&&app.contains(focus)?{...focus.dataset}:null;
 const scroll=$('.board-window'),sx=scroll?.scrollLeft||0,sy=scroll?.scrollTop||0;
 const highlighted=choosingDestination(state)&&canControl(state)?airportPreview.get(state.decision):selected;
 renderGameInto(app,state,highlighted,zoom,busy,stagedDice,{boardExpanded,choice:swapPreview.get(state.decision),forecastEnabled,forecast,forecastSum,sound:soundscape.enabled,dicePurpose:stagedDicePurpose});
 roomControls();syncFullscreenControls();
 if(!storageAvailable){const note=document.createElement('p');note.className='save-status';note.textContent='Партия сохранится только до закрытия этой вкладки';app.querySelector('.game-stage').append(note);}
 if(scroll){$('.board-window').scrollLeft=sx;$('.board-window').scrollTop=sy;}
 if(focusData){
  const candidates=[...app.querySelectorAll('[data-action],[data-tile],[data-district]')];
  const same=candidates.find(el=>Object.entries(focusData).every(([k,v])=>el.dataset[k]===v));
  const next=same&&!same.disabled&&same.getClientRects().length?same:app.querySelector(':is(.main-command,.maneuver-body,.court-choice-body) button:not(:disabled)');
  next?.focus({preventScroll:true});
 }
 visualDirector.rendered(screen,{skipEntrance:campaignEntrance.active});
 arrivalDirector.rendered(screen,{busy});
}
function setBoardZoom(next){
 const current=$('.board-window');
 const x=current?(current.scrollLeft+current.clientWidth/2)/current.scrollWidth:.5;
 const y=current?(current.scrollTop+current.clientHeight/2)/current.scrollHeight:.5;
 zoom=next;
 render();
 const board=$('.board-window');
 if(board&&zoom>1)board.scrollTo(x*board.scrollWidth-board.clientWidth/2,y*board.scrollHeight-board.clientHeight/2);
}
function setBoardExpanded(expanded){
 boardExpanded=expanded;
 setBoardZoom(1);
 (app.querySelector('.offer-back')||app.querySelector('[data-action="expandBoard"]'))?.focus({preventScroll:true});
}
function openMiniatures(){modal('Символы кампании',illustratedCollection(),'Иллюстрированная коллекция','collection-dialog');}
function openDistrict(id,fromAtlas=false){
 const body=districtGuide(id,screen==='game'?state:null);
 if(body)modal(id,body,'',fromAtlas?'guide-dialog atlas-guide':'guide-dialog');
}
function visualFeedback(before,after,action){
 const person=before.current,pos=action.position??after.players[person].position;
 if(['HQ','OFFICE','BUY','INFRA_PLACE','INFRA_REMOVE'].includes(action.type)){celebrateArrival(pos,point(pos,person,after),true);emphasizeDevelopment(pos);}
 showResourceFeedback(before,after);
 if(after.phase!=='finished'&&(before.current!==after.current||actionPlayerId(before)!==actionPlayerId(after)))showActorChange();
}
function openCity(origin){
 if(screen!=='game'&&CITY_BY_ID[selected]){openCities(selected);return;}
 soundscape.play('page');
 const content=cityDetails(state,selected,{interactive:screen==='game'&&!busy&&!botRunning&&canControl(state),atlas:screen!=='game',origin});
 modal(CITY_BY_ID[selected]?.city||tileName(selected),content,'Регионы кампании',CITY_BY_ID[selected]?'city-dialog palace-city-dialog':'special-city-dialog');
}
function openHistoryBook(initial){
 if(busy||dialog.open)return;
 const online=!!roomBallot;
 showHistory(dialog,initial,{
  online,fullscreen,play:()=>soundscape.play('page'),
  dossier:id=>{openWorld(id);worldView.fromHistory=true;},
  preview:id=>{
   const faction=worldChoice(null,id).faction;
   if(roomBallot)Object.assign(roomBallot,{faction,preview:id});
   else if(screen==='setup'){selectedFaction=faction;previewPersona=id;}
   else return;
   render({sheet:true});
  },
  fallback:()=>modal('История персонажа',heroHistoryDetails(initial,online),'История и игровая интерпретация','hero-history-dialog')
 });
}
let lesson=null;
function playLesson(){
 const finish=screen==='prologue'?'Выбрать кандидата':'Готово';
 const content=lessonView(lesson,finish);
 const page=dialog.querySelector('.lesson-page');
 if(dialog.open&&page){
  page.innerHTML=content;
  page.querySelector('button').focus({preventScroll:true});
 }else modal('Первый ход','<div class="lesson-page">'+content+'</div>','Обучение · без сохранения','first-turn');
}
function closePanel(done=false){
 if(office.back())return;
 // Rebuilding a nested page detaches its button. Native dialog focus restoration
 // only knows the launcher outside the dialog, not the previous page's control.
 const returnTo=action=>dialog.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});
 const settings=dialog.querySelector('.edition-settings-shell');
 if(settings){
  const origin=settings.dataset.origin;
  if(origin==='pause'&&!done){
   openPause();
   returnTo('settings');return;
  }
  if(origin==='journal'){openJournal(true);returnTo('newsSettings');return;}
  if(origin==='room'&&state.network){showRoomInfo();returnTo('settings');return;}
 }
 const previousTab=dialog.querySelector('.settings-help')?.dataset.tab;
 if(previousTab){openSettings(previousTab);returnTo('helpDesk');return;}
 if(dialog.querySelector('.history-volume')){dialog.close();return;}
 if(dialog.querySelector('.atlas-guide')){
  openCities();
  dialog.querySelector('[data-action="atlasGuide"]')?.focus({preventScroll:true});
  return;
 }
 if(dialog.querySelector('.settings-example')){openNewsSettings();returnTo('newsPreview');return;}
 dismissVisualDialog(dialog);
 if(campaignPaused){campaignPaused=false;setTimeout(runBot,350);}
}
function openPause(){
 if(busy){toast('Дождитесь завершения броска.');return;}
 if(!state.network){campaignPaused=true;campaignEpoch++;}
 const p=state.players[presentationPlayerId(state)];
 const pause=pauseGuide({name:p.name,persona:p.persona,round:state.round,budget:money(p.cash),support:getVotes(state,p.id),network:!!state.network,isolatedTest,storageAvailable});
 modal(pause.title,pause.body,'','table-menu-dialog');
}
function musicStatusText(){
 if(!soundscape.enabled)return 'Звуки игры выключены';
 if(!soundscape.settings.musicEnabled)return 'Тема выключена';
 if(soundscape.settings.musicVolume===0)return 'Громкость музыки — 0%';
 return {playing:'Сейчас звучит',loading:'Подготовка музыки…',error:'Нажмите ▶ ещё раз',paused:'На паузе',idle:'Готова к прослушиванию'}[soundscape.musicState];
}
function updateMusicStatus(){
 const root=dialog.querySelector('.edition-settings-shell'),label=root?.querySelector('#music-track-status');
 if(label)label.textContent=musicStatusText();
 const track=root?.querySelector('[data-setting-track]');
 if(track)track.textContent=soundscape.musicTrack.title;
 const play=root?.querySelector('[data-action="previewMusic"]');
 if(play){
  const playing=soundscape.enabled&&soundscape.musicState==='playing';
  play.textContent=playing?'Ⅱ':'▶';
  play.setAttribute('aria-pressed',String(playing));play.setAttribute('aria-label',playing?'Приостановить тему':'Послушать тему');
 }
}
let effectTimer;
function refreshAudioSettings(){
 const root=dialog.querySelector('.edition-settings-shell');if(!root)return;
 const controls=[['settingsSound',soundscape.enabled],['settingsMusic',soundscape.settings.musicEnabled],['settingsEffects',soundscape.settings.effectsVolume>0]];
 for(const [action,on] of controls)root.querySelector('[data-action="'+action+'"]')?.setAttribute('aria-pressed',String(on));
 const master=root.querySelector('.studio-state');
 if(master)master.textContent=soundscape.enabled?'Вкл.':'Выкл.';
 const hint=effectHint(soundscape.enabled,soundscape.settings.effectsVolume);
 for(const button of root.querySelectorAll('[data-action="musicStep"],[data-action="previewMusic"]'))button.disabled=!soundscape.enabled;
 for(const button of root.querySelectorAll('[data-action="previewSound"]'))button.disabled=!!hint;
 const cue=root.querySelector('[data-action="settingsCuePlay"]');
 if(cue)cue.disabled=!!hint||!settingsEffect(root.querySelector('[data-setting-effect]').value);
 clearTimeout(effectTimer);
 const note=root.querySelector('#audio-muted-note');
 if(note)note.textContent=hint||'Проверить звук';
 updateMusicStatus();
}
function openNewsSettings(){openSettings('news');}
function refreshNewsSettings(){
 const root=dialog.querySelector('.news-settings-content');if(!root)return;
 root.querySelectorAll('[data-action="newsOption"]').forEach(el=>{
  const key=el.dataset.key;
  if(key==='format'||key==='filter')el.setAttribute('aria-pressed',String(el.dataset.value===newsSettings[key]));
  else if(key==='duration')el.setAttribute('aria-pressed',String(Number(el.dataset.value)===newsSettings.duration));
  else el.setAttribute('aria-checked',String(newsSettings[key]));
 });
}
function saveNewsSettings(){storage.write('president.news.v1',JSON.stringify(newsSettings));refreshNewsSettings();syncNews();}
let settingsOrigin='';
function openSettings(tab='audio'){
 if(!SETTINGS_TABS.includes(tab))return;
 const body=settingsContent(tab,{
  chipPlayer:screen==='game'?state.players[presentationPlayerId(state)]:undefined,
  reduced:document.body.classList.contains('reduce-motion'),audio:soundscape.settings,sound:soundscape.enabled,
  track:soundscape.musicTrack,playing:soundscape.enabled&&soundscape.musicState==='playing',
  status:musicStatusText(),news:newsSettings,forecastEnabled,origin:settingsOrigin
 });
 const root=dialog.querySelector('.edition-settings-shell');
 if(dialog.open&&root){root.outerHTML=body;syncFullscreenControls();dialog.querySelector('[data-tab="'+tab+'"]')?.focus({preventScroll:true});}
 else modal('Настройки',body,'','settings-dialog edition-settings-dialog');
}
let atlasView=newAtlasView();
function openCities(position=null){
 if(position!==null)atlasView=selectAtlasCity(atlasView,position);
 atlasView={...atlasView,query:'',page:0,history:false};
 modal('Атлас городов',atlasContent(atlasView,screen==='game'),'Кампания','collection-atlas-dialog');
}
function refreshAtlas({focus=null,nav=true,detail=true}={}){
 const body=dialog.querySelector('.collection-atlas-dialog');
 if(!body)return;
 const search=body.querySelector('[data-atlas-search]');
 if(search.value!==atlasView.query)search.value=atlasView.query;
 if(nav)body.querySelector('[data-atlas-navigation]').innerHTML=atlasNavigation(atlasView);
 if(detail)body.querySelector('[data-atlas-detail]').innerHTML=atlasCity(atlasView);
 if(focus)body.querySelector(focus)?.focus({preventScroll:true});
}

function openOverview(){modal('Обзор кампании',overviewContent(state).replace('Партия автоматически сохраняется в этом браузере.',storageAvailable?'Партия автоматически сохраняется в этом браузере.':'Сохранение в браузере недоступно. Партия и возврат из сценариев доступны до закрытия вкладки.'),'Президент','overview-dialog');}
function openCandidate(id){
 if(!state.players[id])return;
 openSheet(id===viewerId(state)?'Доходы городов':'Доходы соперника',regionPortfolio(state,id)+pageNav(),'salon-regions');
}
// A settings change can rebuild #app while it is inert. Native dialogs cannot
// return keyboard focus to a launcher whose original DOM node has been removed.
let dialogLauncher=null;
function rememberLauncher(){
 if(dialog.open)return;
 const owner=document.activeElement;
 dialogLauncher=app.contains(owner)&&owner.dataset.action?{screen,data:{...owner.dataset}}:null;
}
function openSheet(title,content,kind){
 if(busy){toast('Дождитесь завершения перемещения.');return;}
 rememberLauncher();
 const changingTab=dialog.open&&dialog.querySelector('.salon-journal')&&kind==='salon-journal';
 if(dialog.open&&!changingTab)dialog.close();
 dialog.setAttribute('aria-label',title);
 dialog.innerHTML=sheet(title,content,kind);
 if(!dialog.open)dialog.showModal();
 syncFullscreenControls();
 const panel=dialog.querySelector('.salon-sheet');
 layoutPages(panel);
 document.fonts?.ready.then(()=>{if(dialog.open&&panel.isConnected)layoutPages(panel);});
 if(changingTab)panel.querySelector('[aria-pressed=true][data-action=journalTab]')?.focus({preventScroll:true});
 else revealVisualDialog(dialog);
}
function openJournal(news=false){openSheet('Журнал кампании',journalContent(state,news),'salon-journal');}
window.addEventListener('resize',()=>{
 const panel=dialog.open&&dialog.querySelector('.salon-sheet');
 if(panel)requestAnimationFrame(()=>{if(panel.isConnected&&dialog.open)layoutPages(panel);});
});
function persist(value=state){if(value.network||debateTrial)return;hasSaved=true;const previous=storage.read(KEY);if(parseCampaign(previous))storage.write(KEY+'.previous',previous);storage.write(KEY,JSON.stringify(value));}
function archiveCampaign(){
 const campaign=campaignForArchive(state,storage.read(BACKUP));
 return campaign&&storage.write(PREVIOUS,JSON.stringify(campaign));
}
function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),4000);}
function modal(title,body,eyebrow='Президент',extraClass=''){
 if(busy){toast('Дождитесь завершения перемещения.');return;}
 rememberLauncher();
 if(dialog.open)dialog.close();
 dialog.setAttribute('aria-label',title);
 dialog.innerHTML=frame()+'<div class="modal-body '+extraClass+'"><div class="modal-top"><div><div class="eyebrow">'+eyebrow+'</div><h2>'+title+'</h2></div><button class="icon-button" data-action="close" aria-label="Закрыть">×</button></div>'+body+'</div>';dialog.showModal();syncFullscreenControls();fitTablePanel(dialog);dialog.scrollTop=0;revealVisualDialog(dialog);
}
let deckView={kind:null,selected:null,filter:'',side:'face'};
function openDecks(next={kind:null,selected:null,filter:'',side:'face'}){
 deckView={...deckView,...next};
 const body=deckCollection(deckView),root=dialog.querySelector('.deck-library-dialog');
 if(dialog.open&&root){
  const index=root.querySelector('.folio-reading')?.dataset.index;
  const active=document.activeElement;
  const direction=active?.matches('[data-action=deckStep]')?active.dataset.direction:null;
  if(root.querySelector('.folio-collection-lobby')){
   root.dataset.shelf=active?.matches('[data-action=deckSearchOpen]')?'search':deckView.kind;
  }
  root.querySelector('.folio-collection-lobby,.folio-index,.folio-reading').outerHTML=body;syncFullscreenControls();
  // Opening a collection or returning to a card must not raise the mobile keyboard.
  const selected=index!=null?root.querySelectorAll('[data-action=deckCard]')[Number(index)]:null;
  const shelf=root.dataset.shelf==='search'?root.querySelector('[data-action=deckSearchOpen]'):
   root.querySelector('.folio-collection-lobby [data-deck="'+root.dataset.shelf+'"]');
  const step=direction&&root.querySelector('[data-action=deckStep][data-direction="'+direction+'"]:enabled');
  const focus=selected||shelf||step||root.querySelector('[data-action=deckFlip],.folio-library-tabs [aria-pressed=true],.folio-back');
  focus?.focus({preventScroll:true});
 }else modal('Колоды кампании',body,'','deck-dialog deck-library-dialog');
}
const cardReview=createCardReview(()=>{syncNews();showPendingEvent();runBot();});
let lastDeckEvent=null;
// A single explicit die choice still uses both validated room commands.
// Reloading between them leaves the normal second-step screen available.
let openingSwanCheck=null;
function sameSwanCheck(check){
 const d=state.decision;
 return check&&check.epoch===campaignEpoch&&check.actor===d?.actor&&d.kind==='cardChoice'
  &&d.deck==='swan'&&d.card.id===check.id&&d.purpose===check.effect;
}

function openEvent(announce=true){
 const d=state.decision;
 if(screen!=='game'||state.phase!=='decision'||busy||!['swan','travel','cardChoice'].includes(d?.kind))return;
 if(announce)soundscape.play('cardFlip');
 const swapping=d.kind==='cardChoice'&&d.deck==='travel'&&d.purpose==='swap';
 modal(swapping?'Замена карты «Юрист»':DECK_NAMES[d.deck||d.kind],deckEventContent(state),'',swapping||isDieCard(d.card)?'decision-dialog':'deck-dialog deck-event-dialog folio-event-dialog');
}
let lastCourtOffer=null;
let lastAirportPrompt=null;
let lastInfrastructureDecision=null;
let shownResult=null;
function showPendingEvent(){
 if(screen!=='game'||busy||campaignPaused||campaignEntrance.active||cardReview.open)return;
 if(state.phase==='finished'){
  if(shownResult!==state&&(!dialog.open||state.network)){shownResult=state;showResults(state,dialog,modal);}
  return;
 }
 if(dialog.open)return;
 if(incomingCityOffer(state)){
  if(!state.players[state.current].bot&&viewerId(state)===state.current){
   const handoff=!state.network&&state.players.filter(p=>!p.bot).length>1&&!dealRevealed.has(state);
   office.open('inbox',null,false,{handoff});
  }
  return;
 }
 if(showPendingAirport())return;
 if(state.decision?.kind==='politicalSwap'&&canControl(state)&&state.decision!==lastDeckEvent){
  lastDeckEvent=state.decision;
  openHand('swap');return;
 }
 if(infrastructureTurn(state)&&(state.cardChain?.used?.travel?.length||state.decision.followup||state.lastExit?.value===8&&!state.lastRoll)){
  if(canControl(state)&&lastInfrastructureDecision!==state.decision)openInfrastructure();
  return;
 }
 if(state.decision?.kind==='courtAccusation'&&canControl(state)){
  const key=[state.round,state.current,state.serial,state.decision.actor].join(':');
  if(lastCourtOffer!==key){lastCourtOffer=key;modal('Судебное следствие',courtOfferContent(state),'Соперник на судебной клетке','court-offer-dialog');}
 }
 const d=state.decision;
 if(sameSwanCheck(openingSwanCheck))return;
 if(d&&['swan','travel','cardChoice'].includes(d.kind)){
  app.querySelector('.arrival-actions')?.setAttribute('aria-label','Решение по карте «'+d.card.name+'»');
  // Simple travel cards already have a full preview beside the board.
  if(canControl(state)&&lastDeckEvent!==d){
   lastDeckEvent=d;
   if(app.querySelector('.order.journey'))soundscape.play('cardFlip');
   else openEvent();
  }
 }
}
let ruleView={chapter:'preparation',page:0,hero:0};
function openRules(chapter='preparation',page=0,hero=0,step=0){
 ruleView={...ruleLocation(chapter,page),hero};
 const html=rulesContent(ruleView.chapter,{compact:window.innerWidth<=700,inGame:screen==='game',page:ruleView.page,hero});
 const existing=dialog.querySelector('.reference-rules-dialog');
 if(dialog.open&&existing){
  existing.querySelector('.visual-rulebook').outerHTML=html;syncFullscreenControls();
  existing.querySelector('.rb-body').focus({preventScroll:true});
 }else modal('Правила игры',html,'Справочник кампании','reference-rules-dialog');
 const root=dialog.querySelector('.visual-rulebook');if(root)Object.assign(ruleView,adaptRuleLayout(root,{...ruleReadingLayout(window.innerWidth,window.innerHeight),step}));
}

function advanceRules(direction){
 const step=(ruleView.step||0)+direction;
 if(step>=0&&step<(ruleView.count||1)){openRules(ruleView.chapter,ruleView.page,ruleView.hero,step);return;}
 const next=ruleStep(ruleView.chapter,ruleView.page,direction);openRules(next.chapter,next.page,0,direction<0?-1:0);
}
function refreshRuleLayout(){
 // A phone keyboard can cross a layout breakpoint. Keep the active search and its input intact.
 if(!dialog.open||!dialog.querySelector('.visual-rulebook')||dialog.querySelector('.rb-search-panel:not([hidden])'))return;
 const layout=ruleReadingLayout(window.innerWidth,window.innerHeight);
 if(ruleView.compact===layout.compact&&ruleView.shortLandscape===layout.shortLandscape)return;
 // Remember which diagram was being read if a rotation temporarily shows the whole spread.
 const step=ruleView.savedStep??ruleView.step;
 openRules(ruleView.chapter,ruleView.page,ruleView.hero,step);
 if(ruleView.count===1)ruleView.savedStep=step;
}
function closeRuleSearch(panel){
 panel.hidden=true;
 refreshRuleLayout();
 const trigger=dialog.querySelector('.rb-search-trigger');
 trigger.setAttribute('aria-expanded','false');
 (trigger.getClientRects().length?trigger:dialog.querySelector('[data-rule-select]'))?.focus({preventScroll:true});
}
let ruleResizeTimer;window.addEventListener('resize',()=>{clearTimeout(ruleResizeTimer);ruleResizeTimer=setTimeout(()=>{
 refreshRuleLayout();
 if(screen==='world'&&worldView.tab==='chronicle')render();
},100);});
function openNew(){campaignPaused=false;if(busy)return;campaignEpoch++;if(dialog.open)dialog.close();screen=storage.read(WORLD_SEEN)==='yes'?'setup':'prologue';worldOnboarding=screen==='prologue';worldView={tab:'premise',faction:'empresses',persona:'catherine',detail:'ability',page:0,origin:'setup'};activeSeat=0;selectedFaction=null;previewPersona=null;roster=defaultRoster();clearMoments();render();window.scrollTo(0,0);}
function openWorld(persona=null,tab='premise'){
 if(busy){toast('Дождитесь завершения перемещения.');return;}
 const origin=screen==='world'||screen==='prologue'?worldView.origin:screen;
 if(screen==='game')campaignEpoch++;
 if(dialog.open)dialog.close();campaignPaused=false;clearMoments();
 const choice=worldChoice(null,persona||previewPersona||roster[activeSeat]?.persona||'catherine');
 worldView={...choice,tab:persona?'dossiers':tab,detail:'ability',page:0,origin};screen='world';render();
}
function returnFromWorld(){
 if(worldOnboarding){screen='prologue';render();return;}
 screen=['game','setup'].includes(worldView.origin)?worldView.origin:'menu';
 render({sheet:screen==='setup'&&!!worldView.fromHistory});
 if(screen==='game'){showPendingEvent();setTimeout(runBot,250);}
}
function beginFromWorld(persona=null){
 storage.write(WORLD_SEEN,'yes');worldOnboarding=false;
 if(worldView.origin==='game'){returnFromWorld();return;}
 if(worldView.origin!=='setup'){roster=defaultRoster();activeSeat=0;selectedFaction=null;previewPersona=null;}
 if(PERSONAS[persona]){const c=worldChoice(null,persona);selectedFaction=c.faction;previewPersona=c.persona;}
 screen='setup';render();
}
function openMenu(){worldOnboarding=false;campaignPaused=false;if(busy){toast('Бросок завершается. После него можно открыть меню.');return;}campaignEpoch++;if(dialog.open)dialog.close();screen='menu';clearMoments();render();window.scrollTo(0,0);}
async function enterCampaign(fresh=false){
 shownResult=null;
 if(campaignEntrance.active||busy)return;
 prepareBoard({entering:true});
 const fullscreenReady=fullscreen.enterForGame();
 if(fresh)lastAnnouncement=null;
 lastCourtOffer=null;
 campaignPaused=false;const epoch=++campaignEpoch;
 if(dialog.open)dialog.close();clearMoments();
 const player=fresh?PERSONAS[roster[0].persona].name:state.players[presentationPlayerId(state)].name;
 try{
  await campaignEntrance.play(()=>{
   if(fresh){forecast=false;if(!hasSaved||archiveCampaign())storage.remove(BACKUP);state=newGame({players:roster,airportMode:setupAirport});newsOverlay.reset();selected=0;persist();}
   screen='game';render();window.scrollTo(0,0);
   if(state.phase!=='airport'||!canControl(state))soundscape.play('campaign');
  },{fresh,player,round:fresh?1:state.round});
  // With reduced motion a restored modal can otherwise end up underneath
  // the document as it enters the browser's fullscreen layer.
  await fullscreenReady;
 }catch(error){console.warn('Campaign entrance unavailable.',error);toast('Не удалось открыть экран кампании. Вернитесь в меню и повторите.');return;}
 if(epoch!==campaignEpoch||screen!=='game')return;
 showPendingEvent();setTimeout(runBot,250);
}
// Preview a single swap. Browsing other flyers must not reshuffle the other seats.
function displayedRoster(){
 const choice=heroChoiceState(roster,activeSeat,{faction:selectedFaction,preview:previewPersona});
 return choice.pending?chooseHero(roster,activeSeat,choice.persona):roster;
}
function openSetupRoster(){modal('Участники',setupRosterContent(displayedRoster(),activeSeat),'За одним экраном','setup-roster-dialog');}
function refreshSetupRoster(){
 const panel=dialog.open&&dialog.querySelector('.setup-roster-dialog');
 if(!panel)return;
 // Keep the native dialog and its header in place when changing seats.
 const control=panel.contains(document.activeElement)?document.activeElement.dataset:null;
 panel.replaceChildren(panel.querySelector('.modal-top'));
 panel.insertAdjacentHTML('beforeend',setupRosterContent(displayedRoster(),activeSeat));
 if(control?.action){
  const replacement=[...panel.querySelectorAll('button[data-action]:enabled')].find(
   el=>Object.entries(control).every(([k,v])=>el.dataset[k]===v));
  replacement?.focus({preventScroll:true});
 }
}
function openHeroes(){modal('Личности кампании',heroesContent(),'История и характер','hero-library-dialog');}
function openDemo(){modal('Проверить механику',(isolatedTest?'<div class="demo-list">'+['court-visit','catherine_i','anna','witte','stolypin','kirov','trotsky','lawyer-deck','swan-deck','swan-blizzard','travel-deck','kolchak','milyukov','khrushchev','kerensky'].map(id=>'<button class="demo-button" data-action="scenario" data-scenario="'+id+'">'+(PERSONAS[id]?'Способность: '+PERSONAS[id].name:({'court-visit':'Судебная клетка: предложение обвинить','lawyer-deck':'Карты: Юрист','swan-deck':'Карты: Чёрный лебедь','swan-blizzard':'Карты: Метель','travel-deck':'Карты: Командировка'})[id])+'</button>').join('')+'</div>':'')+'<p>Эти короткие сценарии помогут проверить правила. Текущая партия сохранится, к ней можно будет вернуться.</p><div class="demo-list"><button class="demo-button" data-action="scenario" data-scenario="debate"><strong>Дебаты</strong><p>Колчак и Николай II. Выберите тайные стратегии и разыграйте 2% голосов.</p></button><button class="demo-button" data-action="scenario" data-scenario="infrastructure"><strong>Инфраструктура и перехват</strong><p>Шесть кандидатов, флаги штабов и отделения. Завершите кампанию в Ярославле третьим объектом или защитите свой город.</p></button><button class="demo-button" data-action="scenario" data-scenario="multiplayer"><strong>Партия на четверых</strong><p>Четыре кандидата на поле. Постройте штаб в Ярославле и передайте ход следующему игроку.</p></button><button class="demo-button" data-action="scenario" data-scenario="airport"><strong>Пересадка в аэропорту</strong><p>Фишка уже в аэропорту. Крутите колесо и следуйте подсказке.</p></button><button class="demo-button" data-action="scenario" data-scenario="yaroslavl"><strong>Штаб в Ярославле</strong><p>Город ваш. Проверьте, как 250 млн ₽ превращают 1% поддержки в 2% всего.</p></button><button class="demo-button" data-action="scenario" data-scenario="rent"><strong>Платёж сопернику</strong><p>Вы остановились в Ярославле со штабом другого кандидата: 500 млн ₽ переводятся напрямую.</p></button></div>','Сценарии','scenarios-dialog');}
function openHand(kind='view',target=null){
 soundscape.play('card');
 if(kind==='view')return openCampaignHand(state,dialog,modal,()=>soundscape.play('card'));
 if(kind==='swap'){modal('Замена карты «Юрист»',lawyerSwapContent(state),'','decision-dialog');return;}
 const suit=lawsuitPanel(state,target);
 if(suit)modal(suit.title,suit.body,'','lawsuit-dialog');
}
function openInfrastructure(mode=null,position=null,target=null,page=0){
 if(screen!=='game'||busy||!infrastructureTurn(state)||!canControl(state))return;
 lastInfrastructureDecision=state.decision;
 const body=infrastructurePanel(state,mode,position,target,page);
 const workshop=dialog.open&&dialog.querySelector('.dl-infra');
 soundscape.play('page');
 if(!workshop){
  modal('Инфраструктура',body,'','decision-dialog');
  return;
 }
 const next=document.createElement('template');
 next.innerHTML=body;
 const pane=workshop.querySelector('.dl-citypane');
 if(position!==null&&pane?.dataset.mode===mode){
  // Keep the focused row and its page in place while updating the preview.
  for(const row of pane.querySelectorAll('.dl-city')){
   const chosen=Number(row.dataset.position)===position&&(target===null||Number(row.dataset.target)===target);
   row.setAttribute('aria-pressed',String(chosen));
  }
  pane.querySelector('.dl-details').replaceChildren(...next.content.querySelector('.dl-details').childNodes);
  return;
 }
 const sameMode=pane?.dataset.mode===mode;
 workshop.replaceWith(next.content);
 syncFullscreenControls();
 dialog.querySelector(sameMode?'.dl-city':'.dl-mode[aria-pressed=true]')?.focus({preventScroll:true});
}
function openHQ(){const cities=CITIES.filter(c=>canHQ(state,c.position));modal('Где открыть штаб?',cities.length?cities.map(c=>'<button class="city-choice" data-action="buildHQ" data-position="'+c.position+'"><img class="city-choice-art" src="'+CITY_THUMBNAILS[c.position]+'" alt=""><span><strong>'+c.city+'</strong><small>'+cityVotes(state,c.position,state.current,'base')+'% → '+cityVotes(state,c.position,state.current,'headquarters')+'% поддержки</small></span><span class="cost">'+money(c.headquarters_cost_million_rub)+'</span></button>').join(''):'<p>Пока нет собственного города, в котором хватает средств на штаб.</p>','Инфраструктура');}
function showPendingAirport(){
 const player=state.players[state.current];
 const landed=state.phase==='ready'&&state.airportDice;
 if((!landed&&!player.airportPending)||!canControl(state))return false;
 const arrived=state.phase==='decision'&&state.decision?.kind==='end';
 if(!landed&&!arrived&&state.phase!=='airport')return false;
 const identity=campaignEpoch+':'+airportVisit();
 if(identity===lastAirportPrompt)return false;
 lastAirportPrompt=identity;
 if(arrived){
  soundscape.airport.prepare();
  modal('Пересадка',airportArrival(primary,state.airportMode,state),'Аэропорт','airport-reference airport-arrival');
 }
 else openAirport();
 focusAirportHeading();
 return true;
}
function focusAirportHeading(){
 const title=dialog.querySelector('.airport-direction>.modal-top h2,.airport-arrival-copy h2');
 title?.setAttribute('tabindex','-1');
 title?.focus({preventScroll:true});
}
function openAirport(infoOnly=false){
 if(!infoOnly&&state.phase==='ready'&&state.airportDice){
  showAirportWheel(false);
  void spin({type:'AIRPORT',value:state.lastExit.value,dice:state.airportDice},true);
  return;
 }
 if(infoOnly||state.phase!=='airport'||!canControl(state)){
  const exits=airportExits(state.airportMode);
  const routes=exits.filter(e=>e.district).map(e=>'<div><b>'+e.chance+'%</b>'+emblem(e.district)+'<span>'+e.district+'</span><small>'+CITY_BY_ID[e.city].city+'</small></div>').join('');
  modal('Аэропорт','<div class="airport-intro"></div><p>Клетки 06, 18, 30 и 42 — один аэропорт. Если остались шаги, идите дальше по номерам.</p><div class="air-odds">'+(routes?'<div class="route-grid">'+routes+'</div>':'')+routeKey(exits,state.players[state.current].persona==='lenin')+'</div><p>'+(state.airportMode==='political'?'В начале хода крутите колесо. После дебатов, выборов или замены карты бросьте кубики и продолжайте путь от своего выхода.':'В начале следующего хода крутите колесо. Если выпадет округ, пройдите столько шагов, сколько покажут кубики. В остальных секторах кубики не учитываются.')+'</p>','Маршруты кампании','airport-info-dialog');return;
 }
 showAirportWheel();
}
// Pausing invalidates pending UI work but does not start a new departure.
const airportVisit=()=>[state.network?.code||'local',state.current,state.round,state.serial,state.phase].join(':');
let airportClock,lastAnnouncement;
function updateAirportClock(){
 clearTimeout(airportClock);
 const clock=dialog.querySelector('.departures-clock');
 if(!clock||!dialog.open||wheelBusy||wheelValue)return;
 const now=new Date(),two=value=>String(value).padStart(2,'0');
 clock.textContent=two(now.getHours())+':'+two(now.getMinutes());
 airportClock=setTimeout(updateAirportClock,60010-now.getSeconds()*1000-now.getMilliseconds());
}
const quietWheel=()=>document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
function showAirportWheel(announce=true){
 wheelValue=null;
 wheelBusy=false;
 modal('Аэропорт',airportDirection(airportExits(state.airportMode),primary,state.players[state.current].persona==='lenin',state.round),state.airportMode==='political'?'Политическая рулетка':'Выбор направления','airport-dialog airport-reference airport-direction');
 const dial=dialog.querySelector('.wheel-wrap');
 if(state.phase==='airport'&&canControl(state)){
  dial.classList.add('can-spin');
  dial.title='Проведите по ободу, чтобы запустить колесо';
  bindAirportDrag(dial,{
   allowed:()=>dialog.open&&!wheelBusy&&!wheelValue&&!busy&&state.phase==='airport'&&canControl(state),
   reduced:quietWheel,
   launch:gesture=>{soundscape.unlock();void spin(null,false,gesture);}
  });
 }
 const speaker=dialog.querySelector('[data-action="airportSignal"]');
 if(!speaker)return;
 updateAirportClock();
 speaker.disabled=!soundscape.enabled||soundscape.settings.effectsVolume===0;
 if(speaker.disabled){
  speaker.title='Звуковые эффекты выключены';
  speaker.setAttribute('aria-label',speaker.title);
 }
 soundscape.airport.prepare();
 const visit=airportVisit();
 if(announce&&lastAnnouncement!==visit){
  lastAnnouncement=visit;
  soundscape.airport.play('signal');
 }
 focusAirportHeading();
}
async function spin(replay=null,restore=false,launch=null){
 if(wheelBusy||wheelValue||busy||replay===null&&(state.phase!=='airport'||!canControl(state)))return;
 const wheel=dialog.querySelector('.wheel-wrap');
 const button=dialog.querySelector('#wheel-action button');
 const output=dialog.querySelector('#wheel-outcome');
 const description=dialog.querySelector('#wheel-description');
 const note=dialog.querySelector('.airport-route-note');
 if(!wheel||!button||!output||!description||!note)return;
 wheelBusy=true;
 wheel.classList.remove('can-spin');
 wheel.removeAttribute('title');
 button.disabled=true;
 const epoch=campaignEpoch;
 try{
  let action=replay;
  if(!action&&state.network){
   const revision=state.network.revision;
   if(!await network.play({type:'AIRPORT'}))return;
   const event=network.snapshot?.event;
   if(event?.previousRevision===revision&&event.action?.type==='AIRPORT')action=event.action;
   else if(state.airportDice)action={type:'AIRPORT',value:state.lastExit.value,dice:state.airportDice};
  }else if(!action){
   action=randomAirportAction(Math.random,state.airportMode);
   state=withCampaignNews(state,reduce(state,action),action);
   persist();
  }
  const result=action?.value;
  if(epoch!==campaignEpoch||!dialog.open||!wheel.isConnected)return;
  const exit=airportExits(state.airportMode).find(e=>e.value===result);
  if(!exit){dialog.close();render();return;}
  const dice=exit.district?(state.airportDice||action.dice):null;
  const watching=!!replay&&(!restore||!canControl(state));
  lastAirportPrompt=epoch+':'+airportVisit();
  wheelValue=result;
  wheel.closest('.airport-navigation').classList.add('route-in-motion');
  wheel.classList.add('is-routing');
  output.textContent=state.airportMode==='political'?'Определяем событие…':'Выбираем направление…';
  const reduced=restore||quietWheel();
  clearTimeout(airportClock);
  if(!restore)soundscape.airport.play('takeoff');
  await spinAirportWheel(wheel,result,dice,reduced,{launch,onStart:plan=>soundscape.airport.spin(plan)});
  if(epoch!==campaignEpoch||!dialog.open||!wheel.isConnected)return;
  selected=state.players[state.current].position;
  render();
  wheel.closest('.airport-navigation').classList.replace('route-in-motion','route-result');
  wheel.closest('.airport-navigation').dataset.route=String(result);
  output.textContent=exit.name+' · '+exit.chance+'%';
  note.hidden=true;
  const player=state.players[state.current],lenin=player.persona==='lenin';
  const flight=dice?flightPlan(exit,dice,player.persona):null;
  description.textContent=exit.district?(flight?.route||'Первый шаг — '+CITY_BY_ID[exit.city].city+'.'):{
   5:lenin?'Клетка 24 · Ленин не пропускает ход.':'Клетка 24 · Пропуск следующего хода.',
   6:lenin?'Клетка 12 · В следующий ход выход бесплатный.':'Клетка 12 · Выкуп 250 млн ₽, дубль или 3 хода ожидания.',
   7:'Клетка 12 · Без обвинения и пропуска хода.',
   8:!watching?'Выберите клетку на поле. Её действие сработает сразу.':state.players[state.current].name+' выбирает клетку на поле.',
   9:'Тайный выбор стратегии. На кону до 2% голосов.',
   10:'Поддержка выросла на 1%.',
   11:lenin?'Клетка 24 · Ленин не пропускает ход.':'Клетка 24 · Пропуск следующего хода.',
   12:'Можно заменить одну свою карту «Юрист».'
  }[result];
  const label=result===9?'К дебатам':watching?'К полю':flight?.label||({8:'Выбрать клетку',12:'К картам'}[result]||'Продолжить');
  dialog.querySelector('#wheel-action').innerHTML=primary(label,'confirmRoute');
  revealAirportRoute(result);
  dialog.querySelector('[data-action="confirmRoute"]')?.focus({preventScroll:true});
  if(!reduced)soundscape.play('route');
 }catch(error){
  toast(error.message);
  if(wheel.isConnected){dialog.close();render();}
 }finally{
  wheelBusy=false;
  if(!wheelValue&&button.isConnected){
   button.disabled=false;
   wheel.classList.add('can-spin');
   wheel.querySelector('.flight-rotor').style.transform='';
  }
 }
}
async function animateMove(transition,after){
 revealMovementPhase();
 const label=$('.turn-actions [data-action="roll"]:disabled span');
 if(label)label.textContent='Фишка движется…';
 await animateJourney(transition,{before:state,after,onStep:()=>soundscape.play('step')});
}
async function commit(action,{remote=null}={}){
 if(busy)return false;
 if(state.network&&!remote)return network.play(action);
 const before=state,remoteEpoch=campaignEpoch;let next;try{next=remote?remote.game:withCampaignNews(before,reduce(state,action),action);}catch(e){toast(e.message);return false;}
 const dice=turnDice(action,next);
 busy=true;forecast=false;clearMoments();if(dice)soundscape.play(document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches?'diceLand':'roll');
 await presentTurn(next,{
  save:persist,
  animate:async()=>{
   // Debate dice are shown on the two strategy cards. Keep the current
   // stage intact until the atomic reveal and skip the board's dice overlay.
   if(action.type.startsWith('DEBATE_'))return;
   if(next.transition&&visualMotionAllowed())warmArt(publicArrivalArt(next));
   stagedDice=dice;
   stagedDicePurpose=dice?.length===1?'card':action.type==='JAIL_TRY'?'jail':'move';
   render();
   if(dice)await animateDice(dice,{play:cue=>soundscape.play(cue)});
   stagedDice=null;
   $('.dice-theatre')?.remove();
   if(next.transition&&action.type!=='AIRPORT')await animateMove(next.transition,next);
  },
  onError:error=>{console.warn('Turn animation failed; applying the saved result.',error);settleAnimations();},
  finish:value=>{if(remote&&remoteEpoch!==campaignEpoch)return;state=value;if(remote)state.network.connected=network.connected;busy=false;stagedDice=null;selected=state.players[state.current].position;render();}
 });
 if(remote&&remoteEpoch!==campaignEpoch)return false;
 if(boardExpanded&&before.decision?.kind==='debate'){boardExpanded=false;zoom=1;render();}
 if(action.type==='DEBATE_ROLL'){
  const reduced=quietWheel();
  if(!reduced)soundscape.play('roll');
  soundscape.play('diceLand',{delay:reduced?0:.45});
 }else if(action.type==='DEBATE_PICK')soundscape.play(state.decision.stage==='reveal'?'cardFlip':'card');
 try{if(state.decision?.kind!=='debate')visualFeedback(before,state,action);if(next.transition&&action.type!=='AIRPORT')celebrateArrival(next.transition.to,point(next.transition.to,next.transition.player,state));}catch(error){console.warn('Feedback effect unavailable.',error);}
 const court=state.phase!=='finished'?(remote?remote.event?.court:courtResult(before,state,action)):null;
 const newLawyer=state.phase==='finished'?null:receivedLawyerCard(before,state,action);
 if(court&&(state.network?[court.plaintiff.id,court.defendant.id].includes(viewerId(state)):(!court.plaintiff.bot||!court.defendant.bot)))modal('Решение суда',deckVerdictContent(state,court),'','deck-dialog deck-event-dialog folio-event-dialog');
 else if(newLawyer&&!dialog.open)modal('Новая карта «Юрист»',lawyerSwapResultContent(newLawyer),'','deck-dialog deck-event-dialog folio-event-dialog');
 else showPendingEvent();
 const moment=momentFor(before,state,action);if(moment&&!(moment.kind==='development'&&actionPlayerId(before)!==viewerId(before)))showMoment(moment);
 for(const {name,delay,gain} of actionSoundCues(before,state,action,{court,moment})){
  if(name==='turn'&&dialog.open&&dialog.querySelector('.flight-manifest'))continue;
  soundscape.play(name,{delay,gain});
 }
 if(['BUY','HQ','OFFICE'].includes(action.type)){const pos=action.position??state.players[before.current].position;floatIncome(point(pos,before.current,state),pos,cityVotes(state,pos)+'% поддержки');}
 if(state.phase==='finished'&&electionResult(state).won)soundscape.play('victory');
 return true;
}
function debatePaused(){return state.decision?.kind==='debate'&&debateView().help;}
async function runBot(){
 if(state.network)return;
 if(vkHidden||document.hidden||screen!=='game'||campaignPaused||debatePaused()||dialog.open||cardReview.open||botRunning||busy||!state.players[actionPlayerId(state)].bot||state.phase==='finished')return;botRunning=true;const epoch=campaignEpoch;let failed=false;
 try{
 for(let i=0;i<40&&state.players[actionPlayerId(state)].bot&&state.phase!=='finished';i++){
  // Keep the result readable even for players who disable motion.
  if(state.decision?.kind==='debate'){
   const ms={reveal:2100,tie:2600,result:3600}[state.decision.stage]||800;
   await new Promise(resolve=>setTimeout(resolve,ms));
  }else await delay(arrivalKind(state)?1150:650);
  if(vkHidden||document.hidden||screen!=='game'||campaignPaused||debatePaused()||dialog.open||cardReview.open||epoch!==campaignEpoch||!state.players[actionPlayerId(state)].bot||busy)break;
  const a=botTurnAction(state);if(!a)break;
  if(isolatedTest&&a.type==='JAIL_TRY')a.dice=rollDice();
  if(isolatedTest&&a.type==='ROLL'&&new URLSearchParams(location.search).get('jail')?.startsWith('bot-'))a.dice=[1,2];
  if(!await commit(a)){failed=true;break;}
  if(a.type==='AIRPORT'&&screen==='game'&&epoch===campaignEpoch&&!dialog.open&&!campaignPaused){
   showAirportWheel(false);
   const wheel=dialog.querySelector('.wheel-wrap');
   await spin(a);
   await delay(1200);
   if(wheel?.isConnected&&dialog.open&&epoch===campaignEpoch)dialog.close();
  }
 }
 }finally{botRunning=false;}
 if(screen==='game'&&!campaignPaused&&!dialog.open&&!cardReview.open&&!failed&&state.players[actionPlayerId(state)].bot&&state.phase!=='finished')setTimeout(runBot,400);
 else showPendingEvent();
}
function previewDestination(position){
 if(busy||network.pending||!canControl(state)||!canChooseAirportTile(state,position))return;
 airportPreview.set(state.decision,position);
 if(boardExpanded||zoom>1){boardExpanded=false;zoom=1;render();}
 else updateDestinationPreview(app,state,position);
}
const repeatedAirportClick=airportClickGuard();
async function handleClick(event){
 if(repeatedAirportClick(event)){event.preventDefault();return;}
 if(event.target.closest('[data-action="toggleFull"]')){fullscreen.toggle();return;}
 if(event.composedPath().some(node=>node.classList?.contains('office-host')))return;
 const b=event.target.closest('[data-action]'),a=b?.dataset.action;
 // The master switches unlock on enable. Muting must not open the audio device.
 // Resuming can consume the gesture by entering fullscreen.
 if(a!=='sound'&&a!=='settingsSound')soundscape.unlock({afterPaint:screen==='menu'&&!dialog.open&&a!=='resume'});
 if(campaignEntrance.active)return;
 if(wheelBusy)return;
 const crest=event.target.closest('[data-district]');if(crest){openDistrict(crest.dataset.district);return;}
 const tile=event.target.closest('[data-tile]');
 if(tile){
  if(busy)return;
  const position=Number(tile.dataset.tile);
  if(choosingDestination(state)&&canControl(state)){previewDestination(position);return;}
  selected=position;render();openCity();return;
 }
 if(event.target.closest('[data-airport]')){openAirport();return;}
 if(!b||b.disabled)return;
 if(a==='airportSignal'){soundscape.airport.play('signal');return;}
 if(a==='chooseLawyer'){
  const index=Number(b.dataset.index);
  if(busy||!canControl(state)||(index!==0&&index!==1))return;
  const sheet=b.closest('.dl-lawyer');
  if(sheet){
   const slot=b.getAttribute('aria-pressed')==='true'?'':String(index);
   for(const card of sheet.querySelectorAll('.dl-playing'))card.setAttribute('aria-pressed',String(card.dataset.index===slot));
   for(const confirm of sheet.querySelectorAll('[data-confirm-slot]')){
    confirm.hidden=confirm.dataset.confirmSlot!==slot;
    confirm.disabled=confirm.hidden||!slot;
   }
   soundscape.play('card');return;
  }
  if(state.decision?.kind!=='cardChoice'||state.decision.purpose!=='swap')return;
  if(swapPreview.get(state.decision)===index)swapPreview.delete(state.decision);
  else swapPreview.set(state.decision,index);
  soundscape.play('card');render();return;
 }
 if(a==='tryDebate'&&screen==='setup'&&!busy){tryDebate();return;}
 if(debateTrial&&(a==='debateMenu'||a==='debateContinue')){leaveDebateTrial();return;}
 if(a==='airportMode'||a==='chooseAirportMode'){
  const local=screen==='setup',room=network.snapshot;
  if(!local&&!(screen==='room'&&room&&!room.started&&room.you===room.host))return;
  if(a==='airportMode'){
   soundscape.play('page');
   modal('Рулетка аэропорта',airportModeContent(local?setupAirport:room.airportMode||'classic',!local),'Правила партии','airport-mode-panel');
  }else{
   const mode=b.dataset.mode==='political'?'political':'classic';
   if(local)setupAirport=mode;
   else if(mode!==(room.airportMode||'classic')){
    if(network.pending)return;
    if(!await network.command('airportMode',{airportMode:mode}))return;
    if(!b.isConnected||!dialog.open)return;
   }
   dialog.close();soundscape.play('click');render();
   app.querySelector('[data-action="airportMode"]')?.focus({preventScroll:true});
  }
  return;
 }
 if(a==='multiplayer'){await openRoom();return;}
 if(a==='roomWiFi'){
  modal('Игра по Wi-Fi','<p>Подключите телефон к той же сети и откройте один из адресов.</p>'+(roomServerInfo?.addresses||[]).map(address=>'<p>'+escape(address)+'</p>').join(''),'Игра с друзьями');return;
 }
 if(a==='roomHelp'){
  const help=dialog.querySelector('.salon-help'),roster=dialog.querySelector('.salon-roster');
  help.hidden=!help.hidden;roster.hidden=!help.hidden;
  b.setAttribute('aria-expanded',String(!help.hidden));b.textContent=help.hidden?'Как вернуться':'К игрокам';return;
 }
 if(a==='roomCreate'||a==='roomJoin'){
  const name=app.querySelector('#room-name')?.value||'Игрок',code=app.querySelector('#room-code')?.value.trim().toUpperCase();
  if(a==='roomJoin'&&!/^[A-Z2-9]{6}$/.test(code||'')){
   entryError('Введите 6 символов из A–Z и 2–9.',true);
   app.querySelector('#room-code')?.focus({preventScroll:true});return;
  }
  entryError();b.disabled=true;
  try{
   const request=a==='roomCreate'?network.create(name):network.join(code,name);
   // A saved code resumes the existing seat without emitting a new-entry event.
   if(network.active&&!network.entering&&!network.snapshot)render();
   await request;
  }finally{b.disabled=false;}
  return;
 }
 if(a==='roomReconnect'){
  b.disabled=true;b.setAttribute('aria-busy','true');
  try{await Promise.all([network.reconnect(),new Promise(resolve=>setTimeout(resolve,650))]);}
  finally{b.disabled=false;b.removeAttribute('aria-busy');}
  return;
 }
 if((a==='roomBallot'||a==='roomFlyer')&&screen==='room'&&network.snapshot&&!network.snapshot.started){
  const room=network.snapshot,preview=b.dataset.persona||room.members.find(m=>m.id===room.you).persona;
  roomBallot={code:room.code,faction:worldChoice(null,preview).faction,preview,returnId:b.id};
  soundscape.play('page');render({sheet:a==='roomFlyer'});return;
 }
 if(a==='roomBallotBack'&&roomBallot){
  const {returnId}=roomBallot;
  roomBallot=null;render();(document.getElementById(returnId)||app.querySelector('#swap'))?.focus({preventScroll:true});return;
 }
 if(a==='electRoomHero'&&roomBallot){
  const draft=roomBallot,persona=b.dataset.persona;
  if(!network.connected||network.pending||network.snapshot.members.some(m=>m.persona===persona))return;
  b.disabled=true;
  const applied=await network.command('hero',{persona});
  if(roomBallot===draft&&screen==='room'){
   if(applied){roomBallot=null;soundscape.play('card');}
   render();
  }
  return;
 }
 if(a==='roomReady'){const data=network.snapshot,ready=!data.members.find(m=>m.id===data.you).ready;if(ready)fullscreen.enterForGame();await network.command('ready',{ready});return;}
 if(a==='roomStart'){fullscreen.enterForGame();prepareBoard({entering:true});await network.command('start');return;}
 if(a==='roomInfo'){showRoomInfo();return;}
 if(a==='roomCopy'||a==='roomCode'){
  const code=network.snapshot.code,codeOnly=a==='roomCode',value=codeOnly?code:roomInvite();
  try{
   if(!vkPlatform||!await vkPlatform.copyInvite(value))await navigator.clipboard.writeText(value);
   if(dialog.open&&dialog.contains(b)&&dialog.querySelector('.salon-code')){
    const label=dialog.querySelector('.salon-code span');
    label.setAttribute('role','status');label.textContent=codeOnly?'Код скопирован':'Ссылка скопирована';
    clearTimeout(label.timer);label.timer=setTimeout(()=>label.textContent='Код комнаты',2400);
   }else toast(codeOnly?'Код комнаты скопирован.':network.snapshot?.members.length===6?
    'Ссылка для участников скопирована.':'Ссылка скопирована. Отправьте её друзьям.');
  }catch{modal('Приглашение','<p>Код комнаты <strong>'+escape(code)+'</strong></p>'+(codeOnly?'':'<p class="room-info-link">'+escape(value)+'</p>'),'Игра с друзьями');}
  return;
 }
 if(a==='roomBack'){
  if(busy){toast('Дождитесь завершения текущего действия.');return;}
  if(state.network||network.snapshot?.started||!network.connected){
   if(network.exitFinished())replaceRoomAddress(null);else network.stop();
   if(offlineCampaign){state=offlineCampaign.state;hasSaved=offlineCampaign.hasSaved;offlineCampaign=null;}
   newsOverlay.reset(state.news||[]);
  }
  else if(network.active){await network.leave();return;}
  openMenu();return;
 }
 if(state.network&&['new','resume','demo','scenario','restore','restorePrevious','startGame','worldBegin'].includes(a)){toast('Сначала выйдите в главное меню через меню сетевой партии.');return;}
 if(state.network&&ROOM_ACTIONS.has(a)&&(!canControl(state)||network.pending)){toast(!network.connected?'Восстанавливаем подключение…':'Дождитесь своего решения.');return;}
 if(['faction','previewHero','stepHero','openSheet','backSheet'].includes(a))soundscape.play('page');
 else if(['startGame','playerCount','selectSeat','seatRole','new','resume','close','settings'].includes(a))soundscape.play('click');
 if(a==='close'){if(!wheelBusy)closePanel(b.classList.contains('edition-done'));return;}
 if(a==='helpDesk'){
  const tab=b.closest('.edition-settings-shell')?.querySelector('[data-tab][aria-pressed=true]')?.dataset.tab;
  modal('Помощь',helpDesk(inVk),'Президент','first-turn');
  if(tab){const help=dialog.querySelector('.first-turn');help.classList.add('settings-help');help.dataset.tab=tab;}
  return;
 }
 if(a==='learn'){lesson=firstTurn();playLesson();return;}
 if(a==='lessonNext'){
  if(!lesson||lesson.step!==Number(b.dataset.step)||!dialog.open||!b.isConnected)return;
  if(lesson.step===3){
   lesson=null;
   if(screen==='prologue'){dialog.close();beginFromWorld();}
   else closePanel();
  }else{
   soundscape.play(['roll','coinCount','roll'][lesson.step]);
   lesson=advanceLesson(lesson);playLesson();
  }
  return;
 }
 if(a==='results'||a==='roundChart'){
  if(!busy&&screen==='game'&&state.phase==='finished'){shownResult=state;showResults(state,dialog,modal,a==='roundChart');}
  return;
 }
 if(a==='skipDice'){skipDice();return;}
 if(a==='resume'){await enterCampaign();return;}
 if(a==='previousCampaign'){
  const old=parseCampaign(storage.read(PREVIOUS));
  if(old)openSheet('Предыдущая кампания',archiveContent(old),'salon-archive');
  return;
 }
 if(a==='restorePrevious'){const old=parseCampaign(storage.read(PREVIOUS));if(!old)return;archiveCampaign();state=old;newsOverlay.reset(state.news||[]);selected=state.players[state.current].position;persist();dialog.close();screen='menu';render();return;}
 if(a==='launch'){openMenu();return;}
 if(a==='heroes'){openWorld(null,'dossiers');return;}
 if(a==='world'){openWorld(b.dataset.persona||null);return;}
 if(a==='worldBack'){returnFromWorld();return;}
 if(a==='worldBegin'){beginFromWorld(b.dataset.persona||null);return;}
 if(a==='worldTab'&&['world','prologue'].includes(screen)){if(!['premise','dossiers','chronicle'].includes(b.dataset.tab))return;worldView.tab=b.dataset.tab;screen='world';render();return;}
 if(a==='worldFaction'&&screen==='world'){Object.assign(worldView,worldChoice(b.dataset.faction,worldView.persona));render();return;}
 if(a==='worldHero'&&screen==='world'){const c=worldChoice(worldView.faction,b.dataset.persona);worldView.persona=c.persona;render();return;}
 if(a==='worldStep'&&screen==='world'){worldView.persona=worldStep(worldView.faction,worldView.persona,Number(b.dataset.direction));render();return;}
 if(a==='worldDetail'&&screen==='world'){if(['history','character','ability'].includes(b.dataset.detail))worldView.detail=b.dataset.detail;render();return;}
 if(a==='worldPage'&&screen==='world'){worldView.page=Number(b.dataset.page);render();return;}
 if(a==='setupRoster'&&screen==='setup'){openSetupRoster();return;}
 if(a==='heroHistory'&&Object.hasOwn(PERSONAS,b.dataset.persona)){openHistoryBook(b.dataset.persona);return;}
 if(a==='heroMeaning'&&PERSONAS[b.dataset.persona]){
  modal('О способности',heroMeaningDetails(b.dataset.persona),'','hero-meaning-dialog');
  return;
 }
 if(screen==='setup'||roomBallot){
  if(a==='openSheet'||a==='backSheet'){render({sheet:a==='openSheet'});return;}
  if(a==='faction'||a==='previewHero'||a==='stepHero'){
   const members=roomBallot?network.snapshot.members:roster;
   const seat=roomBallot?members.findIndex(m=>m.id===network.snapshot.you):activeSeat;
   const faction=a==='faction'||a==='stepHero'?b.dataset.faction:roomBallot?roomBallot.faction:selectedFaction;
   const choice=heroChoiceState(members,seat,{faction,preview:b.dataset.persona});
   if(roomBallot)Object.assign(roomBallot,{faction:choice.faction,preview:choice.persona});
   else{selectedFaction=choice.faction;previewPersona=choice.persona;}
   const direction=a==='stepHero'?(b.classList.contains('nom-prev')?-1:1):
    b.closest('.nom-factions')?(b.classList.contains('nom-next-faction')?1:-1):undefined;
   render({direction});return;
  }
 }
 if(a==='playerCount'&&screen==='setup'){
  roster=resizeRoster(displayedRoster(),Number(b.dataset.count));
  if(!roster[activeSeat])activeSeat=0;
  selectedFaction=null;previewPersona=null;
  render();refreshSetupRoster();return;
 }
 if(a==='selectSeat'&&screen==='setup'){
  const n=Number(b.dataset.seat);if(!roster[n])return;
  roster=displayedRoster();activeSeat=n;selectedFaction=null;previewPersona=null;
  if(dialog.open)dialog.close();render({sheet:false});return;
 }
 if(a==='seatRole'&&screen==='setup'){const n=Number(b.dataset.seat);if(roster[n]&&n>0)roster[n].bot=b.dataset.bot==='true';render();refreshSetupRoster();return;}

 if(a==='newsSettings'){if(busy){toast('Дождитесь завершения перемещения.');return;}if(event.target.closest('#campaign-news'))newsOverlay.dismiss();settingsOrigin=b.closest('.salon-journal')?'journal':'';openNewsSettings();return;}
 if(a==='newsDismiss'){newsOverlay.dismiss();return;}
 if(a==='newsCity'){if(busy){toast('Город можно открыть после перемещения фишки.');return;}selected=Number(b.dataset.position);newsOverlay.dismiss();render();openCity();return;}
 if(a==='newsOption'){const key=b.dataset.key;if(key==='format')newsSettings.format=b.dataset.value;else if(key==='duration')newsSettings.duration=Number(b.dataset.value);else if(key==='filter')newsSettings.filter=b.dataset.value;else if(['enabled','sound'].includes(key))newsSettings[key]=!newsSettings[key];newsSettings=newsPreferences(newsSettings);saveNewsSettings();return;}
 if(a==='newsPreview'){const full=newsSettings.format==='full';modal('Пример сводки',full?newsStoryCard(NEWS_SAMPLE,state,{preview:true}):newsCard(NEWS_SAMPLE,state,{preview:true}),'Предпросмотр · данные партии не меняются',(full?'world-news-preview-dialog':'news-compact-preview-dialog')+' settings-example');if(newsSettings.sound)soundscape.play('arrival',{gain:.35});return;}
 if(a==='settings'){
  settingsOrigin=b.closest('.table-menu-dialog')?'pause':b.closest('.salon-network')?'room':'';
  openSettings();return;
 }
 if(a==='settingsTab'){openSettings(b.dataset.tab);return;}
 if(a==='settingsForecast'){
  forecastEnabled=!forecastEnabled;
  storage.write(forecastPreference,forecastEnabled?'on':'off');
  b.setAttribute('aria-checked',String(forecastEnabled));
  forecast=false;
  if(screen==='game'&&!busy&&state.phase==='ready')render();
  return;
 }
 if(a==='chipStyle'){
  const style=b.dataset.style;
  if(!['cameo','mint'].includes(style)||getChipStyle()===style)return;
  setChipStyle(style);
  storage.write(chipPreference,style);
  for(const option of dialog.querySelectorAll('[data-action="chipStyle"]'))
   option.setAttribute('aria-pressed',String(option.dataset.style===style));
  return;
 }
 if(a==='musicStep'){
  if(!soundscape.enabled)return;
  if(!await soundscape.unlock())return;
  const count=CAMPAIGN_PLAYLIST.length;
  await soundscape.selectMusic((soundscape.musicIndex+Number(b.dataset.direction)+count)%count);
  refreshAudioSettings();return;
 }
 if(a==='settingsSound'){await soundscape.toggle();render();refreshAudioSettings();return;}
 if(a==='settingsEffects'){
  soundscape.setEffectsVolume(soundscape.settings.effectsVolume>0?0:lastEffectsVolume);
  const input=dialog.querySelector('#effects-volume'),percent=Math.round(soundscape.settings.effectsVolume*100);
  if(input){input.value=String(percent);input.style.setProperty('--level',percent+'%');}
  const output=dialog.querySelector('#effects-volume-value');if(output)output.textContent=percent+'%';
  refreshAudioSettings();return;
 }
 if(a==='settingsMusic'){soundscape.setMusicEnabled(!soundscape.settings.musicEnabled);await soundscape.unlock();refreshAudioSettings();return;}
 if(a==='musicSelect'){if(!soundscape.enabled)await soundscape.toggle();await soundscape.unlock();await soundscape.selectMusic(Number(b.dataset.track));soundscape.setMusicEnabled(true);refreshAudioSettings();return;}
 if(a==='previewMusic'){
  if(soundscape.enabled&&soundscape.musicState==='playing'){soundscape.setMusicEnabled(false);refreshAudioSettings();return;}
  if(!soundscape.enabled)return;
  soundscape.setMusicEnabled(true);await soundscape.unlock();refreshAudioSettings();return;
 }
 if(a==='previewSound'||a==='settingsCuePlay'){
  const cue=settingsEffect(a==='previewSound'?b.dataset.cue:dialog.querySelector('[data-setting-effect]')?.value);
  if(!cue)return;
  await soundscape.unlock();soundscape.preview(cue[0]);
  const note=$('#audio-muted-note');
  if(note){
   clearTimeout(effectTimer);
   note.textContent=cue[1];
   effectTimer=setTimeout(()=>{if(note.isConnected)note.textContent=effectHint(soundscape.enabled,soundscape.settings.effectsVolume)||'Проверить звук';},1500);
  }
  return;
 }
 if(a==='settingsMotion'){
  const reduced=document.body.classList.toggle('reduce-motion');storage.write('president.motion.v1',reduced?'reduced':'full');
  if(reduced){settleAnimations();settleDice();clearVisualEffects();}
  b.setAttribute('aria-pressed',String(reduced));return;
 }
 if(a==='settingsMotionPreview'){animateMotionPreview(dialog,document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches);return;}
 if(a==='sound'){const enabled=await soundscape.toggle();if(!busy)render();toast(enabled?'Звуки кампании включены':'Звуки кампании выключены');return;}
 if(a==='focusTurn'){$('.order')?.scrollIntoView({block:'start',behavior:document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return;}
 if(a==='forecast'){if(!forecastEnabled||state.phase!=='ready'||state.airportDice||busy)return;forecast=!forecast;render();soundscape.play('click');return;}
 if(a==='forecastSum'||a==='forecastStep'){const sum=Number(b.dataset.sum);if(!forecastEnabled||!forecast||sum===forecastSum||!Number.isInteger(sum)||sum<2||sum>12)return;forecastSum=sum;render();soundscape.play('click');return;}
 if(!['roll','jailTry','spin'].includes(a))soundscape.play('click');
 if(a==='menu'||a==='debateMenu'){if(state.decision?.kind!=='debate'||!debateView().handoff)openPause();return;}
 if(a==='debateHelp'&&state.decision?.kind==='debate'){toggleDebateHelp();return;}
 if(a==='cities'){openCities();return;}
 if(a==='atlasGuide'&&dialog.querySelector('.collection-atlas-dialog')){
  openDistrict(atlasView.district,true);return;
 }
 if(a==='atlasDistrict'&&dialog.querySelector('.collection-atlas-dialog')){
  const direction=Number(b.dataset.direction);
  if(direction!==1&&direction!==-1)return;
  atlasView=stepAtlasDistrict(atlasView,direction);
  refreshAtlas({focus:`[data-action="atlasDistrict"][data-direction="${direction}"]`});return;
 }
 if(a==='atlasPage'&&dialog.querySelector('.collection-atlas-dialog')){
  const direction=Number(b.dataset.direction),pages=Math.ceil(atlasCities(atlasView).length/3);
  if(pages>1&&(direction===1||direction===-1)){atlasView.page=(atlasView.page+direction+pages)%pages;refreshAtlas({detail:false,focus:`[data-action="atlasPage"][data-direction="${direction}"]`});}
  return;
 }
 if(a==='atlasCity'&&dialog.querySelector('.collection-atlas-dialog')){
  const position=Number(b.dataset.position);
  atlasView=selectAtlasCity(atlasView,position);
  refreshAtlas({focus:`[data-action="atlasCity"][data-position="${atlasView.position}"]`});return;
 }
 if(a==='atlasLevel'&&dialog.querySelector('.collection-atlas-dialog')){
  if(Number(b.dataset.position)!==atlasView.position||!Object.hasOwn(CITY_BY_ID[atlasView.position].levels,b.dataset.level))return;
  atlasView.level=b.dataset.level;
  refreshAtlas({nav:false,focus:`[data-action="atlasLevel"][data-level="${atlasView.level}"]`});return;
 }
 if(a==='atlasHistory'&&dialog.querySelector('.collection-atlas-dialog')){
  atlasView.history=!atlasView.history;
  refreshAtlas({nav:false,focus:atlasView.history?'.atlas-history button':'.atlas-history-trigger'});return;
 }
 if(a==='atlasSearchFocus'&&dialog.querySelector('.collection-atlas-dialog')){
  dialog.querySelector('[data-atlas-search]')?.focus({preventScroll:true});return;
 }
 if(a==='miniatures'){openMiniatures();return;}
 if(a==='rules'){openRules(ruleView.chapter,ruleView.page,ruleView.hero,ruleView.step);return;}
 if(a==='ruleSearch'){
  const panel=dialog.querySelector('.rb-search-panel');
  if(!panel.hidden){closeRuleSearch(panel);return;}
  panel.hidden=false;dialog.querySelector('.rb-search-trigger').setAttribute('aria-expanded','true');
  panel.querySelector('input').focus();return;
 }
 if(a==='ruleChapter'){openRules(b.dataset.chapter,Number(b.dataset.rulePage)||0,Number(b.dataset.heroIndex)||0);return;}
 if(a==='ruleAdvance'){advanceRules(Number(b.dataset.direction));return;}
 if(a==='ruleHero'){openRules(ruleView.chapter,ruleView.page,Number(b.dataset.heroIndex)||0);return;}
 if(a==='log'||a==='fullLog'){
  const viaNews=!!event.target.closest('#campaign-news');
  if(viaNews)newsOverlay.dismiss();
  openJournal(viaNews);return;
 }
 if(a==='journalTab'){openJournal(b.dataset.tab==='news');return;}
 if(a==='salonPage'){layoutPages(b.closest('.salon-sheet'),Number(b.dataset.step));return;}
 if(a==='cards'){openHand();return;}
 if(a==='decks'||a==='deckHome'){soundscape.play('shuffle');openDecks();return;}
 if(a==='deckClear'){
  openDecks({filter:'',selected:null,side:'face'});return;
 }
 if(a==='deckKind'||a==='deckSearchOpen'){
  const kind=b.dataset.deck||'all';
  if(kind!=='all'&&!Object.hasOwn(DECK_NAMES,kind))return;
  soundscape.play('page');openDecks({kind,selected:null,filter:b.closest('.folio-library-tabs')?deckView.filter:'',side:'face'});
  if(a==='deckSearchOpen')dialog.querySelector('[data-deck-search]')?.focus();
  return;
 }
 if(a==='reviewSwan'){
  const selected=matchingDeckCards('swan','').find(item=>item.card.id===b.dataset.card);
  if(selected){soundscape.play('cardFlip');openDecks({kind:'swan',filter:'',selected,side:'face'});}
  return;
 }
 if(a==='deckCard'){
  const selected=matchingDeckCards(deckView.kind,deckView.filter).find(item=>item.key===b.dataset.deck&&item.card.id===b.dataset.card);
  if(selected){soundscape.play('cardFlip');openDecks({selected,side:'face'});}
  return;
 }
 if(a==='deckFlip'&&deckView.selected){soundscape.play('cardFlip');openDecks({side:deckView.side==='back'?'face':'back'});return;}
 if(a==='deckStep'&&deckView.selected){
  const list=matchingDeckCards(deckView.kind,deckView.filter),i=list.findIndex(item=>item.key===deckView.selected.key&&item.card.id===deckView.selected.card.id);
  const next=list[i+Number(b.dataset.direction)];
  if(i>=0&&next){soundscape.play('page');openDecks({selected:next,side:'face'});}
  return;
 }
 if(a==='deckBackToList'){openDecks({selected:null,side:'face'});return;}
 if(a==='reviewCard'){
  if(screen==='game'&&!busy&&!cardReview.open){
   soundscape.play('page');cardReview.show(state);syncNews();
  }
  return;
 }
 if(a==='eventCard'){openEvent();return;}
 if(a==='overview'){openOverview();return;}
 if(a==='office'||a==='holdings'){
  if(screen!=='game'||cardReview.open)return;
  if(busy){toast('Дождитесь завершения перемещения.');return;}
  campaignPaused=false;
  office.open(a==='office'?'scene':'map');
  return;
 }
 if(a==='details'){openCity();return;}
 if(a==='courtHelp'&&state.phase==='jailed'){
  modal('Судебное следствие',courtHelp(state),'Клетка 12','court-help-dialog');return;
 }
 if(a==='cityDetails'){
  if(b.closest('.atlas-guide')){
   openCities(Number(b.dataset.position));
   dialog.querySelector('.atlas-town[aria-pressed="true"]')?.focus({preventScroll:true});
   return;
  }
  selected=Number(b.dataset.position);render();openCity();return;
 }
 if(a==='cityLevel'){
  const position=Number(b.dataset.position),level=b.dataset.level,c=CITY_BY_ID[position],panel=dialog.querySelector('.cl-plan');
  if(position!==selected||!c||!Object.hasOwn(c.levels,level)||!panel)return;
  const scrollTop=dialog.scrollTop,template=document.createElement('template');
  template.innerHTML=cityDetails(state,position,{interactive:screen==='game'&&!busy&&!botRunning&&canControl(state),atlas:screen!=='game',previewLevel:level});
  panel.replaceWith(template.content.querySelector('.cl-plan'));
  dialog.querySelector(`[data-action="cityLevel"][data-level="${level}"]`)?.focus({preventScroll:true});
  dialog.scrollTop=scrollTop;
  return;
 }
 if(a==='candidate'){openCandidate(Number(b.dataset.player));return;}
 if(a==='airportInfo'){openAirport(true);return;}
 if(a==='expandBoard'&&screen==='game'){
  if(dialog.open){campaignPaused=false;dialog.close();}
  setBoardExpanded(!boardExpanded);return;
 }
 if(a==='zoomReset'){setBoardZoom(1);return;}
 if(a==='new'){if(busy){toast('Дождитесь завершения хода соперника.');return;}newPersona=state.players[0].persona;newMode=state.mode;openNew();return;}
 if(a==='persona'){newPersona=b.dataset.persona;openNew();return;}
 if(isolatedTest&&a==='demo'){if(busy||botRunning){toast('Дождитесь завершения хода.');return;}openDemo();return;}
 if(a==='zoomIn'||a==='zoomOut'){setBoardZoom(Math.max(1,Math.min(2.5,zoom+(a==='zoomIn'?.5:-.5))));return;}
 if(a==='airport'){openAirport();return;}
 if(a==='airportStep'&&choosingDestination(state)){
  const positions=Object.values(TILE_BY_ID).map(t=>t.n);
  const index=positions.indexOf(airportPreview.get(state.decision));
  const step=Number(b.dataset.step);
  const start=index<0&&step<0?0:index;
  previewDestination(positions[(start+step+positions.length)%positions.length]);
  return;
 }
 if(a==='spin'){await spin();return;}
 if(a==='confirmRoute'){
  if(state.airportDice&&canControl(state)&&!network.pending&&!busy){
   dialog.close();
   await commit({type:'AIRPORT_MOVE'});
   runBot();showPendingEvent();return;
  }
  if(choosingDestination(state)&&canControl(state)){boardExpanded=false;zoom=1;}
  dialog.close();render();return;
 }
 if(a==='startGame'&&screen==='setup'){
  const players=displayedRoster();
  if(players[activeSeat].persona!==b.dataset.persona)return;
  roster=players;
  await enterCampaign(true);return;
 }
 if(busy||botRunning){toast('Дождитесь завершения хода.');return;}
 
 if(isolatedTest&&a==='scenario'){lastAnnouncement=null;lastCourtOffer=null;campaignPaused=false;campaignEpoch++;forecast=false;clearMoments();if(!state.scenario)storage.write(BACKUP,JSON.stringify(state));screen='game';state=scenario(b.dataset.scenario,{human:state.players[0].persona,mode:'manual'});newsOverlay.reset();selected=state.players[0].position;dialog.close();persist();render();if(state.phase==='airport')openAirport();else showPendingEvent();return;}
 if(a==='restore'){forecast=false;clearMoments();const old=parseCampaign(storage.read(BACKUP));if(!old){toast('Резервная партия недоступна. Текущий сценарий сохранён.');return;}campaignPaused=false;campaignEpoch++;if(dialog.open)dialog.close();state=old;newsOverlay.reset(state.news||[]);selected=state.players[state.current].position;persist();render();showPendingEvent();runBot();return;}
 if(!canControl(state)){toast(state.network&&!network.connected?'Восстанавливаем подключение.':'Сейчас решение принимает другой участник.');return;}
 if(a==='hqSelect'){openHQ();return;}
 if(a==='infraOpen'||a==='infraMode'){openInfrastructure(b.dataset.mode);return;}
 if(a==='infraPage'){openInfrastructure(b.dataset.mode,null,null,Number(b.dataset.page));return;}
 if(a==='infraTarget'){openInfrastructure(b.dataset.mode,Number(b.dataset.position),b.dataset.target!==undefined?Number(b.dataset.target):null);return;}
 if(a==='courtAccuse'){if(state.phase==='decision'&&state.decision?.kind==='courtAccusation')openHand('sue',state.decision.target);return;}
 if(a==='sue'){openHand('sue');return;}
 if(a==='swanPass'){
  const offer=transferContent(state);
  if(offer)modal('Кому передать событие?',offer,'Способность Милюкова','deck-dialog deck-event-dialog folio-event-dialog');
  return;
 }
 if(a==='sueTarget'){openHand('sue',Number(b.dataset.target));return;}
 if(a==='swap'){openHand('swap');return;}
 let action;
 if(a.startsWith('debate')&&state.decision?.kind==='debate'){
  const view=debateView();
  if(view.help||network.pending)return;
  if(a==='debateHandoff'){view.handoff=false;view.enableAt=null;render();return;}
  if(view.handoff)return;
  if(a==='debateSelect'){
   view.choice=b.dataset.strategy;
   for(const option of app.querySelectorAll('[data-action="debateSelect"]'))option.setAttribute('aria-pressed',String(option===b));
   soundscape.play('card');return;
  }
  if(a==='debateTarget')action={type:'DEBATE_TARGET',target:Number(b.dataset.target)};
  if(a==='debateConfirm')action={type:'DEBATE_PICK',strategy:view.choice};
  if(a==='debateRoll')action=state.network?{type:'DEBATE_ROLL'}:{type:'DEBATE_ROLL',dice:rollDice()};
  if(a==='debateContinue')action={type:'DEBATE_CONTINUE'};
 }
 if(a==='airportChoose'){
  const position=airportPreview.get(state.decision);
  if(network.pending||!canChooseAirportTile(state,position)||position!==Number(b.dataset.position))return;
  action={type:'AIRPORT_CHOOSE',position};
 }
 if(a==='kolchakDouble'||a==='kolchakNormal')action={type:'KOLCHAK_MOVE',double:a==='kolchakDouble'};
 if(a==='courtDecline')action={type:'COURT_RESPONSE',accept:false};
 if(a==='reactionNo')action={type:'KERENSKY_RESPONSE',accept:false};
 if(a==='swanTarget')action={type:'SWAN_PASS',target:Number(b.dataset.target)};
 if(a==='airportMove'&&state.airportDice)action={type:'AIRPORT_MOVE'};
 if(a==='roll'&&!state.airportDice)action={type:'ROLL',dice:rollDice()};
 if(a==='buy')action={type:'BUY'};
 if(a==='end')action={type:'END_TURN'};
 if(a==='infraPlace')action={type:'INFRA_PLACE',position:Number(b.dataset.position)};
 if(a==='infraRemove')action={type:'INFRA_REMOVE',position:Number(b.dataset.position),target:Number(b.dataset.target)};
 if(a==='buildHQ')action={type:'HQ',position:Number(b.dataset.position)};
 if(a==='buildOffice')action={type:'OFFICE',position:Number(b.dataset.position)};
 if(a==='travel')action={type:'TRAVEL'};
 if(a==='cardChoice'&&b.dataset.openSwan){
  const d=state.decision;
  if(openingSwanCheck||d?.kind!=='swan'||!isDieCard(d.card))return;
  const check={actor:actionPlayerId(state),epoch:campaignEpoch,id:d.card.id,effect:d.card.effect};
  openingSwanCheck=check;
  if(dialog.open)dialog.close();
  let opened=false;
  try{opened=await commit({type:'SWAN',accept:true});}
  finally{openingSwanCheck=null;}
  if(!opened||!sameSwanCheck(check)||screen!=='game'||campaignPaused||!canControl(state)||
     !cardChoice(state).some(o=>o.value===b.dataset.value&&!o.disabled)){
   showPendingEvent();return;
  }
 }
 if(a==='cardChoice')action={type:'CARD_CHOICE',value:b.dataset.value};
 if(a==='swanSettle')action={type:'SWAN_SETTLE',index:Number(b.dataset.index)};
 if(a==='swanYes'||a==='swanNo')action={type:'SWAN',accept:a==='swanYes'};
 if(a==='swapCard')action={type:state.decision?.kind==='politicalSwap'?'POLITICAL_SWAP':'LAW_SWAP',index:Number(b.dataset.index)};
 if(a==='politicalPass')action={type:'POLITICAL_SWAP',index:-1};
 if(a==='sueCard')action=state.decision?.kind==='courtAccusation'?{type:'COURT_RESPONSE',accept:true,index:Number(b.dataset.index)}:state.decision?.kind==='reaction'?{type:'KERENSKY_RESPONSE',accept:true,index:Number(b.dataset.index)}:{type:'LAW_SUE',index:Number(b.dataset.index),target:Number(b.dataset.target)};
 if(a==='leninContinue')action={type:'LENIN_CONTINUE'};
 if(a==='jailPay')action={type:'JAIL_PAY'};
 if(a==='jailTry')action={type:'JAIL_TRY',dice:rollDice()};
 if(a==='jailWait')action={type:'JAIL_WAIT'};
 if(!action)return;
 const cityCommand=b.dataset.cityCommand==='true',cityPosition=Number(b.dataset.position);
 if(dialog.open)dialog.close();const applied=await commit(action);
 if(cityCommand&&applied&&state.phase!=='finished'){selected=cityPosition;if(!infrastructureTurn(state))openCity();}
 if(a==='swanSettle'&&applied&&state.phase!=='finished')openHand();
 runBot();
 showPendingEvent();
}
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!dialog.open&&screen==='game'&&state.decision?.kind==='debate'&&debateView().help){
  event.preventDefault();toggleDebateHelp();
 }
});
installNominationInput(app,dialog);
app.addEventListener('click',handleClick);dialog.addEventListener('click',handleClick);newsOverlay.host.addEventListener('click',handleClick);
app.addEventListener('input',event=>{
 if(event.target.id==='room-name')roomNameDraft=event.target.value;
 if(event.target.id==='room-code'){roomCodeDraft=event.target.value;entryError();}
});
app.addEventListener('paste',event=>{
 if(event.target.id!=='room-code'||!event.clipboardData)return;
 const text=event.clipboardData.getData('text/plain'),code=pastedRoomCode(text);
 if(!code&&text.length<=6)return;
 event.preventDefault();
 if(!code){entryError('Проверьте код или ссылку на комнату.',true);return;}
 event.target.value=code;
 event.target.dispatchEvent(new Event('input',{bubbles:true}));
});
app.addEventListener('keydown',event=>{
 if(event.key!=='Enter'||event.isComposing)return;
 if(event.target.id==='room-name')app.querySelector('#room-code')?.focus();
 if(event.target.id==='room-code')app.querySelector('[data-action="roomJoin"]')?.click();
});
new MutationObserver(syncNews).observe(dialog,{attributes:true,attributeFilter:['open']});
dialog.addEventListener('change',e=>{if(e.target.matches('[data-rule-select]'))openRules(e.target.value);});
dialog.addEventListener('input',e=>{
 if(!e.target.matches('[data-deck-search]'))return;
 deckView.filter=e.target.value;
 const results=dialog.querySelector('.folio-index-results');
 if(results){results.innerHTML=searchDeckCollection(deckView.kind,deckView.filter);results.scrollTop=0;}
});
dialog.addEventListener('keydown',event=>{
 if(event.key!=='Enter'||event.isComposing||!event.target.matches('[data-deck-search]'))return;
 event.preventDefault();
 dialog.querySelector('.folio-index-results button:not([hidden]):enabled')?.focus({preventScroll:true});
});
dialog.addEventListener('input',event=>{
 if(!event.target.matches('[data-atlas-search]'))return;
 atlasView.query=event.target.value;
 atlasView.page=0;
 refreshAtlas({detail:false});
});
dialog.addEventListener('keydown',event=>{
 if(event.key==='Enter'&&event.target.matches('[data-atlas-search]')){
  const option=dialog.querySelector('[data-action="atlasCity"]');
  if(option){event.preventDefault();option.click();}
 }
});
dialog.addEventListener('input',e=>{if(e.target.matches('[data-rule-search]'))dialog.querySelector('.rb-search-results').innerHTML=ruleSearchMarkup(e.target.value);});
dialog.addEventListener('keydown',e=>{
 if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
 if(!dialog.querySelector('.folio-reading')||e.target.matches('input, textarea,select')||e.altKey||e.ctrlKey||e.metaKey)return;
 const step=dialog.querySelector('[data-action="deckStep"][data-direction="'+(e.key==='ArrowLeft'?-1:1)+'"]');
 if(step&&!step.disabled){e.preventDefault();step.click();}
});
dialog.addEventListener('keydown',e=>{
 const search=dialog.querySelector('.rb-search-panel:not([hidden])');if(search&&e.key==='Escape'){e.preventDefault();e.stopPropagation();closeRuleSearch(search);return;}
 if(search)return;
 if(!dialog.querySelector('.visual-rulebook')||e.target.matches('select,input,textarea')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advanceRules(e.key==='ArrowLeft'?-1:1);}
});
dialog.addEventListener('change',e=>{
 if(e.target.name==='news-filter'){newsSettings.filter=e.target.value;saveNewsSettings();}
 if(e.target.matches('[data-setting-effect]'))refreshAudioSettings();
});
document.addEventListener('keydown',e=>{if(!e.defaultPrevented&&e.key==='Escape'&&['world','prologue'].includes(screen)&&!dialog.open){e.preventDefault();if(screen==='prologue')openMenu();else returnFromWorld();}});
app.addEventListener('keydown',e=>{if(e.key==='Escape'&&boardExpanded&&!dialog.open){e.preventDefault();setBoardExpanded(false);}});
app.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest('[data-tile],[data-airport],[data-district],g.pawn')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
dialog.addEventListener('change',e=>{if(e.target.id==='bot-mode')newMode=e.target.checked?'bot':'manual';});
dialog.addEventListener('input',event=>{
 const input=event.target;if(!['effects-volume','music-volume'].includes(input.id))return;
 const value=Number(input.value)/100;
 if(input.id==='effects-volume')soundscape.setEffectsVolume(value);else soundscape.setMusicVolume(value);
 const percent=Math.round(value*100)+'%';
 input.style.setProperty('--level',percent);
 const output=dialog.querySelector('#'+input.id+'-value');if(output)output.textContent=percent;
 refreshAudioSettings();
});
dialog.addEventListener('cancel',e=>{e.preventDefault();if(!wheelBusy)closePanel();});
// Reading a city, card or reference pauses computer decisions until the window closes.
dialog.addEventListener('close',()=>{
 if(!dialog.open&&dialogLauncher){
  const launcher=dialogLauncher;dialogLauncher=null;
  if(screen===launcher.screen&&(document.activeElement===document.body||dialog.contains(document.activeElement))){
   const replacement=[...app.querySelectorAll('button[data-action]:enabled')].find(
    el=>Object.entries(launcher.data).every(([k,v])=>el.dataset[k]===v)&&el.getClientRects().length);
   replacement?.focus({preventScroll:true});
  }
 }
 if(!dialog.open||!dialog.querySelector('.lesson-page'))lesson=null;
 // A modal replaced in the same frame can already have a new open event.
 if(!dialog.open||!dialog.querySelector('.airport-direction')){
  clearTimeout(airportClock);soundscape.airport.stop();
 }
 setTimeout(()=>{showPendingEvent();runBot();},200);
});
if(isolatedTest){
 const demo=new URLSearchParams(location.search).get('scene');
 if(demo==='deals'||demo==='deal-inbox'){
  // The local art preview holds all 24 cities below the two-player vote target.
  const preview=demo==='deals'&&launchUrl.searchParams.has('panoramas');
  const seats=preview?['kolchak','nicholas']:['kolchak','nicholas','lenin'];
  const start=newGame({players:seats.map(persona=>({persona,bot:false}))});
  start.round=22;
  Object.assign(start.players[0],{cash:14400,position:0});
  start.regions={
   1:{owner:0,level:'base',rentCollected:0},
   19:{owner:0,level:'headquarters',rentCollected:500},
   45:{owner:0,level:'headquarters',rentCollected:1200}
  };
  if(preview){
   start.players[0].cash=2750;
   start.regions=Object.fromEntries(Object.keys(CITY_BY_ID).map(id=>[id,{owner:0,level:'base',rentCollected:500}]));
  }
  state=start;
  if(demo==='deal-inbox'){
   state=reduce(state,{type:'CITY_OFFER',position:19,buyer:1,price:450});
   state=reduce(state,{type:'CITY_OFFER',position:45,buyer:1,price:1700});
   state=reduce(reduce(state,{type:'ROLL',dice:[3,4]}),{type:'END_TURN'});
  }
  screen='game';selected=state.players[state.current].position;
 }
 if(demo==='cabinet'||demo==='cabinet-start'){
  const start=newGame({players:['kolchak','nicholas'].map(persona=>({persona,bot:false}))});
  const hold=(owner,level,positions)=>{
   for(const position of positions)start.regions[position]={owner,level,rentCollected:0};
  };
  if(demo==='cabinet-start'){
   start.round=3;
   Object.assign(start.players[0],{cash:1500,position:19});
   hold(0,'base',[19]);
   state=start;
  }else{
   start.round=28;
   Object.assign(start.players[0],{cash:2000,position:45});
   Object.assign(start.players[1],{cash:3450,position:21});
   hold(0,'base',[3,13,35,23]);hold(0,'headquarters',[9,31,45,43]);hold(0,'regional_office',[15,11]);
   hold(1,'base',[7,27,17,5]);hold(1,'headquarters',[19,41,33]);hold(1,'regional_office',[21,39,29]);
   start.players[0].bonusVotes=46-getVotes(start,0);
   start.players[1].bonusVotes=38-getVotes(start,1);
   state=reduce(start,{type:'ROLL',dice:[1,1]});
  }
  screen='game';selected=state.players[0].position;
 }
 if(demo==='flexibility'){
  const start=newGame({players:['lenin','nicholas','kirov','stolypin'].map((persona,i)=>({persona,bot:i!==0}))});
  start.players[0].position=19;
  start.decks.travel=[...start.decks.travel.filter(id=>id!=='flexibility'),'flexibility'];
  state=reduce(reduce(start,{type:'ROLL',dice:[1,2]}),{type:'TRAVEL'});
  screen='game';selected=state.players[0].position;
 }
 if(demo==='hotline'){
  const start=newGame({players:['stolypin','nicholas','lenin','stalin'].map((persona,i)=>({persona,bot:i!==0}))});
  start.players[0].position=35;
  start.decks.swan=[...start.decks.swan.filter(id=>id!=='hotline'),'hotline'];
  state=reduce(start,{type:'ROLL',dice:[4,1]});screen='game';selected=40;
 }
 if(demo==='debate')storage.write(BACKUP,JSON.stringify(state));
 if(['debate','court-visit','catherine_i','anna','witte','stolypin','kirov','trotsky','lawyer-deck','swan-deck','swan-blizzard','travel-deck','milyukov','kerensky','khrushchev','kolchak','airport','multiplayer','infrastructure'].includes(demo)){state=scenario(demo);screen='game';selected=state.players[0].position;}
}
if(isolatedTest){const wp=new URLSearchParams(location.search).get('world');if(wp==='prologue'){screen='prologue';worldOnboarding=true;worldView.origin='setup';}else if(wp&&PERSONAS[wp]){screen='world';Object.assign(worldView,worldChoice(null,wp),{tab:'dossiers'});}}
if(isolatedTest){
 const courtDemo=new URLSearchParams(location.search).get('court');
 if(['visit','bot','computer-visit'].includes(courtDemo)){
  state=scenario('court-visit');
  if(courtDemo==='bot'){state.players.forEach(p=>p.bot=p.id!==0);state.mode='bot';state.players[0].hand=['false-votes','false-votes'];}
  if(courtDemo==='computer-visit'){
   state=newGame({players:[{persona:'catherine',bot:false},{persona:'nicholas',bot:true}]});state.current=1;state.players[1].position=7;state.players[1].hand=['clean','false-votes'];state=reduce(state,{type:'ROLL',dice:[2,3]});
  }
  screen='game';selected=12;if(courtDemo==='bot')setTimeout(runBot,300);
 }
}
if(isolatedTest){
 const jailDemo=new URLSearchParams(location.search).get('jail');
 if(['pay','wait','double','miss','bot-pay','bot-double','bot-miss'].includes(jailDemo)){
  const bot=jailDemo.startsWith('bot-');state=newGame({players:[{persona:'catherine',bot:false},{persona:'nicholas',bot}]});state.current=bot?1:0;
  Object.assign(state.players[state.current],{position:12,jail:jailDemo==='wait'?1:3,cash:jailDemo.endsWith('pay')?250+(bot?250:0):100});state.phase='jailed';state.decision=null;screen='game';selected=12;
  if(bot)setTimeout(runBot,300);
 }
}
// A direct leaflet preview uses the same isolated storage as other test scenes.
const leaflet=isolatedTest&&new URLSearchParams(location.search).get('ballot');
if(leaflet&&Object.hasOwn(PERSONAS,leaflet)){
 screen='setup';
 selectedFaction=worldChoice(null,leaflet).faction;
 previewPersona=leaflet;
 render({sheet:true});
 if(launchUrl.searchParams.get("history")==="1")openHistoryBook(leaflet);
}else if(launchUrl.searchParams.get('trial')==='debate'&&!network.active&&!invitationCode&&!launchUrl.searchParams.has('multiplayer')){
 tryDebate();
}else render();
showPendingEvent();
if(isolatedTest&&launchUrl.searchParams.get('scene')==='deals'&&screen==='game')office.open('deals',launchUrl.searchParams.has('panoramas')?3:19,true);
if(isolatedTest&&['cabinet','cabinet-start'].includes(launchUrl.searchParams.get('scene'))&&screen==='game')office.open('scene');
if(isolatedTest&&new URLSearchParams(location.search).get('news')==='demo'){
 const previous=newGame({players:['catherine','nicholas','lenin','stalin'].map(persona=>({persona,bot:false}))});
 previous.current=1;previous.round=3;previous.players[1].position=19;previous.phase='decision';previous.decision={kind:'city',position:19,title:'Омск',text:'Откройте кампанию.'};
 state=withCampaignNews(previous,reduce(previous,{type:'BUY'}),{type:'BUY'});
 state.current=0;state.phase='ready';state.decision=null;state.players[0].position=5;screen='game';selected=5;render();
}


if(isolatedTest&&new URLSearchParams(location.search).get('news')==='world'){
 const previous=newGame({players:['catherine','nicholas','lenin','stalin'].map((persona,i)=>({persona,bot:i!==0}))});
 previous.current=2;previous.round=7;previous.players[2].position=20;previous.players[0].position=3;previous.players[1].position=1;previous.players[3].position=19;
 previous.regions[5]={owner:1,level:'headquarters',infrastructure:{}};previous.regions[1]={owner:1,level:'regional_office',infrastructure:{}};
 previous.phase='decision';previous.decision={kind:'infrastructure',title:'Инфраструктура',text:'Разместите один объект.'};
 state=withCampaignNews(previous,reduce(previous,{type:'INFRA_PLACE',position:5}),{type:'INFRA_PLACE',position:5});
 newsSettings.duration=10;screen='game';selected=5;render();
}


function syncVisibility(){
 const hidden=vkHidden||document.hidden;
 syncNews();document.body.classList.toggle('motion-paused',hidden);
 if(hidden){campaignEntrance.finish();settleAnimations();settleDice();clearMoments();clearVisualEffects();soundscape.suspend();}
 else{void soundscape.restore();runBot();}
}
document.addEventListener('visibilitychange',syncVisibility);
window.addEventListener('online',()=>{network.reconnect();});
window.addEventListener('offline',()=>{network.disconnect();});
window.addEventListener('focus',()=>{network.reconnect();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)network.reconnect();});
window.addEventListener('pageshow',event=>{if(event.persisted&&network.active&&(screen==='room'||state.network))network.resume();});
window.addEventListener('pagehide',()=>{network.stop();newsOverlay.reset(state.news||[]);campaignEntrance.finish();settleAnimations();settleDice();clearMoments();clearVisualEffects();soundscape.dispose();});
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',event=>{if(event.matches){campaignEntrance.finish();settleAnimations();settleDice();clearVisualEffects();}});

if(!isolatedTest&&(needsVkProfile||network.active||invitationCode||launchUrl.searchParams.has('multiplayer'))){
 queueMicrotask(()=>openRoom({automatic:true}));
}
