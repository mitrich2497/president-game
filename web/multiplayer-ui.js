import {AVATAR_ASSETS} from './design-assets.js';
import {CAMPAIGN_COLORS} from './campaign-ui.js';
import {PERSONAS,actionPlayerId} from './engine.js';
import {grandLobby,roomEscape} from './room-grand.js';
export const ROOM_ACTIONS=new Set(['debateTarget','debateSelect','debateConfirm','debateRoll','debateContinue','politicalPass','roll','buy','end','buildHQ','buildOffice','infraPlace','infraRemove','infraOpen','infraMode','infraTarget','hqSelect','travel','cardChoice','swanYes','swanNo','swanPass','swanTarget','swanSettle','swap','swapCard','sue','sueTarget','sueCard','courtAccuse','courtDecline','reactionNo','leninContinue','jailPay','jailTry','jailWait','kolchakDouble','kolchakNormal','spin','airportChoose']);
export function returnHint(seatStorage,finished=false){
 if(finished){
  if(seatStorage==='memory')return 'Посмотрите итоги до выхода в меню. Браузер не сохранил место.';
  if(seatStorage==='tab')return 'Сохраните код. Для просмотра итогов введите его в этой же вкладке.';
  return 'Сохраните код. Для просмотра итогов введите его в том же профиле и браузере.';
 }
 if(seatStorage==='memory')return 'Не обновляйте страницу и не закрывайте вкладку. Браузер не сохранил место.';
 if(seatStorage==='tab')return 'Страницу можно обновить. Для возврата в игру оставьте эту вкладку открытой.';
 return 'Откройте игру в том же профиле и браузере. Можно войти по коду или ссылке.';
}
export function roomScreen(snapshot,{info=null,connected=true,code='',recovering=false,entering=false,seatStorage='browser'}={}){
 if(recovering)return recoveryScreen(code,entering,seatStorage);
 if(!snapshot)return invitationScreen(code,info,seatStorage);
 return grandLobby(snapshot,connected);
}
export function roomBadge(s){
 const n=s.network;if(!n)return '';
 const actor=s.players[actionPlayerId(s)],done=s.phase==='finished';
 const connected=n.members.filter(m=>m.connected!==false).length;
 const present=n.members.find(m=>m.id===actor.id)?.connected!==false;
 const offline=!done&&!n.connected;
 const [prefix,message,detail]=done?['','Партия завершена','']:
  offline?['','Восстанавливаем связь','']:
  !present?['','Ожидаем подключения',' · '+PERSONAS[actor.persona].short]:
  ['Комната · ',`${connected} ${connected===1?'игрок':connected<5?'игрока':'игроков'} на связи`,''];
 const status=roomEscape(prefix+message+detail);
 const optional=text=>text?'<span class="network-detail">'+roomEscape(text)+'</span>':'';
 const signal=offline?'M3 3l18 18M2 7a18 18 0 0 1 4-2m4-1a18 18 0 0 1 12 3M5 11a11 11 0 0 1 5-2m5 .5 4 1.5M8 15a6 6 0 0 1 8 0m-4 4h.01':'M4 20v-3m5 3v-8m5 8V8m5 12V3';
 return `<button class="room-game-badge${offline?' offline':''}" data-action="roomInfo" aria-label="${status}. Комната ${roomEscape(n.code)}">${symbol(signal)}<strong>${optional(prefix)}${roomEscape(message)}${optional(detail)}</strong></button>`;
}

const symbol=d=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const roomCorners='<span aria-hidden="true" class="net-corners">'+Array.from({length:4},()=>'<svg viewBox="0 0 52 52"><path d="M1 43V17Q12 14 17 1H43M7 29q3-11 13-9 4 5-1 7-5-3 0-5M29 7q-11 3-9 13M4 35q4-3 6-1t-2 7m27-37q-3 4-1 6t7-2"/><path fill="currentColor" d="M22 18Q27 4 42 13q-4 0-9 4t-11 1ZM18 22Q4 27 13 42q0-4 4-9t1-11ZM15 15l4-7 1 4Z"/></svg>').join('')+'</span>';
function roomTools(){
 return `<button class="round-tool" data-action="roomBack" aria-label="Вернуться в меню">${symbol('M20 12H4M11 5l-7 7 7 7')}</button>
 <button class="round-tool" data-action="toggleFull" aria-label="На весь экран"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"></svg></button>`;
}

function recoveryScreen(code,entering,storage){
 const title=entering?(code?'Входим в комнату':'Создаём комнату'):'Возвращаемся в игру';
 const key=symbol('M10 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0m0 0h12v4m-5-4v3');
 const refresh=symbol('M21 5v6h-6m6 0a9 9 0 1 0-2 7');
 return `<main class="join-hall room-recovery">
  <header class="net-tools">${roomTools()}</header>
  <section class="net-panel net-return" aria-labelledby="net-title">
   ${roomCorners}
   <div class="net-instrument" aria-hidden="true">
    <div class="net-dial"><i></i><i></i><i></i><i></i></div>
   </div>
   <div class="net-kicker">Сетевая кампания</div>
   <h1 id="net-title">${title}</h1>
   <p>${entering?'Сервер подтверждает ваше место.':'Герой, карты и прогресс остаются за вами.'}</p>
   ${code?'<div class="net-ticket">'+key+'Комната <b>'+roomEscape(code)+'</b></div>':''}
   <strong class="net-signal" role="status">${entering?'Подключаемся…':'Восстанавливаем связь…'}</strong>
   <span class="net-rule" aria-hidden="true"></span>
   <p class="net-note" aria-live="polite">${entering&&storage==='browser'?'При обрыве связи игра повторит попытку сама.':returnHint(storage)}</p>
   <p class="room-error" role="alert"></p>
   <button class="net-action" data-action="roomReconnect">${refresh}Повторить сейчас</button>
  </section>
 </main>`;
}

function invitationScreen(code,info,storage){
 const person=symbol('M7.5 8a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0M3.5 21a8.5 8.5 0 0 1 17 0');
 const people=symbol('M7 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M1 21v-2a6 6 0 0 1 13 0v2m1-18a4 4 0 0 1 0 8m2 3a6 6 0 0 1 5 6v1');
 const create=`<button class="net-action" data-action="roomCreate">${people}${code?'Создать другую комнату':'Создать комнату'}</button>`;
 const join=`<label class="net-code">Код комнаты
   <span class="net-slots">
    <span aria-hidden="true">${'<i></i>'.repeat(6)}</span>
    <input id="room-code" maxlength="6" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="room-error" placeholder=" " value="${roomEscape(code)}">
   </span>
  </label>
  <p id="room-error" class="room-error" role="status"></p>
  <button class="net-action" data-action="roomJoin">Присоединиться${symbol('M3 12h18m-7-7 7 7-7 7')}</button>`;
 const wifi=!info?.hosted&&info?.addresses?.length;
 return `<main class="join-hall net-invitation">
  <section class="net-panel net-form" aria-labelledby="net-title" data-invited="${!!code}">
   ${roomCorners}
   <header class="net-tools">${roomTools()}<i aria-hidden="true"></i></header>
   <div class="net-kicker">${code?'Приглашение':'Сетевая кампания'}</div>
   <h1 id="net-title">Игра с друзьями</h1>
   ${storage==='browser'?'<span class="net-rule" aria-hidden="true"></span>':'<p class="net-guest">'+(storage==='tab'?'Гостевое место действует до закрытия вкладки.':returnHint(storage))+'</p>'}
   <label class="net-name">Ваше имя
    <span>${person}<input id="room-name" maxlength="28" autocomplete="nickname" enterkeyhint="next" placeholder="Игрок"></span>
   </label>
   ${code?join:create}
   <div class="net-kicker net-or">или</div>
   ${code?create:join}
   <button class="wifi-link" data-action="roomWiFi" ${wifi?'':'hidden'}>Подключить телефон по Wi-Fi</button>
  </section>
 </main>`;
}

function memberStatus(online,mine,turn,choosing){
 if(online==null)return '';
 if(!online)return mine?'Вы · нет связи':turn?'Ждём связи':'Нет связи';
 if(!turn)return mine?'Вы':'';
 if(choosing)return mine?'Ваш выбор':'Решает';
 return mine?'Ваш ход':'Ходит';
}
export function roomMembers(data,state){
 const live=state.network.connected;
 const actor=state.phase==='finished'||!live?null:actionPlayerId(state);
 const choosing=actor!=null&&actor!==state.current;
 return data.members.map(m=>{
  const player=state.players[m.id],hero=PERSONAS[player.persona];
  // On a local disconnect the other seats are only a cached snapshot.
  const mine=m.id===data.you,turn=m.id===actor;
  const online=mine?live:live?m.connected:null;
  const [signal,title]=online==null?['unknown','Статус неизвестен']:online?['online','На связи']:['offline','Нет связи'];
  const status=memberStatus(online,mine,turn,choosing);
  const name=roomEscape(m.name);
  return `<li class="salon-person${turn?online?' active':' waiting':''}" style="--seat-color:${CAMPAIGN_COLORS[m.id]}">
   <div class="salon-face"><img src="${AVATAR_ASSETS[player.persona]}" alt=""><i>${m.id+1}</i></div>
   <div class="salon-names"><b title="${name}">${name}</b><span>${hero.name}</span><span class="short-hero">${hero.name.length<13?hero.name:hero.short}</span></div>
   <div class="salon-status">${status?'<strong>'+status+'</strong>':''}<em class="${signal}" role="img" aria-label="${title}" title="${title}"></em></div>
  </li>`;
 }).join('');
}
export function roomInfoContent(data,state,seatStorage='browser'){
 const finished=state.phase==='finished';
 const copy=symbol('M5 15H3V3h12v2 M8 8h13v13H8z');
 return `<div class="salon-lobby">
  <div class="salon-code"><div><span>Код комнаты</span><b>${roomEscape(data.code)}</b></div>
   <button class="round-tool" data-action="roomCode" aria-label="Скопировать код комнаты">${copy}</button>
   <span class="room-locked">Состав закреплён</span>
  </div>
  <div class="salon-hint"><b>Игроки · ${data.members.length}</b><button data-action="roomHelp" aria-expanded="false">Как вернуться</button></div>
  <ul class="salon-roster" data-count="${data.members.length}">${roomMembers(data,state)}</ul>
  <div class="salon-help" hidden>
   <p>${finished?'Партия завершена.':'В сетевой игре нет паузы. После обрыва связи игра подключится сама.'}</p>
   <p>${returnHint(seatStorage,finished)}</p>
   <p>Партия хранится семь дней после последнего действия.</p>
  </div>
  <div class="salon-tools">
   <button data-action="rules">Правила игры</button><button data-action="settings">Настройки</button>
   <button data-action="world">Мир кампании</button><button data-action="roomBack">В главное меню</button>
  </div>
  <button class="salon-gold" data-action="close">${finished?'К полю':'Вернуться в игру'}</button>
 </div>`;
}
