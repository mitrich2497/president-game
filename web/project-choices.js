import {cardChoice,cardInfrastructureCount,projectInfrastructure,projectSupport,CITY_BY_ID,canControl,cityFee,cityVotes,money} from './engine.js';
import {deckEscape as esc,cardArt,chapterDivider} from './deck-folio.js';
import {cityTierShort,ownerReceipts} from './infrastructure-ui.js';
import {reviewButton} from './card-review.js';
import {compactArt} from './asset-variants.js';
import {eventMast} from './swan-scene.js';
import {folioPages} from './folio-pages.js';

const chevron='<svg class="pr-arrow" aria-hidden="true" viewBox="0 0 16 28"><path d="m3 3 10 11-10 11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icons={
 cash:'M2 5c0-3 12-3 12 0S2 8 2 5v12c0 2 5 2.5 7 2M2 9c0 2 5 2.5 7 2M2 13c0 2 4 2.5 7 2M14 5v5M11 12c0-3 11-3 11 0s-11 3-11 0v7c0 3 11 3 11 0v-7m0 3.5c0 3-11 3-11 0',
 received:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM10 18V7h3a3 3 0 0 1 0 6H8m0 2h6',
 vote:'M7 6a3 3 0 1 1 6 0 3 3 0 1 1-6 0ZM3 20v-4a7 5 0 0 1 14 0v4M16 4a3 3 0 1 1 0 5m2 2c3 0 4 2 4 4v4',
 building:'M1 22h22M3 19h18M5 10v9M10 10v9m4-9v9m5-9v9M2 9h20V7L12 2 2 7Z',
 crane:'M1 22h22M4 20V4m3 16V4M2 7h20L9 2 2 7ZM5 9l2 3-3 4 3 4M19 8v5M9 21v-6h5v6m0 0v-8h8v8'
};
const mark=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[k]}"/></svg>`;
function stat(k,label,value){
 return `<span class="pr-stat">${mark(k)}<span>${label}</span><b>${value}</b></span>`;
}
function sites(plan){
 const {placed,next,limit}=plan;
 const buildings=Array.from({length:limit},(_,i)=>
  `<i class="${i<placed?'built':i<next?'new':'vacant'}">${mark(i<placed||i>=next?'building':'crane')}</i>`
 ).join('');
 return `<span class="pr-sites"><span aria-hidden="true">${buildings}</span>${placed} → ${Math.min(next,limit)} из ${limit}</span>`;
}

function projectCaption(s){
 const d=s.decision,p=s.players[d.actor];
 switch(d.purpose){
 case 'legal-infra':case 'infra':{
  const count=cardInfrastructureCount(s,d);
  return [count+' объект'+(count===1?'':'а')+' бесплатно','Выберите город'];
 }
 case 'remove':return [d.deck==='swan'?'Застройщик попадёт под следствие':'Уберите чужой объект','Выберите объект'];
 case 'sabotage':return ['На счету '+money(p.cash),'Как поступить?'];
 default:return [d.context?.remaining>1?'До двух штабов бесплатно':'Штаб бесплатно','Выберите город'];
 }
}

// Values and availability are taken from the same public action state as the turn.
// Earned rent belongs to the current owner. It resets after a takeover.
function projectTicket(s,option){
 const d=s.decision,player=s.players[d.actor],cityId=Number(option.value.split(':')[0]);
 const city=CITY_BY_ID[cityId],region=s.regions[cityId];
 const controls=`type="button" data-action="cardChoice" data-value="${esc(option.value)}" ${!canControl(s)||option.disabled?'disabled':''}`;
 if(!city){
  const keep=option.value==='continue'&&d.purpose==='sabotage';
  return `<button ${controls} class="pr-ticket pr-other">${mark('cash')}<span><strong>${esc(option.label)}</strong>${option.details?`<small>${esc(option.details)}</small>`:keep?'<small>Нет штабов для закрытия</small>':''}</span>${chevron}</button>`;
 }
 const pane=`<img loading="lazy" decoding="async" alt="" draggable="false" src="${compactArt('./assets/board-tiles/city-'+cityId+'.webp')}">`;
 const title=`<strong>${esc(city.city)}</strong>`;
 let extra='',stats='',badge='',tone='',action='';
 if(d.purpose==='infra'||d.purpose==='legal-infra'){
  const plan=projectInfrastructure(s,d.actor,cityId,cardInfrastructureCount(s,d));
  const {amount}=ownerReceipts(region);
  extra=sites(plan);
  action='Объекты';
  if(plan.takeover){tone='pr-take';badge='Перехват'}
  stats=stat('cash','Остановка',money(cityFee(s,cityId)))+stat('received',region.rentPartial?'С обновления':'Доход владельца',amount);
 }else if(d.purpose==='remove'){
  const target=Number(option.value.split(':')[1]);
  const count=region.infrastructure[target];
  extra=`<span class="pr-sites">${mark('crane')} ${count} → ${count-1}</span>`;
  action='Объекты соперника';
  stats=`<span class="pr-builder">${esc(s.players[target].name)}</span><b>Убрать объект</b>`;
 }else{
  const closing=d.purpose==='sabotage'&&player.persona!=='catherine_i';
  const after=closing?'base':'headquarters';
  const votes=cityVotes(s,cityId,d.actor,after)-cityVotes(s,cityId);
  const projection=projectSupport(s,d.actor,votes);
  extra=`<span class="pr-sites">${mark('building')} ${closing?'Закрыть':'Открыть'} штаб</span>`;
  stats=stat('vote','Поддержка',projection.before+' → '+projection.after+'%')+
        stat('cash','Новая плата',money(city.levels[after].money_million_rub));
 }
 const short=city.city.length>13;
 return `<button ${controls} class="pr-ticket ${tone}${short?' pr-long':''}" ${action?'aria-description="'+action+'"':''}>
  <span class="pr-city">${pane}${title}${extra}</span>
  <span class="pr-info">
   <span class="pr-district">${esc(city.district_on_board)} · ${cityTierShort(region)}</span>
   ${badge?`<span class="pr-ribbon">${badge}</span>`:''}
   ${stats}
  </span>
  ${chevron}
 </button>`;
}

export function projectChoices(s){
 const {deck,card,actor,purpose}=s.decision;
 const [caption,prompt]=projectCaption(s);
 const options=cardChoice(s);
 // Skipping the optional reward must not require finding the last page
 // of the city list. Other cash or replacement options keep their details.
 const skip=purpose==='legal-hq'&&options.find(o=>o.value==='continue');
 const tickets=options.filter(o=>o!==skip).map(o=>projectTicket(s,o)).join('');
 const heading=skip?`<div class="pr-optional">
   <h3>${esc(prompt)}</h3>
   <button type="button" data-action="cardChoice" data-value="continue" ${!canControl(s)||skip.disabled?'disabled':''}>${esc(skip.label)}</button>
  </div>`:`<h3>${esc(prompt)}${chapterDivider()}</h3>`;
 return `<article class="swan-scene project-scene" data-deck="${deck}" data-purpose="${purpose}" data-card="${esc(card.id)}">
  ${eventMast(deck,card,s.players[actor])}
  <section class="pr-art">
   ${cardArt(deck,card,{scene:true})}${reviewButton(s,'inline')}
   <div><h3>${esc(card.name)}</h3>${chapterDivider()}<p>${esc(caption)}</p></div>
  </section>
  <section class="pr-body" aria-label="${esc(prompt)}">
   ${heading}
   ${folioPages(`<div class="pr-tickets">${tickets}</div>`,'Страницы вариантов','projects')}
  </section>
 </article>`;
}
