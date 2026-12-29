import {PORTRAIT_ASSETS} from './design-assets.js';
import {referenceCorners} from './reference-art.js';
import {deckEscape} from './deck-folio.js';
import {NEWS_SAMPLE,newsCopy} from './news-ui.js';
import {chipPreview,getChipStyle} from './table-chips.js';

const asset=name=>'./assets/collection-settings/'+name+'.webp';
const tabs=[
 ['audio','Звук'],['news','Новости'],['motion','Анимация'],['chips','Игра']
];
export const SETTINGS_TABS=tabs.map(([id])=>id);
const effects=[
 ['roll','Бросок кубиков'],['draw','Взять карту'],['coinCount','Покупка'],
 ['shuffle','Тасовка'],['cardFlip','Перевернуть карту'],['page','Листать'],
 ['coin','Доход'],['payment','Выплата'],['supportUp','Рост поддержки'],
 ['supportDown','Спад поддержки'],['build','Постройка']
];
const optionList=effects.map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('');
function art(name){
 return '<picture><source media="(max-width:700px) and (orientation:portrait)" srcset="'+asset(name+'-landscape')+'"><img src="'+asset(name)+'" alt="" draggable="false"></picture>';
}
function toggle(action,label,on,attrs='',news=false){
 return '<button class="edition-switch" data-action="'+action+'" aria-label="'+label+'" '+(news?'role="switch" aria-checked':'aria-pressed')+'="'+on+'" '+attrs+'><span></span></button>';
}
function level({key,label,on,action,labelForToggle,value}){
 const percent=Math.round(value*100);
 return `<div class="edition-level"><div class="edition-slider"><label for="${key}-volume"><span>${label}</span><output id="${key}-volume-value">${percent}%</output></label><input id="${key}-volume" type="range" min="0" max="100" step="5" value="${percent}" style="--level:${percent}%" aria-label="Громкость ${key==='effects'?'эффектов':'музыки'}"></div>${toggle(action,labelForToggle,on)}</div>`;
}
function done(s){
 const label=s.origin==='pause'?'Вернуться к игре':'Готово';
 return '<button class="edition-setting-button edition-done" data-action="close">'+label+'</button>';
}
export function effectHint(enabled,volume){
 if(!enabled)return 'Включите звук игры для проверки';
 return volume===0?'Прибавьте громкость эффектов':'';
}
function audioPanel(s){
 const playing=s.playing,music=s.audio.musicEnabled;
 const mute=s.sound?'':'disabled',quiet=s.sound&&s.audio.effectsVolume>0?'':'disabled';
 return `<div class="edition-settings-page edition-sound-page">
  <section class="edition-settings-art edition-record-player">${art('phonograph')}<div class="edition-record-controls"><h3 data-setting-track>${deckEscape(s.track.title)}</h3>
    <div class="edition-playback" aria-label="Музыка кампании">
     <button data-action="musicStep" ${mute} data-direction="-1" aria-label="Предыдущая тема">◀◀</button>
     <button class="edition-play" data-action="previewMusic" ${mute} aria-label="${playing?'Приостановить тему':'Послушать тему'}" aria-pressed="${playing}">${playing?'Ⅱ':'▶'}</button>
     <button data-action="musicStep" ${mute} data-direction="1" aria-label="Следующая тема">▶▶</button>
    </div><small id="music-track-status" role="status">${deckEscape(s.status)}</small>
  </div></section>
  <section class="edition-settings-controls">
   <div class="edition-mixing">
    <button class="studio-master" data-action="settingsSound" aria-label="Звук игры" aria-pressed="${s.sound}">
     <img src="${asset('speaker')}" alt="">Звук игры
     <span class="studio-state" aria-hidden="true">${s.sound?'Вкл.':'Выкл.'}</span>
     <span class="edition-switch" aria-hidden="true"><span></span></span>
    </button>
    ${level({key:'music',label:'Музыка',on:music,action:'settingsMusic',labelForToggle:'Музыкальный фон',value:s.audio.musicVolume})}
    ${level({key:'effects',label:'Эффекты',on:s.audio.effectsVolume>0,action:'settingsEffects',labelForToggle:'Звуковые эффекты',value:s.audio.effectsVolume})}
   </div>
   <div class="edition-audio-cues"><div class="edition-setting-label"><span id="audio-muted-note" role="status">${effectHint(s.sound,s.audio.effectsVolume)||'Проверить звук'}</span></div>
    <div class="edition-effect-buttons" aria-label="Послушать звуки">${[
     ['roll','Кубики','dice'],['draw','Карты','cards'],['coinCount','Монеты','coins']
    ].map(([cue,label,name])=>`<button class="edition-setting-button" data-action="previewSound" ${quiet} data-cue="${cue}"><img src="${asset(name)}" alt=""><span>${label}</span></button>`).join('')}</div>
    <div class="edition-secondary-effects"><select aria-label="Другие звуковые эффекты" data-setting-effect><option value="">Другие звуки</option>${optionList}</select><button class="edition-setting-button" data-action="settingsCuePlay" aria-label="Послушать выбранный звук" disabled>▶</button></div>
   </div>${done(s)}
  </section>
 </div>`;
}
function newsOptions(settings,key,items,title){
 return `<div class="edition-segments" role="group" aria-label="${title}">${items.map(([value,label])=>`<button data-action="newsOption" data-key="${key}" data-value="${value}" aria-pressed="${settings[key]===value}">${label}</button>`).join('')}</div>`;
}
function newsPanel(s){
 const n=s.news;
 return `<div class="edition-settings-page edition-news-page">
  <section class="edition-settings-art edition-newspaper">${art('press')}
   <button class="edition-news-preview" data-action="newsPreview" aria-label="Посмотреть пример сводки"><span class="edition-news-portrait"><img src="${PORTRAIT_ASSETS[NEWS_SAMPLE.persona]}" alt=""></span><span><strong>Сводка новостей</strong><small>${deckEscape(newsCopy(NEWS_SAMPLE).title)}</small></span><b aria-hidden="true">↗</b></button>
  </section>
  <section class="edition-settings-controls news-settings-content">
   <div class="edition-news-options">
    <div class="edition-news-row"><span>Уведомления</span>${toggle('newsOption','Всплывающие уведомления',n.enabled,'data-key="enabled"',true)}</div>
    <div class="edition-news-row"><span>Формат</span>${newsOptions(n,'format',[['full','Полный'],['compact','Краткий']],'Формат сводки')}</div>
    <div class="edition-news-row"><span>События</span>${newsOptions(n,'filter',[['all','Все'],['important','Важные']],'События для сводки')}</div>
    <div class="edition-news-row"><span>Время показа</span>${newsOptions(n,'duration',[[3,'3 с'],[6,'6 с'],[10,'10 с']],'Время показа сводки')}</div>
    <div class="edition-news-row"><span>Звук сводки</span>${toggle('newsOption','Звук уведомлений',n.sound,'data-key="sound"',true)}</div>
   </div>${done(s)}
  </section>
 </div>`;
}
function motionPanel(s){
 return `<div class="edition-settings-page edition-motion-page"><section class="edition-settings-art edition-motion-preview"><img src="./assets/reference-v45/blizzard-decision.jpg" alt=""><div class="edition-motion-demo"><span></span><span></span><span></span><b aria-hidden="true">${chipPreview(getChipStyle(),s.chipPlayer)}</b></div></section>
  <section class="edition-settings-controls"><div class="edition-motion-options"><div class="edition-news-row"><span>Спокойные анимации</span>${toggle('settingsMotion','Спокойные анимации',s.reduced)}</div><p>Переходы короче, фишка движется мгновенно. Учитываются и настройки устройства.</p><button class="edition-setting-button" data-action="settingsMotionPreview">Показать пример</button></div>${done(s)}</section></div>`;
}
function gamePanel(s){
 const choice=(style,label)=>`<button class="chip-option" data-action="chipStyle" data-style="${style}" aria-pressed="${getChipStyle()===style}">
  <span class="chip-sample">${chipPreview(style,s.chipPlayer)}</span>
  <span class="chip-option-name">${label}</span>
  <span class="chip-check" aria-hidden="true"></span>
 </button>`;
 return `<section class="chip-settings">
  <button class="game-forecast-setting" data-action="settingsForecast" role="switch" aria-checked="${s.forecastEnabled===true}" aria-label="Маршруты броска" aria-describedby="forecast-setting-hint">
   <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
    <circle cx="24" cy="24" r="19"/><path d="M24 1v8m0 30v8M1 24h8m30 0h8M34 14l-6 14-14 6 6-14z"/><path d="M34 14l-6 14-8-8z" fill="currentColor"/>
   </svg>
   <span><strong>Маршруты броска</strong><small id="forecast-setting-hint">Показывать кнопку прогноза перед броском.</small></span>
   <span class="edition-switch" aria-hidden="true"><span></span></span>
  </button>
  <div class="edition-setting-label chip-heading">Стиль фишки</div>
  <div class="chip-options" role="group" aria-label="Оформление фишки активного игрока">
   ${choice('cameo','Медальоны')}${choice('mint','Монеты')}
  </div>
  <span class="chip-note">Только на этом устройстве.</span>
  ${done(s)}
 </section>`;
}
export function settingsContent(tab,s){
 const body=tab==='chips'?gamePanel(s):tab==='news'?newsPanel(s):tab==='motion'?motionPanel(s):audioPanel(s);
 return `<article class="edition-settings-shell" data-origin="${s.origin||''}">${referenceCorners()}<header class="edition-settings-head"><h2>Настройки</h2><div class="edition-head-actions"><button class="edition-setting-button edition-master" data-action="helpDesk" title="Помощь" aria-label="Помощь">?</button><button class="edition-setting-button edition-close" data-action="close" aria-label="${s.origin?'Назад':'Закрыть'}">${s.origin?'←':'×'}</button></div></header>
  <nav class="edition-settings-tabs" aria-label="Разделы настроек">${tabs.map(([id,label])=>`<button data-action="settingsTab" data-tab="${id}" aria-pressed="${id===tab}"><span>${label}</span></button>`).join('')}</nav>${body}</article>`;
}
export function settingsEffect(id){return effects.find(([key])=>key===id);}
export function animateMotionPreview(root,reduced){
 const piece=root.querySelector('.edition-motion-demo>b');
 if(!piece)return;
 for(const a of piece.getAnimations())a.cancel();
 const from=piece.dataset.arrived==='yes'?5:1,to=6-from;
 piece.dataset.arrived=to===5?'yes':'no';
 const stops=[from,3,to].map(n=>({left:(100*n/6)+'%',transform:'translateX(-50%)'}));
 piece.animate(stops,{duration:reduced?0:760,easing:'cubic-bezier(.3,.02,.25,1)',fill:'forwards'});
}
