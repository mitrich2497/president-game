import {PERSONAS,voteTarget} from './engine.js';
import {CANDIDATE_ORDER} from './nomination-copy.js';
import {compactArt} from './asset-variants.js';
import {AVATAR_ASSETS} from './design-assets.js';

const sprite=`<svg aria-hidden="true" style="position:absolute;pointer-events:none;width:0;height:0" xmlns="http://www.w3.org/2000/svg"><defs>
<linearGradient id="au" x1="0%" x2="95%" y1="0%" y2="100%"><stop stop-color="#fff3c9"/><stop offset=".18" stop-color="#c88a37"/><stop offset=".47" stop-color="#ffedaa"/><stop offset=".73" stop-color="#eba94a"/><stop offset=".87" stop-color="#9f6323"/><stop offset="1" stop-color="#ffdf91"/></linearGradient>
<symbol id="back" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
<symbol id="edit" viewBox="0 0 24 24"><path d="m4 16 12-12 4 4-12 12-6 2zM13 7l4 4M4 16l4 4"/></symbol>
<symbol id="arrow" viewBox="0 0 24 24"><path d="M2 12h19M14 5l7 7-7 7"/></symbol>
<symbol id="ready" viewBox="0 0 24 24"><path stroke-width="3.3" d="m3.7 12.5 5.2 5.3L20 6.7"/></symbol>
<symbol id="choosing" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></symbol>
<symbol id="lost" viewBox="0 0 24 24"><path d="M3 19v-2m6 2v-6m6-3V8m0 11v-4m6 0V4M3 3l18 18" stroke-width="2.6"/></symbol>
<symbol id="crown" viewBox="0 0 24 24"><path fill="url(#au)" stroke="none" d="M1 5l6.5 5L12 3l4.5 7L23 5l-3.1 12H4Z M4.5 18.5h15v2h-15Z"/><circle cx="2" cy="5" r="1"/><circle cx="12" cy="3" r="1"/><circle cx="22" cy="5" r="1"/></symbol>
<symbol id="lock" viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3"/><rect x="4" y="10" width="16" height="12" rx="2" fill="currentColor" stroke="none"/><path d="M12 14v4" stroke="#382913" stroke-width="2.8"/></symbol>
<symbol id="copy" viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="14" rx="2"/><path d="M15 5V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h.4"/></symbol>
<symbol id="invite" viewBox="0 0 24 24"><circle cx="9" cy="7" r="4.3"/><path d="M1 21a8 7 0 0 1 16 0M20 6v7m-3.4-3.5h6.8"/></symbol>
<symbol id="signal" viewBox="0 0 24 24"><path d="M3 19v-2m6 2v-6m6 6V9m6 10V4" stroke-width="3.2"/></symbol>
<symbol id="book" viewBox="0 0 24 24"><path d="M12 6Q8 2 2 4v15q6-2 10 2 4-4 10-2V4q-6-2-10 2v15"/></symbol>
</defs></svg>`;
const feather='<svg viewBox="0 0 42 42" aria-hidden="true" class="feather"><path fill="url(#au)" stroke="none" d="M1 41l7-9c-1-12 8-20 17-26l-.4 5 3-6q5-2 13-4l-3 9-7 4 5-1-4 5-9 4 6-1-7 5-6 2 4 .5-9 4-7 9Z"/><path d="M5 38Q18 20 37 5" stroke="#483709" stroke-width="1.25"/></svg>';
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
export const roomEscape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export const roomPresence=room=>room.members.map(m=>Number(!!m.connected)).join('');

function portrait(m,i,room,presence){
 const mine=m.id===room.you,host=m.id===room.host;
 const num=CANDIDATE_ORDER.indexOf(m.persona),name=PERSONAS[m.persona].name;
 const short=name.length<=12?name:PERSONAS[m.persona].short;
 const art='./assets/history/'+m.persona+'.webp',thumb=compactArt(art);
 const status={lost:'Нет связи',unknown:'Нет данных',ready:'Готов',choosing:'Не готов'}[presence];
 return `<button class="print p${i}${mine?' is-me':''}" data-action="roomFlyer" id="print-${i}" data-persona="${m.persona}" data-hero="${m.persona}"
   style="--name-size:${Math.min(11.25,141/name.length)}cqw" aria-label="${roomEscape(m.name)}${mine?', вы':''}${host?', ведущий':''}. ${name}. ${status}. Открыть листовку">
  <span class="inner">
   <picture>
    ${room.members.length>1?`<source media="(orientation:portrait)" srcset="${AVATAR_ASSETS[m.persona]}">`:''}
    <img class="grand-portrait" src="${art}" ${art!==thumb?'srcset="'+thumb+' 420w, '+art+' 960w" sizes="(max-width: 700px) 35vw, 21vw"':''} alt="">
   </picture>
   <span class="person">${host?icon('crown'):''}<b title="${roomEscape(m.name)}">${roomEscape(m.name)}</b>${mine?'<span>Вы</span>':''}</span>
   <span class="seal" style="background-position:${num%4*100/3}% ${Math.floor(num/4)*100/3}%"></span>
   <span class="name"><span>${name}</span><span class="short-name">${short}</span></span>
   <span class="status ${presence}">${icon(presence==='unknown'?'choosing':presence)}${status}</span>
   <span class="corners"><i></i><i></i><i></i><i></i></span>
  </span>
 </button>`;
}

export function grandLobby(room,connected){
 const {members,you}=room,count=members.length,me=members.find(m=>m.id===you),host=you===room.host;
 const mode=room.airportMode==='political'?'political':'classic';
 const presence=members.map(m=>!connected?(m.id===you?'lost':'unknown'):!m.connected?'lost':m.ready?'ready':'choosing');
 const readyCount=presence.filter(status=>status==='ready').length;
 const offlineCount=presence.filter(status=>status==='lost').length;
 const canStart=connected&&count>=2&&readyCount===count;
 const confirm=connected&&!me.ready&&room.confirmRoster;
 const totals=!connected?'Последний состав':count===1?'Нужно 2–6 игроков':
  `${canStart?'Все готовы':'Готовность'} · ${readyCount} из ${count}`;
 const waiting=canStart?'Ждём ведущего':count<2?'Пригласите друзей':offlineCount?'Ждём подключения':'Ждём остальных игроков';
 const ready=`data-action="roomReady" aria-pressed="${!!me.ready}" ${connected?'':'disabled'}`;
 // A single primary action for every seat. Keep undo away from the original
 // tap target so a second tap cannot silently withdraw a player's readiness.
 const primary=!connected
  ? `<div class="room-wait offline" role="status">${icon('lost')}Восстанавливаем связь</div>`
  : !me.ready
  ? `<button id="go" class="gold" ${ready}>${icon('ready')}Я готов</button>`
  : host&&canStart
  ? `<button id="go" class="gold" data-action="roomStart">Начать кампанию ${icon('arrow')}</button>`
  : `<div class="room-wait" role="status">${icon('ready')}<span>Вы готовы<small>${waiting}</small></span></div>`;
 return `<main class="grand-lobby" data-count="${count}" data-presence="${roomPresence(room)}">
 ${sprite}<img class="salon-art" src="./assets/nomination/room.webp" alt="">
 <header class="hud">
  <button class="leave" data-action="roomBack" aria-label="${connected?'Выйти из комнаты':'Вернуться в меню'}">${icon('back')}</button>
  <img src="./assets/interface-v24/president-crest.png" alt=""><b>ПРЕЗИДЕНТ</b>
  <span class="space"></span><span class="online${connected?'':' offline'}" role="status">${icon('signal')}${connected?'На связи':'Нет связи'}</span>
  <i class="vert"></i><button id="sheets" data-action="roomFlyer" data-persona="${me.persona}" aria-label="Листовки кандидатов">${icon('book')}<span>Листовки</span></button>
 </header>
 <div class="content">
  <section class="intro">
   <div class="title"><small>СЕТЕВАЯ КАМПАНИЯ</small><h1>Игра с друзьями</h1></div>
   <div class="access">
    <button id="copyBtn" class="brass" data-action="roomCode" aria-label="Скопировать код комнаты ${roomEscape(room.code)}">${icon('lock')}<span>${roomEscape(room.code)}</span>${icon('copy')}</button>
    <i class="vert"></i><button id="inviteBtn" data-action="roomCopy" class="brass"
     aria-label="${count===6?'Скопировать ссылку для участников':'Пригласить друзей по ссылке'}">${count===6?icon('copy')+'Ссылка':icon('invite')+'Пригласить'}</button>
   </div>
  </section>
  <div class="layout">
   <section class="roster">
    <div class="rosterhead"><h2>Участники <b>${count} <i>/ 6</i></b></h2><i class="line"></i></div>
    <div class="prints" id="prints" aria-live="polite">${members.map((m,i)=>portrait(m,i,room,presence[i])).join('')}</div>
    <div class="swapline"><button id="swap" class="brass" data-action="roomBallot">${feather}Сменить кандидата</button><i class="line"></i>
     ${me.ready?`<button class="instruction" ${ready}>Отменить готовность</button>`:''}
    </div>
   </section>
   <section class="conditions"><div class="frame" aria-hidden="true"></div>
    <div class="etched">
     <div class="settingshead"><h2>Условия партии</h2>${host?`<button class="edit" data-action="airportMode" data-mode="${mode}" aria-label="Выбрать рулетку аэропорта" aria-haspopup="dialog" ${connected?'':'disabled'}>${icon('edit')}<span>Изменить</span></button>`:''}</div>
     <div class="features">
      <div><i class="object bank"></i><p><small>На старте</small><strong id="bank">2 млрд ₽</strong></p></div>
      <div><i class="object wreath"></i><p><small>Победа</small><strong id="goal">${voteTarget(Math.max(2,count))}% или 15 млрд ₽</strong></p></div>
      <div><i class="object timer"></i><p><small>На ход</small><strong id="time">Без лимита</strong></p></div>
      <div><i class="object air"></i><p><small>Аэропорт</small><strong id="airport" data-mode="${mode}">${mode==='political'?'С дебатами':'Классика'}</strong></p></div>
     </div>
    </div>
    <div class="ready-count${confirm?' changed':''}" role="status">
     <span>${confirm?'<b>Состав изменился</b><small>Подтвердите готовность заново</small>':totals}</span>
     <span class="lights" aria-hidden="true">${presence.map(status=>'<i class="'+status+'"></i>').join('')}</span>
    </div>
    ${primary}
   </section>
  </div>
 </div>
 </main>`;
}
