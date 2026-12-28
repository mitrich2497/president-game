import {canControl,CITY_BY_ID,getVotes,money} from './engine.js';
import {arrivalCityOptions} from './arrival-ui.js';
import {deckEscape as esc} from './deck-folio.js';

const scenery={
 1:'./assets/reference-v16/moscow-panorama.png',
 5:'./assets/reference-v30/yaroslavl-panorama.png',
 17:'./assets/turn-scenes/kaliningrad.webp'
};

const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h19m-7-6 7 6-7 6"/></svg>';
const lock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v4"/></svg>';
const warning='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.3 4.3Q12 1 13.7 4.3L22 19q1 2-1.5 2h-17Q1 21 2 19Z"/><path d="M12 10v4m0 3v.1" stroke="#132421" stroke-width="2.5" stroke-linecap="round"/></svg>';
const panorama=position=>scenery[position]||`./assets/board-tiles/city-${position}.webp`;
export function cityOfferArt(position){
 return CITY_BY_ID[position]?[panorama(position)]:[];
}

function metric(label,symbol,before,after,icon){
 const unit=after?.match(/ (?:млн|млрд) ₽$/)?.[0];
 const previous=unit&&before.endsWith(unit)?before.slice(0,-unit.length):before;
 const change=after&&after!==before;
 return `<div class="offer-metric">
  <span>${icon(symbol)}${label}</span>
  <b>${change?`<em>${esc(previous)}</em>${arrow}`:''}${esc(after??before)}</b>
 </div>`;
}

export function cityOffer(s,{icon,busy=false}){
 if(s.phase!=='decision'||s.decision?.kind!=='city')return '';
 const player=s.players[s.current],position=player.position,city=CITY_BY_ID[position];
 if(!city||s.regions[position])return '';
 const [offer]=arrivalCityOptions(s);
 if(!offer)return '';
 const local=canControl(s),disabled=busy||!local;
 const canRollAgain=s.extraRoll&&!player.airportPending&&!player.jail&&!player.skip;
 const art=panorama(position);
 const shortfall=offer.cost>player.cash?'Не хватает '+money(offer.cost-player.cash):'';
 const payment=offer.allowed?offer.payment:city.levels.base.money_million_rub;
 return `<section class="city-offer" data-short="${!!shortfall}" aria-label="Открытие кампании">
  <div class="offer-place" style="--city:url(${art})">
   <div class="offer-identity" data-long="${city.city.length>9}">
    <span>Клетка ${String(position).padStart(2,'0')} · Свободный город</span>
    <h1>${esc(city.city)}</h1>
   </div>
   <div class="offer-price">Открытие<b>${money(offer.cost)}</b></div>
   <button type="button" class="offer-details" data-action="cityDetails" data-position="${position}" aria-label="Подробнее о городе · ${esc(city.city)}"></button>
  </div>
  <div class="offer-contract">
   ${shortfall?'':'<div class="rp-rule">После открытия</div>'}
   ${metric('Голоса','people',getVotes(s,player.id)+'%',offer.allowed?offer.votes+'%':null,icon)}
   ${metric('Бюджет','coins',money(player.cash),offer.allowed?money(offer.cash):null,icon)}
   ${shortfall?`<div class="offer-cost">${icon('flag')}Открытие<b>${money(offer.cost)}</b></div>
    <div class="offer-shortfall">${warning}${shortfall}</div>`:''}
   <div class="offer-payment"><strong>+${money(payment)}</strong> за остановку соперника</div>
  </div>
  <div class="offer-actions main-command">
   <button type="button" class="offer-buy offer-primary" data-action="buy" data-position="${position}" ${disabled||!offer.allowed?'disabled':''}>${shortfall?`${lock}<span>${offer.label}</span><b>${shortfall}</b>`:offer.label}</button>
   <button type="button" class="offer-pass${shortfall?' offer-primary':''}" data-action="end" ${disabled?'disabled':''}>${canRollAgain?'Бросить ещё раз':'Отказаться'}</button>
  </div>
 </section>`;
}
