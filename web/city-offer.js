import {canControl,CITY_BY_ID,getVotes,money,PERSONAS} from './engine.js';
import {arrivalCityOptions,arrivalIdentity} from './arrival-ui.js';
import {CAMPAIGN_COLORS} from './campaign-ui.js';
import {deckEscape as esc} from './deck-folio.js';
import {CITY_THUMBNAILS} from './design-assets.js';
import {DISTRICT_STYLE} from './emblems.js';
import {referenceCorners} from './reference-art.js';

const districts=['ЦФО','СЗФО','ПФО','ЮФО','СКФО','УФО','СФО','ДФО'];
const scenery={
 1:'./assets/reference-v16/moscow-panorama.png',
 5:'./assets/reference-v30/yaroslavl-panorama.png',
 17:'./assets/turn-scenes/kaliningrad.webp'
};
const marks={
 arrow:'M2 12h19m-7-6 7 6-7 6',
 back:'M22 12H3m7-7-7 7 7 7',
 pin:'M12 22S4.5 14.2 4.5 9.5a7.5 7.5 0 1 1 15 0C19.5 14.2 12 22 12 22Zm0-9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
 pen:'M3 22l6-7m-3 4-1-7 10-7 4 4-7 10H6Zm7-12 4 4m-2-6 3-3 4 4-3 3M9 13a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0Z',
 wallet:'M3 7h18v14H3Zm0 0V5l13-3v5m5 4h-6a3 3 0 0 0 0 6h6m-5-3h.1'
};
const mark=name=>`<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${marks[name]}"/></svg>`;
const ornament='<svg viewBox="0 0 48 16" fill="currentColor" aria-hidden="true"><path d="M24 1 29 8 24 15 19 8Zm-6.5 7Q12 1 8 4q5 0 6 4Q7 8 3 6L0 8q7 4 17.5 0Zm13 0Q36 1 40 4q-5 0-6 4 7 0 11-2l3 2q-7 4-17.5 0Z"/></svg>';

const neighbours=city=>Object.values(CITY_BY_ID).filter(entry=>entry.district_on_board===city.district_on_board);
const panorama=position=>scenery[position]||`./assets/board-tiles/city-${position}.webp`;
export function cityOfferArt(position){
 const city=CITY_BY_ID[position];
 if(!city)return [];
 return [panorama(position),'./assets/federal/crests.webp',
  ...neighbours(city).map(entry=>CITY_THUMBNAILS[entry.position])];
}
function districtCities(s,city,here){
 return neighbours(city).map(entry=>{
  const selected=entry.position===city.position;
  const owner=s.players[s.regions[entry.position]?.owner];
  const persona=owner&&PERSONAS[owner.persona];
  const status=selected?(here?'Вы здесь':'Текущая клетка'):persona?(persona.name.includes(' II')?persona.name:persona.short):'Свободен';
  return `<button type="button" class="offer-town${selected?' offer-town-current':''}${owner?' offer-town-owned':''}" data-action="cityDetails" data-position="${entry.position}" ${selected?'aria-current="location"':''} ${owner?`style="--offer-owner:${CAMPAIGN_COLORS[owner.id]}"`:''}>
   <img alt="" src="${CITY_THUMBNAILS[entry.position]}" draggable="false">
   <strong>${esc(entry.city)}</strong><span>${selected?mark('pin'):owner?'<i aria-hidden="true"></i>':''}${esc(status)}</span>
  </button>`;
 }).join('');
}

function metric(label,symbol,before,after,icon){
 const shown=after??before;
 const match=shown.match(/^(.+?)(\s(?:млн|млрд) ₽|%)$/);
 const value=match?.[1]??shown;
 const unit=match?.[2]??'';
 const previous=unit.startsWith(' ')&&before.endsWith(unit)?before.slice(0,-unit.length):before;
 return `<div class="offer-metric offer-${symbol}">${icon(symbol)}<span>${label}</span>
  <div class="offer-change">${after&&after!==before?`<span>${esc(previous)}</span>${mark('arrow')}`:''}<b>${esc(value)}<small>${esc(unit)}</small></b></div>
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
 const district=districts.indexOf(city.district_on_board);
 const longTitle=city.city.length>13;
 const investment=offer.allowed?'Вложение':'Недостаточно средств';
 return `<section class="city-offer" aria-label="Открытие кампании" data-arrival-key="${esc(arrivalIdentity(s))}">
  <div class="offer-region">
   <div class="offer-vista">
    <img class="offer-panorama${position===17?' is-kaliningrad':''}" alt="" src="${art}" draggable="false">
    <button type="button" class="offer-back" data-action="expandBoard">${mark('back')}К полю</button>
    <div class="offer-place">
     <span class="offer-shield" aria-hidden="true" style="--shield-x:${district%4*100/3}%;--shield-y:${district>=4?100:0}%"></span>
     <div class="offer-place-copy">
      <div class="offer-label">Клетка ${String(position).padStart(2,'0')} · Свободный город</div>
      <h1${longTitle?' class="offer-long-name"':''}>${esc(city.city)}</h1>
      <p>${DISTRICT_STYLE[city.district_on_board].name}</p>
     </div>
    </div>
   </div>
   <div class="offer-district">
    <h2 class="offer-label">Города округа</h2>
    <div class="offer-mapline" role="group" aria-label="Города округа">${districtCities(s,city,local)}</div>
   </div>
  </div>
  <article class="offer-contract">
   ${referenceCorners()}
   <div class="offer-paper">
    ${referenceCorners()}
    <div class="offer-label">Решение кандидата</div>
    <h2>Открытие кампании</h2>
    <div class="offer-price"><span class="offer-coin" aria-hidden="true"></span><div><span${offer.allowed?'':' class="offer-unavailable"'}>${investment}</span><strong>${money(offer.cost)}</strong></div></div>
    <div class="offer-rule" aria-hidden="true">${ornament}</div>
    <div class="offer-impact">
     ${metric('Голоса','people',getVotes(s,player.id)+'%',offer.allowed?offer.votes+'%':null,icon)}
     ${metric('Бюджет','coins',money(player.cash),offer.allowed?money(offer.cash):null,icon)}
    </div>
    <div class="offer-payment">${mark('wallet')}<div><strong>+${money(city.levels.base.money_million_rub)}</strong><span>за остановку соперника в городе</span></div></div>
   </div>
   <div class="offer-actions main-command">
    <button type="button" class="offer-buy" data-action="buy" data-position="${position}" ${disabled||!offer.allowed?'disabled':''}>${mark('pen')}Открыть кампанию</button>
    <button type="button" class="offer-pass" data-action="end" ${disabled?'disabled':''}>${canRollAgain?'Бросить ещё раз':'Пропустить'}</button>
   </div>
  </article>
 </section>`;
}
