import {cityFee,cityVotes,CITY_BY_ID,getVotes,money,PERSONAS,viewerId,voteTarget,
 bankPrice,canTradeCities,citySaleBlock,incomingCityOffer,validCityPrice,winningCitySales} from './engine.js';
import {AVATAR_ASSETS,CITY_THUMBNAILS} from './design-assets.js';
import {officeAdvice} from './office-advice.js';
import {warmArt} from './art-loading.js';

const engine={cityFee,cityVotes,CITY_BY_ID,getVotes,money,PERSONAS,voteTarget,
 bankPrice,canTradeCities,citySaleBlock,validCityPrice,winningCitySales};
const styles=new Map();
function loadStyle(file){
 if(!styles.has(file))styles.set(file,new Promise((resolve,reject)=>{
  const link=document.createElement('link');
  link.rel='stylesheet';
  link.href=file;
  link.onload=resolve;
  link.onerror=()=>{link.remove();styles.delete(file);reject(new Error(file));};
  document.head.append(link);
 }));
 return styles.get(file);
}

// Keep the paintings, regional outlines and gazetteer out of the startup bundle.
const attempts=new Map();
const versions=typeof __OFFICE_VERSIONS__==='undefined'?{}:__OFFICE_VERSIONS__;
async function loadView(name,advice){
 const base='./office-'+name;
 const version=versions[name]?'?v='+versions[name]:'';
 const retry=attempts.get(base)||0;
 const path=base+'.js'+version+(retry?(version?'&':'?')+'retry='+retry:'');
 // Browsers remember rejected imports for the life of this document. Keep
 // using the recovered URL on every subsequent visit, including the ledger.
 const code=import(path).catch(error=>{attempts.set(base,retry+1);throw error;});
 const style=loadStyle(base+'.css'+version);
 // Start the selected view's visible textures alongside its code and CSS.
 // Keep private offers and city illustrations behind the viewer's choice.
 if(name==='scene'){
  const aspect=matchMedia('(max-aspect-ratio: 6/5)').matches?'-portrait':'';
  const room=advice.late?'evening':'day';
  warmArt(['./assets/office/scene/'+room+aspect+'.webp','./assets/history/paper.webp',
   './assets/office/scene/'+(advice.late?'laurel':'star')+'.webp']);
 }else if(name==='atlas'){
  warmArt(['./assets/office/atlas/terrain.webp','./assets/federal/crests.webp',
   './assets/history/paper.webp','./assets/board-tiles/emerald-hide.webp']);
 }else{
  warmArt(['./assets/office/deals/walnut.webp','./assets/office/deals/stock.webp','./assets/office/deals/ornaments.webp']);
 }
 const [module]=await Promise.all([code,style]);
 return {scene:module.mountOfficeScene,atlas:module.mountOfficeAtlas,deals:module.mountOfficeDeals}[name];
}

export function createOffice({dialog,currentState,syncControls,playPage,showCity,showPortfolio,playDeal,continueTurn}){
 let view;
 // Only the exact details window opened here can return to this map.
 // A purchase, a replacement window or a new turn discards that link.
 const parentViews=new WeakMap();
 function dispose(){
  view?.cleanup?.();
  view?.host.remove();
  view=null;
 }
 // Repeated Escape may otherwise produce a non-cancellable native close.
 dialog.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&(view?.mode==='inbox'||view?.pending)&&active())e.preventDefault();
 });
 dialog.addEventListener('close',()=>{
  if(view&&(!dialog.open||!view.host.isConnected))dispose();
 });
 function active(){
  return !!(view?.host.isConnected&&dialog.open);
 }
 function back(){
  const parent=parentViews.get(dialog.firstElementChild);
  if(parent&&parent.state===currentState()){
   parent.restore?.();
   show(parent.mode,parent.city,parent.fromDesk,parent);
   return true;
  }
  if(!active())return false;
  if(view.mode==='inbox'||view.pending)return true;
  if(view.ledger){show('ledger',view.ledger.city,view.ledger.fromDesk,{focus:'.atlas-deals'});return true;}
  if(view.fromDesk&&currentState()===view.state)show('scene',null,false,{focus:view.deskFocus});
  else {dispose();dialog.close();}
  return true;
 }

 function receipt(host,text,success=false){
  if(!text)return;
  const message=document.createElement('div');
  message.className='office-receipt';
  message.setAttribute('role','status');
  message.textContent=text;
  // Brief payment confirmations use the title slot, keeping Back and funds visible.
  const header=success&&host.querySelector('.deal-header');
  (header||host).append(message);
  setTimeout(()=>message.remove(),2800);
 }
 const deskAction=host=>host.querySelector('[data-office]:focus')?.dataset.office;
 async function show(mode,city,returnToDesk=false,{ledger,handoff=false,message,focus,deskFocus}={}){
  const scene=mode==='scene',state=currentState(),id=viewerId(state);
  const incoming=mode==='inbox'?incomingCityOffer(state):null;
  const deals=mode==='deals'||!!incoming;
  const fromDesk=!scene&&(returnToDesk||active()&&(view.mode==='scene'||view.fromDesk));
  const previous=active();
  // Keep the original desk action across atlas → sale → atlas and city details.
  if(previous&&fromDesk)deskFocus=view.mode==='scene'?deskAction(view.host):view.deskFocus;
  dispose();
  const host=document.createElement('div');
  host.className='office-host';
  const page=view={host,state,mode,fromDesk,ledger,deskFocus};
  const valid=()=>view===page&&active()&&currentState()===state;
  const title=scene?'Кабинет':incoming?'Начало хода':deals?'Сделки':'Мои регионы';
  dialog.setAttribute('aria-label',title);
  host.innerHTML='<div class="office-wait"><strong>'+title+'</strong><span role="status">Загружаем…</span><button type="button" class="office-return">'+(fromDesk?'В кабинет':'К полю')+'</button></div>';
  host.querySelector('.office-return').onclick=back;
  if(incoming)host.querySelector('.office-return').remove();
  dialog.replaceChildren(host);
  if(!dialog.open)dialog.showModal();
  playPage();
  try{
   const advice=scene?officeAdvice(state,id):null;
   const mount=await loadView(scene?'scene':deals?'deals':'atlas',advice);
   if(!valid())return;
   const openAtlas=(mode,position)=>{if(valid())show(mode,position);};
   const onDeals=position=>{
    if(valid())show('deals',position,scene||fromDesk,{ledger:scene?null:{city:position,fromDesk}});
   };
   async function onAction(action){
    if(!valid()||page.pending)return;
    page.pending=true;
    host.inert=true;
    const position=action.position??state.cityOffers?.find(o=>o.id===action.id)?.position;
    let ok=false;
    try{ok=await playDeal(action);}
    finally{host.inert=false;page.pending=false;}
    if(view!==page||!active())return;
    if(!ok){
     receipt(host,state.network&&!state.network.connected?'Нет связи. Ждём подключения…':'Сделка не прошла. Проверьте условия и повторите.');
     return;
    }
    if(incoming||currentState().phase==='finished'){
     dispose();dialog.close();continueTurn();
     return;
    }
    const message=action.type==='CITY_BANK'?'Выкуп · '+money(bankPrice(state,position)):
     action.type==='CITY_CANCEL'?'Предложение отозвано':'';
    show('deals',position,fromDesk,{ledger,message});
   }
   function leave(callback,focus=deskAction(host)){
    if(!valid())return;
    const atlas=host.querySelector('#atlas');
    const parent={state,mode:atlas?.dataset.mode||mode,city:atlas?.dataset.cell,fromDesk,deskFocus,focus};
    dispose();
    dialog.close();
    parent.restore=callback(parent.mode);
    if(dialog.open&&dialog.firstElementChild)parentViews.set(dialog.firstElementChild,parent);
   }
   function onAdvice(){
    if(!valid())return;
    if(advice.action==='deals')onDeals(advice.target);
    else if(advice.action==='map')openAtlas('map',advice.target);
    else if(advice.action==='summary')openAtlas('ledger');
    else if(advice.action==='city')leave(origin=>showCity(advice.target,origin));
    else back();
   }
   host.replaceChildren();
   page.cleanup=mount(host,{
    state,viewerId:id,engine,mode,city,advice,
    cityArt:CITY_THUMBNAILS[advice?.target],funds:money(state.players[id].cash),support:getVotes(state,id),
    onBack:back,onMap:()=>openAtlas('map'),onSummary:()=>openAtlas('ledger'),onAdvice,
    onDeals,onAction,incoming,handoff,avatars:AVATAR_ASSETS,
    onCity:position=>leave(origin=>showCity(position,origin),'.atlas-open-city'),onPortfolio:()=>leave(()=>showPortfolio(id),'.atlas-portfolio')
   });
   syncControls();
   const original=focus&&host.querySelector(scene?'[data-office="'+focus+'"]':focus);
   // The narrow atlas uses a visually hidden heading. Start on its active tab.
   const compact=host.querySelector('.atlas-brand')?.offsetWidth<=1;
   const entry=host.querySelector(scene?'#cabinet-title':deals?'#deals-title':
    compact?'.atlas-tabs [aria-pressed=true]':'#atlas-title');
   (original?.getClientRects().length&&!original.disabled?original:entry)?.focus({preventScroll:true});
   receipt(host,message,true);
   if(previous&&!document.body.classList.contains('reduce-motion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    host.animate?.([{opacity:.42,transform:'scale('+(scene?1.025:.975)+')'},{opacity:1,transform:'none'}],
     {duration:310,easing:'cubic-bezier(.18,.7,.2,1)'});
   }
  }catch(error){
   if(!valid())return;
   console.error('Ошибка открытия кабинета',error);
   host.innerHTML='<div class="office-wait"><strong>'+title+'</strong><span role="alert">Не удалось загрузить экран</span><button type="button">Повторить</button><button type="button" class="office-return">Назад</button></div>';
   if(incoming)host.querySelector('.office-return').remove();
   else host.querySelector('.office-return').onclick=back;
   const again=host.querySelector('button');
   again.onclick=()=>show(mode,city,fromDesk,{ledger,handoff,message});
   again.focus({preventScroll:true});
  }
 }
 return {open:show,back,dispatching:()=>!!view?.pending};
}
