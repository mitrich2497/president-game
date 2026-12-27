import {canControl,CITY_BY_ID,getVotes,money} from './engine.js';
import {arrivalCityOptions} from './arrival-ui.js';
import {deckEscape as esc} from './deck-folio.js';

const scenery={
 1:'./assets/reference-v16/moscow-panorama.png',
 5:'./assets/reference-v30/yaroslavl-panorama.png',
 17:'./assets/turn-scenes/kaliningrad.webp'
};

const arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12h19m-7-6 7 6-7 6"/></svg>';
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
 const payment=offer.allowed?offer.payment:city.levels.base.money_million_rub;
 return `<section class="city-offer" aria-label="Открытие кампании">
  <div class="offer-place" style="--city:url(${art})">
   <div class="offer-identity" data-long="${city.city.length>9}">
    <span>Клетка ${String(position).padStart(2,'0')} · Свободный город</span>
    <h1>${esc(city.city)}</h1>
   </div>
   <div class="offer-price">${offer.allowed?'Вложение':'Мало средств'}<b>${money(offer.cost)}</b></div>
   <button type="button" class="offer-details" data-action="cityDetails" data-position="${position}" aria-label="Подробнее о городе · ${esc(city.city)}"></button>
  </div>
  <div class="offer-contract">
   <div class="rp-rule">${offer.allowed?'После открытия':'Сейчас'}</div>
   ${metric('Голоса','people',getVotes(s,player.id)+'%',offer.allowed?offer.votes+'%':null,icon)}
   ${metric('Бюджет','coins',money(player.cash),offer.allowed?money(offer.cash):null,icon)}
   <div class="offer-payment"><strong>+${money(payment)}</strong> за остановку соперника</div>
  </div>
  <div class="offer-actions main-command">
   <button type="button" class="offer-buy" data-action="buy" data-position="${position}" ${disabled||!offer.allowed?'disabled':''}>${offer.label}</button>
   <button type="button" class="offer-pass" data-action="end" ${disabled?'disabled':''}>${canRollAgain?'Бросить ещё раз':'Отказаться'}</button>
  </div>
 </section>`;
}
