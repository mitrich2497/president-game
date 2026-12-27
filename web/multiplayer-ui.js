import {AVATAR_ASSETS} from './design-assets.js';
import {CAMPAIGN_COLORS} from './campaign-ui.js';
import {PERSONAS,actionPlayerId} from './engine.js';
import {grandLobby,roomEscape} from './room-grand.js';
import {palaceFlourish} from './palace-art.js';
export const ROOM_ACTIONS=new Set(['debateTarget','debateSelect','debateConfirm','debateRoll','debateContinue','politicalPass','roll','buy','end','buildHQ','buildOffice','infraPlace','infraRemove','infraOpen','infraMode','infraTarget','hqSelect','travel','cardChoice','swanYes','swanNo','swanPass','swanTarget','swanSettle','swap','swapCard','sue','sueTarget','sueCard','courtAccuse','courtDecline','reactionNo','leninContinue','jailPay','jailTry','jailWait','kolchakDouble','kolchakNormal','spin','airportChoose']);
export function roomScreen(snapshot,{info=null,connected=true,code='',recovering=false,entering=false}={}){
 const header=`<header class="room-heading"><button data-action="roomBack" aria-label="Вернуться в меню">← <span>В меню</span></button><div><span>СЕТЕВАЯ КАМПАНИЯ</span><h1>Игра с друзьями</h1></div><span class="room-status ${connected?'':'offline'}">${snapshot?(connected?'● На связи':'● Восстанавливаем связь'):recovering?'● Подключение':'2–6 участников'}</span></header>`;
 if(recovering)return `<main class="room-screen room-welcome salon room-recovery">${header}<div class="room-intro"><span class="room-crest" aria-hidden="true"></span><h2>${entering?'Подключаемся к кампании':'Возвращаемся в вашу кампанию'}</h2><p>${entering?'Ждём подтверждения места от сервера.':'Герой, карты и прогресс остаются за вами.'}</p>${palaceFlourish()}</div><section class="room-entry" aria-live="polite"><span class="room-recovery-ring" aria-hidden="true"></span><h2>${code?'Комната '+roomEscape(code):'Сетевая кампания'}</h2><p>Восстанавливаем подключение…</p><p class="room-help">${entering?'Игра повторит подключение автоматически.':'Как только появится связь, игра продолжится с последнего сохранённого действия.'} Можно закрыть вкладку и вернуться позже в этом браузере.</p><button class="room-primary" data-action="roomReconnect">Подключиться сейчас</button><p class="room-error" role="status"></p></section></main>`;
 if(!snapshot)return invitationScreen(code,info);
 return grandLobby(snapshot,connected);
}
export function roomBadge(s){
 const n=s.network;if(!n)return '';
 const actor=s.players[actionPlayerId(s)],done=s.phase==='finished';
 const connected=n.members.filter(m=>m.connected!==false).length;
 const present=n.members.find(m=>m.id===actor.id)?.connected!==false;
 const offline=!done&&!n.connected;
 const [prefix,message,detail]=done?['','Партия завершена','']:
  offline?['','Восстанавливаем связь',' · место сохранено']:
  !present?['','Ожидаем подключения',' · '+PERSONAS[actor.persona].short]:
  ['Комната · ',`${connected} ${connected===1?'игрок':connected<5?'игрока':'игроков'} на связи`,''];
 const status=roomEscape(prefix+message+detail);
 const optional=text=>text?'<span class="network-detail">'+roomEscape(text)+'</span>':'';
 const signal=offline?'M3 3l18 18M2 7a18 18 0 0 1 4-2m4-1a18 18 0 0 1 12 3M5 11a11 11 0 0 1 5-2m5 .5 4 1.5M8 15a6 6 0 0 1 8 0m-4 4h.01':'M4 20v-3m5 3v-8m5 8V8m5 12V3';
 return `<button class="room-game-badge${offline?' offline':''}" data-action="roomInfo" aria-label="${status}. Комната ${roomEscape(n.code)}">${symbol(signal)}<strong>${optional(prefix)}${roomEscape(message)}${optional(detail)}</strong></button>`;
}

const symbol=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
function invitationScreen(code,info){
 const back=symbol('M20 12H4M11 5l-7 7 7 7');
 const people=symbol('M7 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M1 21v-2a6 6 0 0 1 13 0v2m1-18a4 4 0 0 1 0 8m2 3a6 6 0 0 1 5 6v1');
 return `<main class="join-hall">
  <div class="join-frame">
   <header class="folio-title">
    <button class="round-tool" data-action="roomBack" aria-label="Вернуться в меню">${back}</button>
    <h1>Игра с друзьями</h1>
    <button class="round-tool" data-action="toggleFull" aria-label="На весь экран"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"></svg></button>
   </header>
   <div class="salon-sheet join-sheet">
    <div class="join-brand"><i></i>Президент</div>
    <label>Ваше имя<input id="room-name" maxlength="28" autocomplete="nickname" enterkeyhint="next" placeholder="Игрок"></label>
    <button data-action="roomCreate">${people}${code?'Создать другую комнату':'Создать комнату'}</button>
    <div class="join-separator">или</div>
    <div class="join-input">
     <label>Код комнаты<input id="room-code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" aria-describedby="room-error" placeholder="6 символов" value="${roomEscape(code)}"></label>
     <p id="room-error" class="room-error" role="status"></p>
    </div>
    <button class="salon-gold" data-action="roomJoin">Присоединиться</button>
    ${!info?.hosted&&info?.addresses?.length?'<button class="wifi-link" data-action="roomWiFi">Подключить телефон по Wi-Fi</button>':''}
   </div>
  </div>
 </main>`;
}

export function roomMembers(data,state){
 const actor=state.phase==='finished'?null:actionPlayerId(state);
 return data.members.map(m=>{
  const player=state.players[m.id],hero=PERSONAS[player.persona];
  const mine=m.id===data.you,turn=m.id===actor,online=mine?state.network.connected:m.connected;
  const status=mine?(turn?'Ваш ход':'Вы'):(turn?'Ходит':'');
  const name=roomEscape(m.name);
  return `<li class="salon-person${turn?' active':''}" style="--seat-color:${CAMPAIGN_COLORS[m.id]}">
   <div class="salon-face"><img src="${AVATAR_ASSETS[player.persona]}" alt=""><i>${m.id+1}</i></div>
   <div class="salon-names"><b title="${name}">${name}</b><span>${hero.name}</span><span class="short-hero">${hero.name.length<13?hero.name:hero.short}</span></div>
   <div class="salon-status">${status?'<strong>'+status+'</strong>':''}<em class="${online?'online':'offline'}" role="img" aria-label="${online?'На связи':'Нет связи'}" title="${online?'На связи':'Нет связи'}"></em></div>
  </li>`;
 }).join('');
}
export function roomInfoContent(data,state){
 const copy=symbol('M5 15H3V3h12v2 M8 8h13v13H8z');
 return `<div class="salon-lobby">
  <div class="salon-code"><div><span>Код комнаты</span><b>${roomEscape(data.code)}</b></div>
   <button class="round-tool" data-action="roomCode" aria-label="Скопировать код комнаты">${copy}</button>
   <button data-action="roomCopy">Пригласить</button>
  </div>
  <div class="salon-hint"><b>Игроки · ${data.members.length}</b><button data-action="roomHelp" aria-expanded="false">Как вернуться</button></div>
  <ul class="salon-roster" data-count="${data.members.length}">${roomMembers(data,state)}</ul>
  <div class="salon-help" hidden>
   <p>Пока открыто меню, игра продолжается.</p>
   <p>Откройте игру или ссылку в этом браузере. Герой, карты и ход сохранятся.</p>
   <p>После обрыва связи игра подключится сама. Партия хранится семь дней после последнего действия.</p>
  </div>
  <div class="salon-tools">
   <button data-action="rules">Правила игры</button><button data-action="settings">Настройки</button>
   <button data-action="world">Мир кампании</button><button data-action="roomBack">В главное меню</button>
  </div>
  <button class="salon-gold" data-action="close">Вернуться в игру</button>
 </div>`;
}
