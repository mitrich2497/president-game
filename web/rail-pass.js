import {money} from './engine.js';
import {deckTileLabel,travelPrompt,travelPreview} from './deck-ui.js';
import {railPainting,deckEscape as esc} from './deck-folio.js';
import {referenceCorners} from './reference-art.js';

const number=n=>String(n).padStart(2,'0');
const wheel=(x,r)=>`<g transform="translate(${x} ${51-r})">
 <circle r="${r}" fill="currentColor"/><circle r="${r-1.6}" fill="none" stroke="#f8dfa7"/>
 <path d="M-5 0H5M0-5V5m-4-9 8 8m-8 0 8-8" stroke="#f8dfa7" stroke-width=".75"/>
</g>`;
const locomotive=`<svg class="rail-train" aria-hidden="true" viewBox="0 0 134 56" fill="currentColor">
 <path class="rail-smoke" opacity=".72" d="M94 21c-1-8-7-8-8-11-3 1-4-1-5-3-4 3-10 3-13 1-5 2-8 0-9-2-2 2-5 2-7-1-3 0-5-1-6-3 3 2 7-1 10 1 4-4 7 0 9-1 7-5 10 3 15 1 4-2 8-1 8 3 3-1 5 1 5 4 3 0 4 5 1 11Z"/>
 <path d="M8 31h29v11H8zm-3-3h33v2H5zm5 0q1-3 6-4l8-1 9 5M40 43V23h22v20zm-3-21 1-3h25l2 3M62 29q3-3 10-3h24q7 1 7 10l-2 6H61zm8-4v-3q3-6 7 0v3M88 25l-2-9h12l-2 9M84 15v-3h16v3m2 14q0-5 3-5t4 5v4h-7zM6 42h105v3H6zm101 4h6l6 5H98z"/>
 <path fill="#fbe4b7" d="M43 25h5v9h-5zm8 0h6v9h-6zm15 4h25v1H66zm-52 4h18v1H14zm0 3h18v1H14zM43 37h15v1H43z"/>
 <path d="M97 29v11m-14-12v11m-13-11v11" fill="none" stroke="#fae8c1" stroke-width="1.25"/>
 ${wheel(15,4)}${wheel(30,4)}${wheel(48,8)}${wheel(67,8)}${wheel(86,8)}${wheel(100,5)}
 <path stroke="currentColor" stroke-width="1.6" d="M2 52H130M16 55H114M1 43H108"/>
 <path stroke="#f7e0b0" stroke-width="2" d="M47 44 66 46 86 43 96 37"/>
</svg>`;
const edge=`<svg class="rail-border" viewBox="0 0 370 142" preserveAspectRatio="none" fill="none" aria-hidden="true">
 <path vector-effect="non-scaling-stroke" d="M17 3H353Q354 15 366 15V58a13 13 0 0 0 0 26v43q-12 0-13 12H17Q16 127 4 127V84a13 13 0 0 0 0-26V15Q16 15 17 3Z" stroke="#704927" stroke-width="1.3"/>
 <path vector-effect="non-scaling-stroke" d="M19 6H351Q352 17 363 18V56a16 16 0 0 0 0 30v38q-11 0-12 12H19Q18 125 7 124V86a16 16 0 0 0 0-30V18Q18 17 19 6Z" stroke="#976432" stroke-width=".7"/>
</svg>`;

function station(n){
 const name=deckTileLabel(n);
 return `<span class="rail-stop" aria-label="Клетка ${number(n)} · ${esc(name)}">
  <b>${number(n)}</b><span data-long="${name.length>16}">${esc(name)}</span>
 </span>`;
}
function railTicket(route,icon){
 return `<div class="rail-receipt" data-income="${!!route.income}">
  <div class="rail-paper" aria-label="Маршрут ${number(route.from)} → ${number(route.to)}">
   ${edge}
   <small>Маршрут</small>
   <div class="rail-line" aria-hidden="true">
    <svg viewBox="0 0 192 30" fill="none" preserveAspectRatio="none"><path d="M2 27Q96-14 190 27" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-dasharray=".1 8"/></svg>
    ${locomotive}
   </div>
   ${station(route.from)}${station(route.to)}
  </div>
  ${route.income?`<div class="rail-credit">${icon('coins')}<span>За проход «Старта»</span><b>+${money(route.income)}</b></div>`:''}
 </div>`;
}

export function railPass(s,{busy,disabled,icon}){
 const card=s.decision.card,route=travelPreview(s),num=number(card.number);
 const art=railPainting(card);
 const {description,label}=travelPrompt(s,route),detail=route?.note||description;
 return `<section class="rail-pass" aria-label="Командировка" data-payment="${!!route?.income}">
  ${referenceCorners()}
  <button type="button" class="rail-hero" data-action="eventCard"
   aria-label="Подробнее о карте «${esc(card.name)}»" ${busy?'disabled':''} style="--rail-art:url(${art})">
   <small>Командировка · № ${num}</small>
   <strong data-long="${card.name.length>13}">${esc(card.name)}</strong>${icon('info')}
  </button>
  ${route?railTicket(route,icon):''}
  <p class="rail-detail">${esc(detail)}</p>
  <div class="rail-action main-command">
   <button type="button" data-action="travel" ${disabled?'disabled':''}>${icon('compass')}<span>${esc(label)}</span></button>
  </div>
 </section>`;
}
