import {CITY_BY_ID,cityFee,cityVotes,getVotes,infrastructureEntries,money} from './engine.js';
import {arrivalCityOptions,developmentShortfall,endTurnLabel} from './arrival-ui.js';
import {cityOfferArt} from './city-offer.js';
import {deckEscape as esc} from './deck-folio.js';
import {referenceCorners} from './reference-art.js';

const stages={base:'Город',headquarters:'Штаб',regional_office:'Отделение'};
const roundMark='<svg viewBox="0 0 42 17" fill="none" stroke="currentColor" aria-hidden="true"><path d="M1 9h37M13 9q-7-8-12-5 5 1 7 5m11 0Q15 3 10 2q2 5 9 7Zm8 0q-4 5-10 5 3-5 10-5ZM31 9l4-4 4 4-4 4Z"/></svg>';
const rule=caption=>`<div class="cp-rule">${roundMark}<strong>${esc(caption)}</strong>${roundMark}</div>`;
const figure=(label,value)=>`<span class="cp-stat"><small>${label}</small><b>${esc(value)}</b></span>`;
const seal=kind=>`<img draggable="false" alt="" src="./assets/works/${kind}.webp">`;

function project(option,position,disabled){
 const hq=option.action==='buildHQ';
 const {votes,payment,cash,cityVotes:localVotes,cost}=option;
 const description=[option.label+' за '+money(cost),'Голоса города '+localVotes+'%',
  'Голоса кампании '+votes+'%','Останется '+money(cash),'За остановку '+money(payment)].join('. ');
 return `<button type="button" class="cp-project" data-action="${option.action}" data-position="${position}"
  aria-label="${esc(description)}" ${disabled||!option.allowed?'disabled':''}>
   ${seal(hq?'pavilion':'standard')}
   <span class="cp-title"><strong>${hq?'Штаб':'Отделение'}</strong> <b>${money(cost)}</b></span>
   <span class="cp-after">${figure('Голоса',votes+'%')}${figure('Бюджет',money(cash))}${figure('Плата',money(payment))}</span>
 </button>`;
}

function status(s,pos,level){
 const player=s.players[s.current],city=CITY_BY_ID[pos],decision=s.decision;
 if(decision.kind==='end'){
  if(decision.title==='Плата сопернику'&&s.regions[pos]&&s.regions[pos].owner!==s.current){
   const recipient=s.players[s.regions[pos].owner];
   return ['Плата за остановку',recipient.name,'−'+money(cityFee(s,pos))+' · Бюджет '+money(player.cash),'rent'];
  }
  if(s.regions[pos]?.owner===s.current){
   const opened=decision.title===city.city+' поддерживает вас';
   if(opened||decision.title==='Штаб открыт'||decision.title==='Региональное отделение'){
    const title=opened?'Кампания открыта':decision.title==='Штаб открыт'?decision.title:'Отделение открыто';
    return ['Итог хода',title,'Голоса '+getVotes(s,player.id)+'% · Бюджет '+money(player.cash),'result'];
   }
  }
  return ['Итог хода',decision.title,decision.text,'result'];
 }
 const gap=developmentShortfall(s,pos);
 if(gap)return ['Стоимость постройки',gap.label+' · '+money(gap.cost),'Не хватает '+money(gap.missing),'short'];
 if(level==='base'&&infrastructureEntries(s,pos).length){
  return ['Строительство штаба','Чужие объекты','Уберите их на клетке «Инфраструктура».','blocked'];
 }
 if(level==='headquarters'&&city.regional_office_cost_million_rub){
  const district=Object.values(CITY_BY_ID).filter(c=>c.district_on_board===city.district_on_board);
  const completed=district.filter(c=>s.regions[c.position]?.owner===s.current&&s.regions[c.position].level!=='base');
  return ['Региональное отделение','Штабы в округе · '+completed.length+' из '+district.length,'Постройте штаб в каждом городе округа.','blocked'];
 }
 return ['Развитие завершено',level==='regional_office'?'Отделение открыто':'Штаб построен',
  'Голоса кампании · '+getVotes(s,player.id)+'%','complete'];
}

// A forecast belongs to one selectable building. In particular, Nicholas II
// can have two prices, two rent amounts and two different outcomes at once.
export function cityPlans(s,{icon,busy,disabled}){
 const player=s.players[s.current],pos=player.position,city=CITY_BY_ID[pos],region=s.regions[pos];
 const level=region?.level,options=arrivalCityOptions(s).filter(option=>option.allowed);
 const [caption,title,detail,kind]=options.length?[options.length>1?'Выберите постройку':'После постройки','','','project']:status(s,pos,level);
 const end=endTurnLabel(s);
 const summary=region?`<div class="cp-now"><b>${stages[level]}</b><span>${icon('people')}${cityVotes(s,pos)}%</span>
  <span>${icon('coins')}${money(cityFee(s,pos))}<span class="cp-fee"> за остановку</span></span></div>`:'';
 return `<section class="city-plans${options.length>1?' brief-multiple':''}" aria-label="${esc(city.city)}" data-kind="${kind}" data-count="${options.length}" data-long="${city.city.length>11}">
  ${referenceCorners()}
  <button type="button" class="cp-scene" data-action="cityDetails" data-position="${pos}" aria-label="Подробнее о городе · ${esc(city.city)}"
   style="--city-art:url(${cityOfferArt(pos)[0]})" ${busy?'disabled':''}>
   <small>${esc(city.district_on_board)} · Клетка ${String(pos).padStart(2,'0')}</small>
   <strong>${esc(city.city)}</strong>${icon('info')}
  </button>
  ${summary}
  ${rule(caption)}
  <div class="cp-commands main-command">
   ${options.length?options.map(option=>project(option,pos,disabled)).join(''):
    `<div class="cp-result">${seal(level==='regional_office'?'standard':level==='headquarters'?'pavilion':'shield')}
      <span><strong>${esc(title)}</strong><span>${esc(detail||'')}</span></span></div>`}
   <button type="button" class="cp-end" data-action="end" ${disabled?'disabled':''}>${end}</button>
  </div>
 </section>`;
}
