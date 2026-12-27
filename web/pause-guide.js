import {PAUSE_TEXT as labels} from './edition-text.js';
import {icon,portrait} from './view.js';
import {referenceCorners} from './reference-art.js';

// Action names remain stable even when the Russian labels or the order change.
// The numbers point to independent illustrations in the 5 × 2 icon sheet.
const shortcuts=[
 ['holdings',0],['log',1],
 ['cards',2],['expandBoard',3],
 ['decks',4],['world',5],
 ['rules',6],['settings',7],
 ['toggleFull',8]
];
// Measured boundaries in the hand-painted 1983 × 793 sprite.
const iconEdges=[[0,425,820,1180,1607,1983],[0,424,782,1190,1550,1983]];
const laurel=`<svg class="pause-wreath" viewBox="-54 -54 108 108" aria-hidden="true">
 <defs>
  <linearGradient id="pause-gold" x2="0" y2="1">
   <stop stop-color="#fff5c3"/><stop offset=".45" stop-color="#fcc857"/>
   <stop offset=".85" stop-color="#a8661a"/><stop offset="1" stop-color="#ffe89e"/>
  </linearGradient>
  <g id="pause-sprig">
   <path d="M0 47A47 47 0 0 1-47 0" fill="none" stroke="#e4a344" stroke-width="1.5"/>
   ${Array.from({length:8},(_,i)=>`<path transform="rotate(${i*11+2})" d="M0 47Q-3 53-10 50Q-7 47 0 47Q-8 47-8 40Q-2 41 0 47" fill="url(#pause-gold)" stroke="#664011" stroke-width=".6"/>`).join('')}
  </g>
 </defs>
 <use href="#pause-sprig"/><use href="#pause-sprig" transform="scale(-1 1)"/>
 <path d="M0 44l4 4-4 5-4-5Z" fill="#ffda86" stroke="#5d3b11"/>
</svg>`;
function shortcut([action,index]){
 const row=Math.floor(index/5),column=index%5,edges=iconEdges[row];
 // Fullscreen sync updates the visible span as well as the accessible name.
 return `<button type="button" class="pause-key" data-action="${action}">
  <i class="pause-art" aria-hidden="true" style="--sprite-x:${edges[column]};--sprite-w:${edges[column+1]-edges[column]};--row:${row}"></i>
  <span${action==='toggleFull'?' data-fullscreen-label':''}>${labels[action]}</span>
 </button>`;
}

export function pauseGuide({name,persona,round,budget,support,network,isolatedTest,storageAvailable}){
 const player=String(name).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const destination=network?['roomInfo',9]:['launch',9];
 const note=network?labels.onlineNote:isolatedTest?labels.testNote:
  storageAvailable?labels.savedNote:labels.temporaryNote;
 const title=network?labels.onlineTitle:labels.title;
 const body=`${referenceCorners()}<div class="turn-menu${network?' is-online':''}">
  <section class="pause-scene">
   <h2>${title}</h2>
   <div class="menu-owner">
   <div class="pause-seal">${portrait(persona)}${laurel}</div>
   <strong${name.length>16?' class="long-name"':''}>${player}</strong>
   <span class="pause-round">${labels.round} ${round}</span>
   </div>
   ${budget!=null&&support!=null?`<div class="pause-figures">
    <span aria-label="Бюджет ${budget}">${icon('coins')}${budget}</span>
    <span aria-label="Поддержка ${support}%">${icon('people')}${support}%</span>
   </div>`:''}
  </section>
  <section class="pause-actions">
  <div class="table-links">${[...shortcuts,destination].map(shortcut).join('')}</div>
  <button type="button" class="pause-key pause-resume" data-action="close"><span>${labels.resume}</span></button>
  <small>${!network&&!isolatedTest&&storageAvailable?'<b aria-hidden="true">✓</b> ':''}${note}</small>
  </section>
 </div>`;
 return {title,body};
}
