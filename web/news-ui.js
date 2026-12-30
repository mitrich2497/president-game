import {cityAt} from './city-cases.js';
import {PERSONAS,CITY_BY_ID,money,cityVotes,getVotes,viewerId,voteTarget} from './engine.js';
import {PORTRAIT_ASSETS,CITY_ICON_ASSETS,AVATAR_ASSETS} from './design-assets.js';
import {CAMPAIGN_COLORS} from './campaign-ui.js';
import {referenceCorners} from './reference-art.js';
import {createNewsQueue} from './campaign-news.js';

const newsEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function newsCopy(e,s={players:[]}){
 const person=PERSONAS[e.persona]?.name||'Кандидат',place=cityAt(e.position),female=['catherine','catherine_i','elizabeth','anna'].includes(e.persona);
 const owner=s?.players?.[e.previousOwner]?.name||'соперник',target=s?.players?.[e.target]?.name||'соперник';
 const cost=e.cost===undefined?'':!e.cost?'Без расходов':`Инвестиция — ${money(e.cost)}`;
 const texts={
  acquire:[`${person} ${female?'стала':'стал'} лидером ${place}`,cost||'Открыта новая кампания в городе'],
  hq:[`${person} открывает штаб ${place}`,cost||'Влияние города усилено'],
  office:[`${person} открывает региональное отделение ${place}`,cost||'Новый уровень развития'],
  infrastructure:[`${person} строит инфраструктуру ${place}`,`${e.count} из ${e.limit} до перехвата · Лидер: ${owner}`],
  defense:[`${person} защищает влияние ${place}`,`Убран объект соперника: ${target} · Осталось ${e.count}/${e.limit}`],
  capture:[`${person} ${female?'перехватила':'перехватил'} лидерство ${place}`,`Прежний лидер: ${owner}. ${e.level==='regional_office'?'Отделение сохранено.':e.level==='headquarters'?'Штаб сохранён.':'Город сменил владельца.'}`],
  victory:[`${person} побеждает на выборах`,'Кампания завершена · Поздравляем победителя']
 };
 const [title,detail]=texts[e.kind]||['Новости кампании',''];return {title,detail};
}
export function newsCard(e,s,{preview=false,journal=false}={}){
 const {title,detail}=newsCopy(e,s),progress=e.kind==='infrastructure'?`<span class="news-count" aria-label="${e.count} из ${e.limit} объектов">${Array.from({length:e.limit},(_,i)=>`<i class="${i<e.count?'filled':''}"></i>`).join('')}<b>${e.count}/${e.limit}</b></span>`:'';
 return `<article class="campaign-news-card ${journal?'news-record':''}" style="--news-player:${CAMPAIGN_COLORS[e.actor%6]}">${referenceCorners()}<div class="news-portrait"><img src="${PORTRAIT_ASSETS[e.persona]}" alt="" draggable="false"><span aria-hidden="true">${e.actor+1}</span></div><div class="news-message"><div class="news-kicker">${journal?'Раунд '+e.round:preview?'Пример уведомления':'Сводка кампании'}${e.kind==='capture'?'<em>СМЕНА ЛИДЕРА</em>':''}</div><h3>${newsEsc(title)}</h3><p>${newsEsc(detail)}</p><div class="news-card-bottom">${progress}${!preview&&e.position!==null?`<button class="news-show" data-action="newsCity" data-position="${e.position}">Показать город <span aria-hidden="true">↗</span></button>`:''}${!preview&&!journal?'<button class="news-all" data-action="log" aria-label="Открыть журнал событий">Журнал</button>':''}</div></div>${!preview&&!journal?'<button class="news-dismiss" data-action="newsDismiss" aria-label="Закрыть уведомление">×</button>':''}${!journal?'<div class="news-lifetime" aria-hidden="true"><i></i></div>':''}</article>`;
}
export const NEWS_SAMPLE={id:'sample',actor:1,persona:'nicholas',kind:'acquire',position:19,cost:500,round:1};
// Minor works leave control of the city unchanged. Keep both shortcuts
// without obscuring the board, even with full milestone scenes enabled.
function buildingNotice(e){
 const city=CITY_BY_ID[e.position].city,actor=PERSONAS[e.persona].short;
 const action=e.kind==='defense'?'У соперника':'Объекты';
 return `<article class="campaign-news-card works-notice" style="--news-player:${CAMPAIGN_COLORS[e.actor%6]}">
   <button class="notice-town" data-action="newsCity" data-position="${e.position}" aria-label="Показать город ${newsEsc(city)}">
    <img alt="" src="${PORTRAIT_ASSETS[e.persona]}">
    <span><b>${newsEsc(actor)} · ${newsEsc(city)}</b><span>${action} · ${e.count} из ${e.limit}</span></span>
   </button>
   <button class="notice-log" data-action="log" aria-label="Открыть журнал событий">
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 4h6l3 2 3-2h6v16h-6l-3 2-3-2H3ZM12 6v16"/></svg>
   </button>
   <button class="news-dismiss" data-action="newsDismiss" aria-label="Закрыть уведомление">×</button>
   <div class="news-lifetime" aria-hidden="true"><i></i></div>
 </article>`;
}
// Ownership is resolved from the recorded event, never from a later board state.
export function newsEventOwner(e){return e.kind==='infrastructure'?e.previousOwner:['acquire','capture','hq','office','defense'].includes(e.kind)?e.actor:null;}
// Preview uses the same city table and portrait as the live dispatch.
const chronicleSample={...NEWS_SAMPLE,persona:'lenin',round:7,position:3,cost:CITY_BY_ID[3].acquisition_cost_million_rub};
const wreath='<svg class="chronicle-laurel" aria-hidden="true" viewBox="0 0 48 62" fill="currentColor"><path d="M47 61Q17 52 13 12Q18 49 47 61M13 18Q6 10 14 0Q17 9 13 18M14 30Q4 26 3 12Q12 17 14 30M19 41Q6 40 0 28Q10 30 19 41M27 51Q12 52 6 42Q17 42 27 51M40 58Q27 62 17 54Q26 52 40 58M16 28Q14 19 22 11Q23 19 16 28M20 39Q17 29 24 22Q27 30 20 39M28 49Q22 38 29 33Q32 42 28 49M40 57Q31 51 35 44Q40 49 40 57"/></svg>';
const rule='<span class="chronicle-rule" aria-hidden="true"><i></i></span>';
// Small, self-contained purse. No request for the entire world-object sprite
// when an investment is the first dispatch read in a network session.
let purseSerial=0;
function chroniclePurse(){
 const id='dispatch-'+(++purseSerial);
 return `<svg class="chronicle-purse" viewBox="0 0 96 76" aria-hidden="true">
  <defs>
   <linearGradient id="${id}-cloth" x2=".28" y2="1">
    <stop stop-color="#09291c"/><stop offset=".31" stop-color="#197855"/><stop offset=".51" stop-color="#07180f"/><stop offset=".72" stop-color="#095337"/><stop offset="1" stop-color="#01160f"/>
   </linearGradient>
   <linearGradient id="${id}-gold" x2=".08" y2="1">
    <stop stop-color="#fffdd5"/><stop offset=".28" stop-color="#ffc747"/><stop offset=".49" stop-color="#a3400c"/><stop offset=".65" stop-color="#ffe086"/><stop offset="1" stop-color="#763008"/>
   </linearGradient>
   <linearGradient id="${id}-face" x2="1" y2=".1">
    <stop stop-color="#ffeb92"/><stop offset=".25" stop-color="#e5820b"/><stop offset=".68" stop-color="#ffdd5a"/><stop offset="1" stop-color="#b65804"/>
   </linearGradient>
   <g id="${id}-coin">
    <ellipse rx="11" ry="5" cy="2" fill="#783708"/>
    <ellipse rx="11" ry="4.6" fill="url(#${id}-gold)" stroke="#ffb332"/>
    <ellipse rx="9.5" ry="3.3" cy="-.5" fill="url(#${id}-face)" stroke="#ffe888"/>
    <ellipse rx="7" ry="2" cy="-.5" fill="none" stroke="#ffe888" stroke-dasharray="1 1"/>
   </g>
  </defs>
  <path d="M37 18 Q43 12 70 17 C84 23 90 40 91 47 Q94 65 64 66 L29 56 Q12 60 7 52 C7 39 29 30 37 18Z" fill="url(#${id}-cloth)" stroke="#888153"/>
  <path d="M10 52 Q31 47 44 31 Q54 19 64 33 Q70 47 75 54 Q58 67 11 57Z" fill="#0c1008" stroke="#358257"/>
  <path d="M10 50 Q26 27 48 26 M62 26 Q75 43 75 49 M86 41 Q93 59 72 62" fill="none" stroke="#85b088"/>
  <path d="M32 29 Q40 17 61 19 Q44 22 32 29 M72 24 Q76 30 88 43 Q74 35 72 24 M83 39 Q89 54 72 59 Q84 50 83 39" fill="#001610"/>
  <path d="M10 47 Q25 31 39 30 M74 27 Q78 34 85 37 M70 62 Q89 59 88 48" stroke="#e1a953" fill="none" stroke-dasharray="1.6 1.3"/>
  <path d="M28 29 Q31 6 55 12 Q79 13 78 28 L73 30 Q66 17 51 18 Q38 17 28 29Z" stroke="#ffd076" stroke-width="1.5" fill="url(#${id}-gold)"/>
  <g fill="url(#${id}-gold)"><circle cx="53" cy="8" r="4"/><circle cx="60" cy="6" r="4"/></g>
  <use href="#${id}-coin" x="48" y="50"/><use href="#${id}-coin" x="46" y="47"/>
  <use href="#${id}-coin" x="33" y="55"/><use href="#${id}-coin" x="52" y="58"/>
  <use href="#${id}-coin" x="18" y="62"/><use href="#${id}-coin" x="40" y="65"/>
 </svg>`;
}
function chronicleStat(icon,value,label){
 return `<div class="chronicle-stat"><img alt="" src="./assets/collection-atlas/${icon}.jpg"><b class="${value.length>11?'is-long':''}">${newsEsc(value)}</b><span>${label}</span></div>`;
}

export function newsStoryCard(e,s,{preview=false}={}){
 if(preview&&e===NEWS_SAMPLE)e=chronicleSample;
 const close=preview?'close':'newsDismiss';
 const victory=e.kind==='victory',takeover=e.kind==='capture';
 const city=!victory&&CITY_BY_ID[e.position];
 const place=victory?'Итоги выборов':city?.city||'Кампания';
 const person=PERSONAS[e.persona]?.name||'Кандидат';
 const portrait=e.persona==='lenin'?'./assets/selection-v27/lenin.png?width=468':AVATAR_ASSETS[e.persona];
 const winner=victory&&s?.players?.[e.actor],byCash=winner&&winner.cash>=15000;
 const heading={acquire:'Открыта кампания',hq:'Открыт штаб',office:'Открыто отделение',capture:'Смена лидера',victory:byCash?'Победа по бюджету':'Победа по голосам'}[e.kind]||'Хроника кампании';
 const art=city?'./assets/board-tiles/city-'+city.position+'.webp':'./assets/edition/president.webp';

 // A queued event can predate a subsequent takeover or upgrade. A special
 // candidate's support bonus must follow the person recorded at that time.
 const level=e.level||({acquire:'base',hq:'headquarters',office:'regional_office'})[e.kind];
 const rates=city?.levels?.[level];
 const rating=winner&&s.regions?getVotes(s,e.actor):rates?cityVotes({players:[{persona:e.persona}]},city.position,0,level):null;
 const amount=winner?winner.cash:rates?.money_million_rub;
 const free=e.cost===null||e.cost===0;
 const label=victory?'Цель':takeover?'Прежний лидер':free?'':'Вложения';
 const cost=free?'Без вложений':Number.isFinite(e.cost)?money(e.cost):'—';
 const value=victory?(byCash?money(15000):voteTarget(s?.players?.length||2)+'% голосов')
    :takeover?s?.players?.[e.previousOwner]?.name||'—':cost;
 const kept=takeover&&({headquarters:'Штаб сохранён',regional_office:'Отделение сохранено'})[level];
 const note=takeover&&[e.count&&e.count+'-й объект',kept].filter(Boolean).join(' · ');
 const title=newsCopy(e,s).title;
 return `<article class="world-news-card" ${preview?'':'role="dialog" aria-modal="true" tabindex="-1"'} aria-label="${newsEsc(title)}" data-kind="${e.kind}">
  <div class="chronicle-scene" data-city="${city?.position||0}">
    <img class="chronicle-landscape" src="${art}" alt="">
    ${city?.position===3?`<img class="chronicle-spire" src="${CITY_ICON_ASSETS[3]}" alt="">`:''}
  </div>
  ${referenceCorners()}
  <div class="chronicle-header">${preview?'Пример':'Хроника'} · Раунд ${e.round}</div>
  <button class="chronicle-close" data-action="${close}" aria-label="Закрыть уведомление"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14m0-14L5 19" fill="none" stroke="currentColor" stroke-width="3.5"/></svg></button>
  <div class="chronicle-place ${place.length>=13?'is-long':place.length>=9?'is-medium':''}">
    ${note?`<small>${newsEsc(note)}</small>`:''}
    <strong>${newsEsc(place)}</strong>${rule}
  </div>
  <div class="chronicle-copy">
    <div class="chronicle-profile">
      <div class="chronicle-medallion">${wreath}<span><img class="${e.persona==='lenin'?'chronicle-lenin':''}" src="${portrait}" alt=""></span>${wreath}</div>
      <span class="chronicle-name ${person.length>16?'is-long':''}">${newsEsc(person)}</span>
    </div>
    <div class="chronicle-heading"><strong>${heading}</strong>${rule}</div>
    <div class="chronicle-investment ${takeover?'is-takeover':''}">
      ${takeover||victory?'':chroniclePurse()}${label?'<span>'+label+'</span>':''}<b>${newsEsc(value)}</b>
    </div>
    <div class="chronicle-stats">
      ${referenceCorners()}
      ${chronicleStat('support',rating===null?'—':rating+'%','Поддержка')}
      ${chronicleStat('payment',Number.isFinite(amount)?money(amount):'—',victory?'Бюджет':'Плата за визит')}
    </div>
  </div>
  <div class="chronicle-actions">
    <button data-action="newsSettings">Настроить</button>
    <button class="chronicle-ok" data-action="${close}">Понятно</button>
    <button data-action="log">В журнал</button>
  </div>
  <div class="news-lifetime" aria-hidden="true"><i></i></div>
  ${preview?'':'<small class="world-news-timer"></small>'}
 </article>`;
}

export function newsSettingsContent(settings,s){
 const toggle=(key,on,label)=>`<button class="news-switch" role="switch" aria-checked="${on}" aria-label="${label}" data-action="newsOption" data-key="${key}"><span></span></button>`;
 return `<div class="news-settings-content">${referenceCorners()}<section class="news-setting-master"><div><h3>Всплывающие уведомления</h3><p>Поверх игры, без сдвига поля</p></div>${toggle('enabled',settings.enabled,'Всплывающие уведомления')}</section><fieldset class="news-format"><legend>Вид сводки</legend><div>${[['full','Полная','Сюжетная сцена'],['compact','Компактная','Короткая карточка']].map(([v,title,hint])=>`<button data-action="newsOption" data-key="format" data-value="${v}" aria-pressed="${settings.format===v}"><strong>${title}</strong><small>${hint}</small></button>`).join('')}</div></fieldset><fieldset class="news-event-filter"><legend>Что показывать</legend>${[['all','Все действия','Покупки, постройки, защита и смена контроля'],['important','Только важное','Перехват города и победа']].map(([v,title,hint])=>`<label><input type="radio" name="news-filter" value="${v}" ${settings.filter===v?'checked':''}><span class="news-radio" aria-hidden="true"></span><span><strong>${title}</strong><small>${hint}</small></span></label>`).join('')}</fieldset><fieldset class="news-duration"><legend>Время показа</legend><div role="group" aria-label="Время показа уведомления">${[3,6,10].map(n=>`<button data-action="newsOption" data-key="duration" data-value="${n}" aria-pressed="${settings.duration===n}">${n} с</button>`).join('')}</div></fieldset><section class="news-setting-sound"><div><h3>Звук уведомлений</h3><p>Учитывает общую громкость эффектов</p></div>${toggle('sound',settings.sound,'Звук уведомлений')}</section><div class="news-settings-preview">${newsCard(NEWS_SAMPLE,s,{preview:true})}</div><p class="news-setting-hint">Наведение и фокус приостанавливают таймер. Смахните, чтобы закрыть. События остаются в журнале.</p><div class="news-settings-actions"><button data-action="newsPreview">Пример</button><button class="news-done" data-action="close">Готово</button></div></div>`;
}

export function createNewsOverlay({document:doc,initial=[],onSound=()=>{}}){
 const host=doc.createElement('aside');host.id='campaign-news';host.setAttribute('aria-label','Сводка кампании');doc.body.append(host);
 const announcer=doc.createElement('div');announcer.className='news-sr';announcer.setAttribute('role','status');announcer.setAttribute('aria-live','polite');announcer.setAttribute('aria-atomic','true');doc.body.append(announcer);
 const queue=createNewsQueue(initial);let currentId=null,currentFormat=null,hovered=false,focused=false,context=null,last=performance.now();
 function position(){
  if(currentFormat==='full'){host.removeAttribute('style');return}
  const r=doc.querySelector('.board-viewport')?.getBoundingClientRect();
  if(!r)return;
  const mobile=window.innerWidth<=700,brief=currentFormat==='notice';
  const w=Math.min(mobile?400:430,window.innerWidth-24,brief?Math.max(240,r.width-12):Infinity);
  host.style.width=w+'px';
  const h=host.offsetHeight||150;
  host.style.left=Math.max(12,Math.min(window.innerWidth-w-12,mobile||brief?r.left+(r.width-w)/2:r.right-w-16))+'px';
  host.style.top=Math.max(12,Math.min(window.innerHeight-h-12,brief?r.top+6:mobile?r.top+(r.height-h)/2:r.top+18))+'px';
 }
 let returnTarget=null,pointer=null,touchRelease=0;
 const touches=new Set();
 const paused=()=>hovered||focused||touches.size>0||performance.now()<touchRelease;
 const full=()=>!host.hidden&&currentFormat==='full'&&!doc.querySelector('dialog[open]');
 function releaseFocus(){
  if(!returnTarget)return;
  if(doc.activeElement===doc.body||host.contains(doc.activeElement)){
   const target=returnTarget.isConnected&&returnTarget!==doc.body&&!returnTarget.disabled?returnTarget:doc.querySelector('.main-command button:not(:disabled)');
   target?.focus({preventScroll:true});
  }
  returnTarget=null;
 }
 function clearInteraction(){
  hovered=false;focused=false;pointer=null;touches.clear();touchRelease=0;
 }
 function draw(snapshot){
  const e=snapshot.event,format=e?.kind==='infrastructure'||e?.kind==='defense'?'notice':context?.settings.format||'full';
  const changed=e&&(e.id!==currentId||format!==currentFormat),hidden=!e||snapshot.hidden;
  const opening=!hidden&&(changed||host.hidden);
  if(hidden||format!=='full')releaseFocus();
  if((hidden&&!host.hidden)||changed)clearInteraction();
  host.hidden=hidden;host.dataset.format=format;
  if(changed){
   currentId=e.id;currentFormat=format;
   host.innerHTML=format==='notice'?buildingNotice(e):format==='full'?newsStoryCard(e,context.state):newsCard(e,context.state);
  }
  if(opening){
   last=performance.now();
   const copy=newsCopy(e,context.state);
   if(full()){
    if(!returnTarget)returnTarget=doc.activeElement;
    // Focus the dialog for keyboard navigation. Only an explicit focus
    // on a control pauses the countdown, not this automatic focus.
    host.firstElementChild.focus({preventScroll:true});
   }else announcer.textContent=format==='notice'?copy.title+'. '+copy.detail:copy.title;
   if(changed&&context.settings.sound)onSound();
   position();
  }
  if(!e){if(currentId!==null)host.replaceChildren();currentId=null;return;}
  const timerLabel=host.querySelector('.world-news-timer');
  if(timerLabel){
   const text=paused()?'Пауза':Math.ceil(snapshot.remaining/1000)+' с';
   if(timerLabel.textContent!==text)timerLabel.textContent=text;
  }
  const bar=host.querySelector('.news-lifetime i');if(bar)bar.style.transform=`scaleX(${snapshot.progress})`;
 }
 const api={host,
  sync(state,settings,{visible=true,suspended=false}={}){
   context={state,settings};
   // An online viewer keeps their seat throughout an opponent's turn.
   draw(queue.sync(state.news||[],viewerId(state),settings,{visible,suspended}));position();
  },
  reset(events=[]){queue.reset(events);releaseFocus();clearInteraction();currentId=null;host.hidden=true;host.replaceChildren();},
  dismiss(){clearInteraction();draw(queue.dismiss());},
  dispose(){
   clearInterval(timer);window.removeEventListener('resize',position);doc.removeEventListener('keydown',onKey,true);
   for(const type of releaseEvents)doc.removeEventListener(type,release,true);
   releaseFocus();host.remove();announcer.remove();
  }
 };
 host.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')hovered=!!e.target.closest('.world-news-card,.campaign-news-card');});
 host.addEventListener('pointerleave',()=>hovered=false);
 host.addEventListener('focusin',e=>focused=e.target.matches('button'));
 host.addEventListener('focusout',()=>queueMicrotask(()=>focused=host.contains(doc.activeElement)&&doc.activeElement.matches('button')));
 host.addEventListener('pointerdown',e=>{
  touches.add(e.pointerId);
  pointer=touches.size===1&&!e.target.closest('button')?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  if(pointer)host.setPointerCapture?.(e.pointerId);
 });
 function release(e){
  if(!touches.delete(e.pointerId))return;
  touchRelease=performance.now()+400;
  const swipe=pointer&&pointer.id===e.pointerId&&Math.abs(e.clientX-pointer.x)>55&&Math.abs(e.clientX-pointer.x)>Math.abs(e.clientY-pointer.y);
  pointer=null;
  if(e.type==='pointerup'&&swipe)api.dismiss();
 }
 // Buttons keep their native click behavior. A mouse press that starts on
 // one and finishes outside the overlay must not leave the reader paused.
 const releaseEvents=['pointerup','pointercancel','lostpointercapture'];
 for(const type of releaseEvents)doc.addEventListener(type,release,true);
 function onKey(e){
  if(!full()&&!host.contains(e.target))return;
  if(e.key==='Escape'){
   e.preventDefault();e.stopPropagation();
   const compact=currentFormat!=='full';api.dismiss();
   if(compact&&!full())doc.querySelector('.main-command button:not(:disabled)')?.focus({preventScroll:true});
  }else if(full()&&e.key==='Tab'){
   e.preventDefault();e.stopPropagation();
   const buttons=Array.from(host.querySelectorAll('button:not(:disabled)')),index=buttons.indexOf(doc.activeElement);
   const next=index<0?(e.shiftKey?buttons.length-1:0):(index+(e.shiftKey?-1:1)+buttons.length)%buttons.length;
   buttons[next].focus({preventScroll:true});
  }else if(full()&&(e.key==='Enter'||e.key===' ')&&!e.target.closest?.('#campaign-news button')){
   e.preventDefault();e.stopPropagation();if(!e.repeat)api.dismiss();
  }
 }
 doc.addEventListener('keydown',onKey,true);
 const timer=setInterval(()=>{const now=performance.now(),elapsed=now-last;last=now;if(context){draw(queue.tick(elapsed,{hovered:paused()||doc.hidden||!!doc.querySelector('dialog[open]')}));}},100);
 window.addEventListener('resize',position);return api;
}
