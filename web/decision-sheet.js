import {AVATAR_ASSETS} from './design-assets.js';
import {compactArt} from './asset-variants.js';

const decisionPaths={
 x:'M6 6 18 18M6 18 18 6',full:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 left:'M15 5 8 12 15 19',right:'M9 5 16 12 9 19',check:'M4 13 9 18 20 6',
 arrow:'M3 12H21M15 6 21 12 15 18',exchange:'M3 7H20L16 3M21 17H4L8 21',
 cards:'M5 19 2 4 15 2 16 5M7 21 10 6 22 8 19 23ZM14.5 11 17 14.5 14 18 12 14Z',
 plus:'M4 12H20M12 4V20',minus:'M4 12H20',equal:'M4 8H20M4 16H20'
};
export const decisionIcon=name=>`<svg viewBox="0 0 24 24" class="dl-ico" aria-hidden="true"><path d="${decisionPaths[name]}"/></svg>`;
export const decisionPortrait=persona=>`<span class="dl-medallion"><img src="${AVATAR_ASSETS[persona]}" alt=""></span>`;
export const decisionRule=`<span class="dl-rule" aria-hidden="true"><svg viewBox="0 0 80 20"><g stroke="currentColor" fill="none" stroke-width="1.2"><path d="M1 10Q19 10 26 15 33 20 37 10 32 0 26 5 20 10 26 11 31 12 30 9M79 10Q61 10 54 15 47 20 43 10 48 0 54 5 60 10 54 11 49 12 50 9M40 1 48 10 40 19 32 10Z"/><path d="M40 6 44 10 40 14 36 10Z" fill="currentColor"/></g></svg></span>`;
export const decisionSeal=`<span class="dl-seal">${decisionIcon('check')}</span>`;

export function decisionSheet({kind,art,tag,title,description,persona,name,round,body,review=''}){
 return `<section class="decision-sheet dl-${kind}">
  <div class="dl-backdrop" style="--art:url('${compactArt('./assets/'+art)}')"></div>
  <div class="dl-scene-corners"></div>
  <div class="dl-studio">
   <header class="dl-mainhead">
    ${review||`<div class="dl-kicker"><i></i>${tag}</div>`}<h1>${title}</h1><p>${description}</p>
    <div class="dl-toolbar">
     <div class="dl-hero-profile">${decisionPortrait(persona)}<span><small>Ваш ход · Раунд ${round}</small><b>${name}</b></span></div>
     <button class="dl-round dl-expand" data-action="toggleFull" aria-label="На весь экран">${decisionIcon('full')}</button>
     <button class="dl-round" data-action="close" aria-label="Закрыть">${decisionIcon('x')}</button>
    </div>
   </header>
   ${body}
  </div>
 </section>`;
}
