import {PERSONAS,actionPlayerId} from './engine.js';
import {grandLobby,roomEscape} from './room-grand.js';
import {palaceFlourish} from './palace-art.js';
export const ROOM_ACTIONS=new Set(['debateTarget','debateSelect','debateConfirm','debateRoll','debateContinue','politicalPass','roll','buy','end','buildHQ','buildOffice','infraPlace','infraRemove','infraOpen','infraMode','infraTarget','hqSelect','travel','cardChoice','swanYes','swanNo','swanPass','swanTarget','swanSettle','swap','swapCard','sue','sueTarget','sueCard','courtAccuse','courtDecline','reactionNo','leninContinue','jailPay','jailTry','jailWait','kolchakDouble','kolchakNormal','spin','airportChoose']);
export function roomScreen(snapshot,{info=null,connected=true,code='',recovering=false,entering=false}={}){
 const header=`<header class="room-heading"><button data-action="roomBack" aria-label="Вернуться в меню">← <span>В меню</span></button><div><span>СЕТЕВАЯ КАМПАНИЯ</span><h1>Игра с друзьями</h1></div><span class="room-status ${connected?'':'offline'}">${snapshot?(connected?'● На связи':'● Восстанавливаем связь'):recovering?'● Подключение':'2–6 участников'}</span></header>`;
 if(recovering)return `<main class="room-screen room-welcome salon room-recovery">${header}<div class="room-intro"><span class="room-crest" aria-hidden="true"></span><h2>${entering?'Подключаемся к кампании':'Возвращаемся в вашу кампанию'}</h2><p>${entering?'Ждём подтверждения места от сервера.':'Герой, карты и прогресс остаются за вами.'}</p>${palaceFlourish()}</div><section class="room-entry" aria-live="polite"><span class="room-recovery-ring" aria-hidden="true"></span><h2>${code?'Комната '+roomEscape(code):'Сетевая кампания'}</h2><p>Восстанавливаем подключение…</p><p class="room-help">${entering?'Игра повторит подключение автоматически.':'Как только появится связь, игра продолжится с последнего сохранённого действия.'} Можно закрыть вкладку и вернуться позже в этом браузере.</p><button class="room-primary" data-action="roomReconnect">Подключиться сейчас</button><p class="room-error" role="status"></p></section></main>`;
 if(!snapshot)return `<main class="room-screen room-welcome salon">${header}<div class="room-intro"><span class="room-crest" aria-hidden="true"></span><h2>${code?'Вас пригласили в кампанию':'Соберите друзей за одним столом'}</h2><p>${code?'Выберите псевдоним и подтвердите вход.':'Создайте комнату и отправьте друзьям ссылку или введите код приглашения.'}</p>${palaceFlourish()}</div><section class="room-entry"><label>Псевдоним в комнате<input id="room-name" maxlength="28" autocomplete="nickname" placeholder="Игрок" value="Игрок"></label><div class="room-entry-actions">${code?'':'<button class="room-primary" data-action="roomCreate">Создать комнату <span aria-hidden="true">→</span></button><span>ИЛИ</span>'}<label>Код комнаты<input id="room-code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="6 символов" value="${roomEscape(code)}"></label><button class="${code?'room-primary':''}" data-action="roomJoin">Присоединиться</button>${code?'<button data-action="roomCreate">Создать другую комнату</button>':''}</div><p class="room-help">${info?.hosted?'Псевдоним увидят участники комнаты. Можно оставить «Игрок».':'В одной сети Wi-Fi откройте на всех устройствах адрес компьютера с игрой.'}</p>${info?.addresses?.length?`<div class="room-addresses">Адрес для телефона${info.addresses.map(address=>`<a href="${roomEscape(address)}">${roomEscape(address)}</a>`).join('')}</div>`:''}<p class="room-error" role="status"></p></section></main>`;
 return grandLobby(snapshot,connected);
}
export function roomBadge(s){const n=s.network;if(!n)return '';const you=s.players[n.viewer],actor=s.players[actionPlayerId(s)],present=n.members.find(m=>m.id===actor.id)?.connected!==false;
 const done=s.phase==='finished';
 return `<button class="room-game-badge ${n.connected||done?'':'offline'}" data-action="roomInfo" aria-label="Сетевая партия, комната ${n.code}"><span>● ${n.code}</span><strong>${done?'Партия завершена':!n.connected?'Восстанавливаем связь…':!present?'Ожидаем подключения: '+PERSONAS[actor.persona].short:'Вы — '+PERSONAS[you.persona].short}</strong></button>`;
}

// No additional handlers are needed. The tab controls also work after a reconnect.
export function roomInfoContent(data,state){
 const yourName=state.players[data.you]?.name||'выбранного героя';
 const row=m=>`<li><strong title="${roomEscape(m.name)}">${roomEscape(m.name)}</strong><small class="${m.connected?'online':'offline'}">${m.connected?'На связи':'Нет связи'}</small></li>`;
 const action=(id,label)=>`<button data-action="${id}" class="secondary">${label}</button>`;
 return `<div class="room-notice">
    <p>Комната <strong>${roomEscape(data.code)}</strong> · ваш герой — ${roomEscape(yourName)}</p>
    <div class="archive-filter" role="group" aria-label="Сведения о комнате">
     <label><input type="radio" name="room-page" value="people" checked><span>Игроки · ${data.members.length}</span></label>
     <label><input type="radio" name="room-page" value="reconnect"><span>Как вернуться</span></label>
    </div>
    <ul>${data.members.map(row).join('')}</ul>
    <div class="room-resume-help">
     <p>Соперники продолжают игру, пока открыто меню. Решение вне очереди увидит только тот, кто должен его принять.</p>
     <p>Место сохранено в этом браузере. Откройте игру или ссылку комнаты, чтобы вернуть героя, карты и текущий ход.</p>
     <p>После обрыва связи игра подключится сама. Партия хранится семь дней после последнего действия.</p>
    </div>
    <div class="room-shortcuts">
     ${action('roomCopy','Скопировать приглашение')}${action('rules','Правила игры')}
     ${action('settings','Настройки')}${action('world','Мир кампании')}${action('roomBack','В главное меню')}
    </div>
 </div>`;
}
