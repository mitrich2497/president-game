import {lawyerBadge} from './campaign-hand.js';
import {actionPlayerId,canControl,cardChoice,CITY_BY_ID,cityVotes,LAWYERS,money,PERSONAS,viewerId} from './engine.js';
import {arrivalCityOptions,arrivalKind,developmentShortfall} from './arrival-ui.js';
import {deckTileLabel,travelDecisionLabel,travelPreview} from './deck-ui.js';
import {deckAsset,deckEscape as esc} from './deck-folio.js';

const divider='<div class="hr" aria-hidden="true"><svg viewBox="0 0 56 12"><path d="M1 6h13l5-3 5 3-5 3-5-3M55 6H42l-5-3-5 3 5 3 5-3M22 6l6-5 6 5-6 5Z" stroke="currentColor" fill="none"/><circle cx="28" cy="6" r="1.7" fill="currentColor"/></svg></div>';
const trim=Array.from({length:4},(_,n)=>'<svg viewBox="0 0 70 70" class="trim t'+n+'" aria-hidden="true"><g fill="none" stroke="currentColor"><path d="M69 2H28Q25 23 2 28V69M51 6H31Q28 26 6 31V52" stroke-width="1.4"/><path d="M22 4C24 10 5 28 4 20S15 22 17 11C19 1 4 1 5 8S10 11 11 7M7 25Q6 35 15 31T18 26M25 7Q35 6 31 15T26 18"/></g><path fill="currentColor" d="M4 13Q18 19 14 4Q13 14 4 13M37 5l7-1 6 1-6 2Z M5 37l-1 7 1 6 2-6Z"/></svg>').join('');
const arrow='<svg class="travel-path" viewBox="0 0 100 18" fill="none" stroke="currentColor" aria-hidden="true"><path d="M1 9H94" stroke-dasharray="3 4" stroke-width="1.6"/><path d="M85 4L97 9L85 14L88 9Z" fill="currentColor"/></svg>';
const number=n=>String(n).padStart(2,'0');
const art=(deck,card)=>deckAsset(deck+'-'+number(card.number));

function picture({caption,title,src,action,label,position,busy},icon){
 return `<button type="button" class="picture" data-action="${action}" ${position===undefined?'':`data-position="${position}"`} aria-label="${esc(label)}" ${busy?'disabled':''} style="--art:url(${src})">
  ${trim}<span class="arrival-light" aria-hidden="true"></span><span class="credit">${esc(caption)}</span><span class="place-name">${esc(title)}</span><span class="brief-info">${icon('info')}</span>
 </button>`;
}

function button({label,action,symbol,disabled,pass=false,position,value,detail},icon){
 return `<button type="button" class="${pass?'pass':'commit'}" data-action="${action}" ${position===undefined?'':`data-position="${position}"`} ${value===undefined?'':`data-value="${value}"`} ${disabled?'disabled':''}>
  ${symbol?icon(symbol):''}<span>${esc(label)}${detail?`<small>${esc(detail)}</small>`:''}</span>
 </button>`;
}

function change(before,after,moneyChange=false){
 if(after===undefined||before===after)return esc(before);
 const unit=moneyChange?before.match(/ (млн|млрд) ₽$/)?.[0]:null;
 const start=unit&&after.endsWith(unit)?before.slice(0,-unit.length):before;
 return `${esc(start)} <span>→</span> <em class="offer-value">${esc(after)}</em>`;
}

function cityBrief(s,icon,busy,disabled){
 const player=s.players[s.current],position=player.position,c=CITY_BY_ID[position],region=s.regions[position];
 const options=arrivalCityOptions(s),forecast=options.find(option=>option.allowed);
 const level=region?.level||'base';
 const citySupport=region?cityVotes(s,position):0;
 const payment=region?c.levels[level].money_million_rub:0;
 const cityArt=position===5?'./assets/reference-v30/yaroslavl-panorama.png':position===1?'./assets/reference-v16/moscow-panorama.png':`./assets/board-tiles/city-${position}.webp`;
 const hero=picture({caption:`${c.district_on_board} · Клетка ${number(position)}`,title:c.city,src:cityArt,action:'cityDetails',label:'Подробнее: '+c.city,position,busy},icon);
 const headline={buy:'Открытие кампании',buildHQ:'Строительство штаба',buildOffice:'Региональное отделение'};
 const selected=forecast||options[0];
 const heading=selected?headline[selected.action]:{base:'Влияние',headquarters:'Предвыборный штаб',regional_office:'Региональное отделение'}[level];
 const paper=`<div class="ticket prices">${trim}<div class="cap">${heading}</div>
  <div>${icon('people')}<span>Поддержка</span><b>${change(citySupport+'%',forecast?forecast.cityVotes+'%':undefined)}</b></div>
  <div>${icon('coins')}<span>Плата за остановку</span><b>${change(money(payment),forecast?money(forecast.payment):undefined,true)}</b></div>
 </div>`;
 const d=s.decision;
 const gap=!forecast&&developmentShortfall(s,position);
 const outcome=forecast?`<div class="forecast-cash">
  <span>После ${forecast.action==='buy'?'покупки':'постройки'}</span><b>${icon('coins')}${money(forecast.cash)}</b><i class="lozenge" aria-hidden="true"></i><b>${icon('people')}${forecast.votes}%</b>
 </div>`
  :d.kind==='end'?`<p class="brief-outcome">${esc(d.text||d.title)}</p>`
  :gap?`<p class="brief-outcome brief-shortfall">${gap.label} · ${money(gap.cost)}<br><b>Не хватает ${money(gap.missing)}</b></p>`
  :`<p class="brief-outcome">${options.length?'Недостаточно средств.':'Развитие города сейчас недоступно.'}</p>`;
 const label={buy:'Купить за',buildHQ:'Построить за',buildOffice:'Открыть отделение за'};
 const actionOrder=selected?[selected,...options.filter(option=>option!==selected)]:[];
 const actions=actionOrder.map((option,i)=>button({
  label:label[option.action]+' '+money(option.cost),action:option.action,symbol:option.action==='buy'?'flag':'hq',position,
  disabled:disabled||!option.allowed,pass:i>0,detail:i>0&&option.allowed?`После: ${money(option.cash)} · ${option.votes}%`:''
 },icon)).join('');
 const end=s.extraRoll&&!player.airportPending&&!player.jail&&!player.skip?'Бросить ещё раз':'Завершить ход';
 return `<div class="brief${options.length>1?' brief-multiple':''}">${hero}${paper}${outcome}
  <div class="brief-actions main-command">${actions}${button({label:end,action:'end',disabled,pass:!!actions},icon)}</div>
 </div>`;
}

function routeMark(n){
 const label=deckTileLabel(n);
 const compact=n===12?'Следствие':label;
 return `<div class="route-mark" aria-label="Клетка ${number(n)} · ${esc(label)}"><b>${number(n)}</b><span>${esc(label)}</span>${compact===label?'':`<span class="route-compact" aria-hidden="true">${compact}</span>`}</div>`;
}

function travelBrief(s,icon,busy,disabled){
 const card=s.decision.card;
 const route=travelPreview(s);
 const hero=picture({caption:`Командировка · № ${number(card.number)}`,title:card.name,src:art('travel',card),action:'eventCard',label:`Подробнее о карте «${card.name}»`,busy},icon);
 const ticket=route?`<div class="ticket">${trim}<div class="cap">Маршрут</div><div class="route" aria-label="Маршрут ${number(route.from)} → ${number(route.to)}">${routeMark(route.from)}${arrow}${routeMark(route.to)}</div>
  ${route.income?`<div class="payment">${icon('coins')}<span>За проход «Старта»</span><b>+${money(route.income)}</b></div>`:''}
 </div>`:'';
 const detail=route?.note||card.text;
 return `<div class="brief">${hero}${ticket}<div class="details">${divider}<p>${esc(detail)}</p></div>
  <div class="brief-actions main-command">${button({label:travelDecisionLabel(route),action:'travel',symbol:'compass',disabled},icon)}</div>
 </div>`;
}

function exchangeBrief(s,icon,choice,disabled){
 const actor=s.players[actionPlayerId(s)],card=s.decision.card;
 const heading=`<div class="swap-cover" style="--art:url(${art('travel',card)})"><span class="credit">Командировка · ${esc(card.name)}</span><h2 class="place-name">Обмен карты</h2></div>`;
 if(actor.bot||actor.id!==viewerId(s)){
  return `<div class="brief brief-private">${heading}<p>${esc(PERSONAS[actor.persona].short)} решает, обменять ли карту «Юрист».</p></div>`;
 }
 const choices=cardChoice(s);
 const cards=actor.hand.map((id,i)=>({
  i,card:LAWYERS.find(entry=>entry.id===id),option:choices.find(entry=>entry.value===String(i))
 }));
 const selected=cards.find(entry=>entry.i===choice&&entry.card&&entry.option&&!entry.option.disabled);
 const hand=cards.map(({i,card:held,option})=>{
  if(!held)return '';
  const checked=selected?.i===i;
  return `<button type="button" class="hand-card${checked?' checked':''}" data-action="chooseLawyer" data-index="${i}" aria-pressed="${checked}" aria-label="Выбрать карту «${esc(held.name)}»" aria-describedby="brief-lawyer-${i}" ${disabled||!option||option.disabled?'disabled':''}>
   <span class="hc-art" style="background-image:url(${art('lawyer',held)})">${lawyerBadge(held)}<span aria-hidden="true">${checked?'✓':''}</span></span>
   <span class="brief-card-name">${esc(held.name)}</span>${divider}
   <span class="brief-card-description" id="brief-lawyer-${i}">${esc(held.text)}</span>
  </button>`;
 }).join('');
 return `<div class="brief">${heading}<p class="swap-note">Взамен выпадет случайная карта.</p>
  <div class="hand" aria-label="Ваши карты «Юрист»">${hand}</div>
  <div class="brief-actions main-command">
   ${button({label:selected?'Заменить «'+selected.card.name+'»':'Выберите карту для обмена',action:'cardChoice',value:selected?.i,symbol:'cards',disabled:disabled||!selected},icon)}
   ${button({label:'Оставить обе карты',action:'cardChoice',value:'continue',pass:true,disabled:disabled||!choices.some(entry=>entry.value==='continue'&&!entry.disabled)},icon)}
  </div>
 </div>`;
}

export function turnBrief(s,{busy=false,icon,choice=null}){
 if(s.phase!=='decision')return '';
 const kind=arrivalKind(s),decision=s.decision;
 const disabled=busy||!canControl(s);
 if(kind==='city')return cityBrief(s,icon,busy,disabled);
 if(kind==='travel')return travelBrief(s,icon,busy,disabled);
 if(decision?.kind==='cardChoice'&&decision.deck==='travel'&&decision.purpose==='swap')return exchangeBrief(s,icon,choice,disabled);
 return '';
}
