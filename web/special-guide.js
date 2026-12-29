import {compactArt} from './asset-variants.js';
import {referenceCorners} from './reference-art.js';

import {SPECIAL_GUIDES,OPEN_RULES} from './edition-text.js';
import {infrastructureEmblem} from './infrastructure-ui.js';
import {money} from './engine.js';

const objects=['bridge','shield','banner','hourglass','dice','train','statue','book'];
function object(name){
 const n=objects.indexOf(name);
 return `<span class="sg-object" style="background-position:${n%4*100/3}% ${Math.floor(n/4)*100}%"></span>`;
}

const infrastructureModes={bridge:'place',shield:'remove',banner:'headquarters'};
function artwork(name,kind){
 if(name==='coin')return '<span class="sg-coin"></span>';
 if(kind==='infra')return infrastructureEmblem(infrastructureModes[name]);
 if(objects.includes(name))return object(name);
 if(name==='bail')return object('dice')+'<span class="sg-coin"></span>';
 const card=`<img class="sg-card" src="./assets/collection-decks/back-${name==='exchange'?'lawyer':name}.webp" alt="" draggable="false">`;
 if(name==='exchange')return card+'<svg class="sg-exchange" viewBox="0 0 100 80" fill="currentColor"><path id="sg-arrow" d="M6 48Q3 16 32 10L32 5L47 10L32 19L32 14Q13 19 15 43L20 39L12 56L1 41Z"/><use href="#sg-arrow" transform="rotate(180 50 40)"/></svg>';
 return card.repeat(name==='lawyer'?2:3);
}
const flourish='<svg class="sg-flourish" viewBox="0 0 100 38" aria-hidden="true" fill="currentColor"><path d="M2 28C28 4 43 14 64 25S91 35 99 30C82 40 71 33 55 27S30 12 2 28M15 30C39 20 57 34 68 35C51 26 33 20 15 30M94 30C76 28 76 9 59 7C42 5 41 16 49 16C53 16 54 12 50 11C56 10 60 17 67 22Q82 33 94 30M90 28C80 23 85 12 70 3Q77 23 90 28M25 14Q32 6 39 8Q34 16 25 14"/></svg>';

export function specialGuide(kind,persona,players,income){
 if(!Object.hasOwn(SPECIAL_GUIDES,kind))return '';
 const {title,subtitle,subtitles,steps,note,bonusNote,rules:[chapter,page]}=SPECIAL_GUIDES[kind];
 const bonus=kind==='start'&&income>1000;
 const tailored=persona==='khrushchev'&&players<3?null:subtitles?.[persona];
 return `${referenceCorners()}<article class="tile-guide sg-${kind}">
  <header class="sg-heading">
   <img class="sg-scene" src="${compactArt(`./assets/edition/${kind}.webp`)}" alt="" draggable="false">
   <h2>${flourish}<span>${title}</span>${flourish}</h2>
   <div class="sg-subtitle">${tailored||subtitle}</div>
  </header>
  <div class="sg-content">
   <ul class="sg-steps">${steps.map(([mark,heading,detail])=>`
    <li><div class="sg-icon sg-icon-${mark}" aria-hidden="true">${artwork(mark,kind)}</div>
     <div class="sg-step"><h3>${mark==='coin'&&income?'+'+money(income):heading}</h3><p>${detail}</p></div>
    </li>`).join('')}
   </ul>
   <aside class="sg-note"><div class="sg-icon sg-icon-book" aria-hidden="true">${object('book')}</div><p>${bonus?bonusNote:note}</p></aside>
   <button type="button" class="sg-rules" data-action="ruleChapter" data-chapter="${chapter}" data-rule-page="${page}">${OPEN_RULES}</button>
  </div>
 </article>`;
}
