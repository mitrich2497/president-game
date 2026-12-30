import {AIRPORTS,CITY_BY_ID,TILE_BY_ID,PERSONAS,airportTransferInfo,canControl,cardChoice,cityFee,lapIncome,money,planMove,tileName} from './engine.js';
import {CAMPAIGN_COLORS} from './campaign-ui.js';
import {AVATAR_ASSETS} from './design-assets.js';
import {compactArt} from './asset-variants.js';
import {cardArt,deckEscape as esc} from './deck-folio.js';
import {routeBudget} from './city-budget.js';
import {infrastructureForecast} from './office-advice.js';

const perPage=6;
const number=n=>String(n).padStart(2,'0');
const kind=n=>AIRPORTS.includes(n)?'airport':TILE_BY_ID[n].kind;
const label=n=>CITY_BY_ID[n]?.city||tileName(n)[0]+tileName(n).slice(1).toLowerCase();
const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
function panorama(n,small){
 const type=kind(n);
 if(type==='start')return './assets/turn-scenes/compass.webp';
 if(type==='airport')return './assets/board-tiles/golden-hour.webp';
 const path='./assets/board-tiles/'+(type==='city'?'city-'+n:'tile-'+type)+'.webp';
 return small?compactArt(path):path;
}

// Preview only public information. Never resolve a random event to predict a tile.
export function arrivalHint(s,n,income=0,budget=routeBudget(s,n,income,s.decision.actor)){
 const player=s.players[s.decision.actor],city=CITY_BY_ID[n],region=s.regions[n];
 if(budget.kind==='victory')return budget.label;
 if(s.decision.purpose==='visit')return 'Остановка бесплатна';
 if(budget.rivalWins)return budget.label;
 if(kind(n)==='airport')return airportTransferInfo(s,s.airportMode,player.id).compact;
 if(kind(n)==='infra')return infrastructureForecast(s,n,budget.cash,player.id).compact||'Выбор действия';
 if(city){
  if(!region)return 'Свободный город';
  if(region.owner===player.id)return 'Ваш город';
  return 'Плата · '+money(cityFee(s,n));
 }
 return {
  court:'Возможен иск',lawyer:'Иск или замена карты',
  president:player.persona==='lenin'?'Без пропуска хода':'Пропуск хода',
  swan:'Карта события',travel:'Карта маршрута',start:'Новый круг'
 }[kind(n)];
}

function portrait(p){
 return `<span class="rt-chip" aria-hidden="true"><img src="${AVATAR_ASSETS[p.persona]}" alt="" draggable="false"></span>`;
}
function ticket(s,option,visit,i){
 const actor=s.players[s.decision.actor],id=Number(option.value);
 const p=visit?s.players[s.regions[id].owner]:s.players[id],n=visit?id:p.position;
 const steps=(n-actor.position+48)%48;
 const income=steps?planMove(actor.position,steps).startPasses*lapIncome(s,actor.id):0;
 const budget=routeBudget(s,n,income,actor.id),hint=arrivalHint(s,n,income,budget);
 const stamp=visit&&budget.kind==='victory'?'Победа +':'Старт +';
 const title=label(n),text=[p.name,title,'клетка '+number(n),income?'За Старт +'+money(income):'',hint].filter(Boolean).join('. ');
 return `<button type="button" class="rt-ticket" data-action="cardChoice" data-value="${esc(option.value)}" data-owner="${p.id}" aria-label="${esc(text)}" style="--accent:${CAMPAIGN_COLORS[p.id]}" ${!canControl(s)||option.disabled?'disabled':''} ${i>=perPage?'hidden':''}>
  <img class="rt-place" src="${panorama(n,visit)}" alt="" draggable="false" ${i>=perPage?'loading="lazy"':''}>
  <span class="rt-post"><span>№ ${number(n)}</span>${income?`<b>${stamp}${money(income)}</b>`:''}</span>
  <span class="rt-name">${portrait(p)}<small>${esc(PERSONAS[p.persona].short)}</small><span>${esc(p.name)}</span></span>
  <strong>${esc(title)}</strong>
  <span class="rt-fare">${visit?'':esc(hint)}${arrow}</span>
 </button>`;
}

function filter(owners,count){
 if(owners.length<2)return '';
 return `<div class="rt-filters" role="group" aria-label="Владелец города">
  <button type="button" data-rt-filter="" aria-pressed="true">Все · ${count}</button>
  ${owners.map(p=>`<button type="button" data-rt-filter="${p.id}" aria-label="${esc(p.name)}" title="${esc(p.name)}" aria-pressed="false" style="--accent:${CAMPAIGN_COLORS[p.id]}">${portrait(p)}<span>${esc(PERSONAS[p.persona].short)}</span></button>`).join('')}
 </div>`;
}

export function routeTickets(s,header){
 const {card,purpose}=s.decision,visit=purpose==='visit',options=cardChoice(s);
 const owners=visit?s.players.filter(p=>options.some(o=>s.regions[o.value].owner===p.id)):[];
 const caption=visit?'Выберите город. Остановка бесплатна.':'Выберите, к кому отправиться.';
 return `<route-tickets class="departure-folio route-book rt-${purpose}" data-card="${esc(card.id)}">
  ${header}
  <div class="rt-heading">${cardArt('travel',card)}<h2>${esc(card.name)}</h2><p>${caption}</p></div>
  ${filter(owners,options.length)}
  <section class="rt-grid" aria-label="${visit?'Города соперников':'Маршруты к соперникам'}" data-count="${Math.min(perPage,options.length)}">
   ${options.map((option,i)=>ticket(s,option,visit,i)).join('')}
  </section>
  ${options.length>perPage?`<nav class="rt-pages fp-nav" aria-label="Страницы городов"><button type="button" class="folio-utility" data-rt-step="-1" disabled aria-label="Предыдущие города">‹</button>
   <span role="status">1–${perPage} из ${options.length}</span><button type="button" class="folio-utility" data-rt-step="1" aria-label="Следующие города">›</button></nav>`:''}
 </route-tickets>`;
}

// Filtering and paging affect only this open sheet. The existing cardChoice
// buttons and their values are kept intact for local and online games.
if(globalThis.customElements&&!customElements.get('route-tickets')){
 customElements.define('route-tickets',class extends HTMLElement{
  connectedCallback(){
   this.page=0;
   this.addEventListener('click',this);
   this.addEventListener('keydown',this);
  }
  disconnectedCallback(){
   this.removeEventListener('click',this);
   this.removeEventListener('keydown',this);
  }
  handleEvent(e){
   const filter=e.type==='click'&&e.target.closest('[data-rt-filter]');
   const nav=this.querySelector('.rt-pages');
   if(filter){
    for(const b of this.querySelectorAll('[data-rt-filter]'))b.setAttribute('aria-pressed',String(b===filter));
    this.page=0;
   }else{
    if(!nav||nav.hidden||e.altKey||e.ctrlKey||e.metaKey)return;
    const step=e.type==='click'?Number(e.target.closest('[data-rt-step]')?.dataset.rtStep):{ArrowLeft:-1,ArrowRight:1}[e.key];
    if(!step||nav.querySelector(`[data-rt-step="${step}"]`).disabled)return;
    e.preventDefault();
    this.page+=step;
   }
   const owner=this.querySelector('[data-rt-filter][aria-pressed=true]')?.dataset.rtFilter;
   const tickets=[...this.querySelectorAll('.rt-ticket')];
   const valid=tickets.filter(b=>!owner||b.dataset.owner===owner);
   const start=this.page*perPage,visible=valid.slice(start,start+perPage);
   for(const b of tickets)b.hidden=!visible.includes(b);
   this.querySelector('.rt-grid').dataset.count=visible.length;
   if(nav){
    nav.hidden=valid.length<=perPage;
    nav.querySelector('span').textContent=(start+1)+'–'+(start+visible.length)+' из '+valid.length;
    nav.querySelector('[data-rt-step="-1"]').disabled=start===0;
    nav.querySelector('[data-rt-step="1"]').disabled=start+perPage>=valid.length;
   }
   if(!e.detail&&!filter)visible[0]?.focus({preventScroll:true});
  }
 });
}
