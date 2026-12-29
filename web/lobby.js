import {menuImage,narrowMenu,compactArt,builtArt} from './asset-variants.js';
import {characterSelectionScreen,firstBallotPortraits} from './character-selection.js';
import {warmArt} from './art-loading.js';
import {WORLD_ART} from './world-art.js';
import {presentationPlayerId} from './campaign-ui.js';
import {palacePainting} from './palace-art.js';
import {FACTIONS,factionEmblem} from './factions.js';
import {PERSONAS,getVotes,money} from './engine.js';
import {PORTRAIT_ASSETS} from './design-assets.js';
import {portrait,icon} from './view.js';

export function defaultRoster(){return [{persona:'catherine',bot:false},{persona:'nicholas',bot:true}];}
export function resizeRoster(roster,count){
 if(!Number.isInteger(count)||count<2||count>6)return roster;
 const next=roster.slice(0,count).map(p=>({...p}));
 while(next.length<count)next.push({persona:['catherine','nicholas','lenin','stalin','elizabeth','brezhnev'].find(id=>!next.some(p=>p.persona===id)),bot:true});
 return next;
}
export function chooseHero(roster,seat,persona){
 if(!Number.isInteger(seat)||!roster[seat]||!Object.hasOwn(PERSONAS,persona))return roster;
 const other=roster.findIndex(p=>p.persona===persona),old=roster[seat].persona;
 return roster.map((p,i)=>i===seat?{...p,persona}:i===other?{...p,persona:old}:p);
}
// Line engravings on the menu match the city, compass and folio on the table.
const engravings={
 cities:'<path d="M3 32h34M5 29h30M7 29V17h26v12M4 17h32l-5-4H9ZM10 13V9m20 4V9M20 2v3c-2 2-6 3-5 8h10c1-5-3-6-5-8ZM18 29v-7q2-4 4 0v7M11 21v5m4-5v5m10-5v5m4-5v5M14 35h12"/><path d="M7 17h26v2H7ZM3 32h34v1H3Z" fill="currentColor" stroke="none"/>',
 world:'<circle cx="20" cy="20" r="13.8"/><circle cx="20" cy="20" r="16" stroke-opacity=".48"/><path d="m20 1 3 16 16 3-16 3-3 16-3-16-16-3 16-3ZM9 9l8 5m6 12 8 5M9 31l5-8m12-6 5-8"/><path d="M20 2v18l3-3ZM20 38V20l-3 3ZM2 20h18l-3-3Zm36 0H20l3 3Z" fill="currentColor"/>',
 helpDesk:'<path d="M20 12C16 9 10 8 5 9v20c6-1 12 0 15 3 3-3 9-4 15-3V9c-5-1-11 0-15 3Zm0 0v20M5 12H2v20c6-1 12 0 18 2 6-2 12-3 18-2V12h-3M9 14q4 0 7 1.4M9 18q4 0 7 1.4M9 22q4 0 7 1.4M24 24q3-1 7-1"/><path d="M26 10v9l2-2 2 1v-8Z" fill="currentColor" fill-opacity=".4"/>',
 multiplayer:'<circle cx="20" cy="11" r="5"/><path d="M19 19h2c5 0 9 5 9 11v2H10v-2c0-6 4-11 9-11ZM7 28H2v-2q0-9 10-9m16 0q10 0 10 9v2h-5M12 14a4 4 0 1 1 0-7m16 7a4 4 0 1 0 0-7M15 35h10"/>'
};
function menuIcon(name){
 return engravings[name]?`<svg class="ui-icon" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${engravings[name]}</svg>`:icon(name);
}
function morningLight(){
 const avif=menuImage.replace(/\.[^.]+$/,'.avif');
 const dust=Array.from({length:16},(_,i)=>`<i style="--x:${(i*37+11)%97}%;--y:${(i*19+7)%90}%;--delay:${-i*1.7}s"></i>`).join('');
 return `<div class="palace-menu-scene" aria-hidden="true">
   <picture class="panorama-source">
    ${builtArt?`<source media="${narrowMenu}" type="image/avif" srcset="${compactArt(avif)}">
    <source type="image/avif" srcset="${avif}">`:''}
    <source media="${narrowMenu}" srcset="${compactArt(menuImage)}">
    <img class="reference-menu-panorama" src="${menuImage}" alt="" fetchpriority="high" draggable="false">
   </picture>
   <div class="lobby-dust">${dust}</div>
  </div>`;
}
function currentCampaign(s,p){
 return `<button class="palace-save" data-action="resume">${portrait(p.persona)}
  <span><small>${s.phase==='finished'?'Итоги кампании':'Продолжить кампанию'}</small>
   <strong>${p.name}</strong>
   <span>Раунд ${s.round} · ${s.players.length} ${s.players.length>4?'участников':'участника'}</span>
   <span>${money(p.cash)} · Поддержка ${getVotes(s,p.id)}%</span>
  </span>
 </button>`;
}
// Let the current menu finish first. Returning players skip the prologue,
// so never fetch both its scenery and the ballot on the same screen.
function prepareMenuChoice(skipPrologue){
 if(!builtArt||typeof document==='undefined')return;
 requestAnimationFrame(()=>{
  const picture=document.querySelector('.palace-menu .reference-menu-panorama');
  if(!picture)return;
  const ready=()=>{
   if(!picture.isConnected)return;
   warmArt(skipPrologue?firstBallotPortraits:[matchMedia('(orientation:portrait)').matches?WORLD_ART.mobile:WORLD_ART.desktop]);
  };
  if(picture.complete)ready();
  else picture.addEventListener('load',ready,{once:true});
 });
}
export function prepareFirstBallot(){
 if(!builtArt||typeof document==='undefined')return;
 setTimeout(()=>{
  if(document.querySelector('.opening-scene')){
   warmArt([...firstBallotPortraits,'./assets/nomination/ballot.jpg','./assets/nomination/desk.jpg',
    './assets/nomination/insignia.webp','./assets/nomination/miniatures.webp']);
  }
 },250);
}
export function launchScreen(s,{saved=false,sound=false,online=false,previous=false,skipPrologue=false}={}){
 if(!saved&&!online)prepareMenuChoice(skipPrologue);
 const entries=[
  ['multiplayer',online?'Вернуться в комнату':'Играть с друзьями'],
  ...(saved?[['new','Новая кампания']]:[]),
  ['cities','Атлас городов'],['world','Мир кампании'],['helpDesk','Помощь']
 ];
 return `<main class="palace-menu reference-menu salon">
  ${morningLight()}
  <section class="palace-menu-panel">
   <header class="palace-brand">
    <div class="palace-brand-crest">${palacePainting('crest')}</div>
    <h1>ПРЕЗИДЕНТ</h1><p>Предвыборная гонка</p>
   </header>
   ${saved?currentCampaign(s,s.players[presentationPlayerId(s)]):`<div class="palace-invitation">
    <span>16 личностей <i></i> 8 округов <i></i> 2–6 игроков</span>
    <button class="primary" data-action="new">Начать кампанию</button>
   </div>`}
   <nav class="palace-navigation" aria-label="Главное меню">
    ${entries.map(([action,label])=>`<button data-action="${action}">${menuIcon(action==='new'?'flag':action)}<span>${label}</span></button>`).join('')}
   </nav>
   <div class="reference-menu-tools">
    <button data-action="settings">${icon('sliders')} Настройки</button>
    <button data-action="sound" aria-label="${sound?'Выключить':'Включить'} звуки" aria-pressed="${sound}">${icon(sound?'sound':'muted')} Звук</button>
    <button data-action="decks" title="Колоды кампании">${icon('cards')} Колоды</button>
   </div>
   ${previous?'<button class="palace-previous" data-action="previousCampaign">Предыдущая кампания ↗</button>':''}
  </section>
  <footer class="palace-menu-footer"><span>${saved?'Партия сохраняется автоматически':'За одним столом или по сети'}</span></footer>
 </main>`;
}
export function setupScreen(roster,seat,options={}){return characterSelectionScreen(roster,seat,options);}
export function heroesContent(){return `<p class="dialog-lead">Фракции из авторской колоды «Личности». Выберите героя и изучите его игровую способность.</p><div class="archive-filter" role="group" aria-label="Фракции">${Object.entries(FACTIONS).map(([id,f],i)=>`<label><input type="radio" name="archive-faction" value="${id}" ${i===0?'checked':''}><span>${f.name}</span></label>`).join('')}</div><div class="faction-library">${Object.entries(FACTIONS).map(([id,f])=>`<section data-faction="${id}"><header style="--faction-color:${f.color}">${factionEmblem(id)}<div><small>ИСТОРИЧЕСКАЯ ФРАКЦИЯ</small><h3>${f.name}</h3><p>${f.motto}</p></div></header><div class="hero-library">${Object.entries(PERSONAS).filter(([,p])=>p.era===f.name).map(([id,p])=>`<article><img src="${PORTRAIT_ASSETS[id]}" alt="${p.name}" loading="lazy"><div><h3>${p.name}</h3><b>${p.style}</b><button class="hero-archive-link" data-action="world" data-persona="${id}" aria-label="Досье · ${p.name}">Досье ↗</button><p>${p.ability}</p></div></article>`).join('')}</div></section>`).join('')}</div>`;}
