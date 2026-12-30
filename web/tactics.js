import {compactArt} from './asset-variants.js';
import {routeBudget} from './city-budget.js';
import {infrastructureForecast} from './office-advice.js';
import {CITY_BY_ID,TILE_BY_ID,AIRPORTS,planMove,money,cityVotes,tileName,lapIncome} from './engine.js';

export function rollForecast(s){
 if(s.phase!=='ready'||s.airportDice)return [];
 const p=s.players[s.current];
 return Array.from({length:11},(_,i)=>{
  const sum=i+2,ways=6-Math.abs(7-sum),route=planMove(p.position,sum),city=CITY_BY_ID[route.to],region=s.regions[route.to],tile=TILE_BY_ID[route.to];
  const income=route.startPasses*lapIncome(s),budget=routeBudget(s,route.to,income);
  const award=income?'За старт +'+money(income):'';
  let compact=tile?.kind==='president'?(p.persona==='lenin'?'Без пропуска хода':'Пропуск хода'):
   tile?.kind==='court'?'Возможен иск':AIRPORTS.includes(route.to)?'В следующий ход':'';
  const tone=!city?'event':!region?'free':region.owner===p.id?'own':'rival';
  let detail=({start:'Новый круг',lawyer:'Замена карты или судебное дело',swan:'Карта события',travel:'Карта маршрута',infra:'Развитие кампании',president:p.persona==='lenin'?'Встреча без пропуска хода':'Пропуск следующего хода',court:'Соперники смогут обвинить по закрытой карте'})[tile?.kind]||'Пересадка в следующий ход';
  // Start is settled before any action at the destination, including a fee.
  if(budget.kind==='victory')detail=compact=budget.label;
  else if(budget.kind==='open'){
   detail='Вложение · '+money(budget.cost);
   compact='Цена '+money(budget.cost);
  }else if(budget.kind==='owned'){
   detail='Ваша кампания · '+cityVotes(s,route.to)+'%';
   compact='Ваш город';
  }else if(budget.kind==='fee'){
   detail=budget.rivalWins?'Плата '+money(budget.cost)+' · '+budget.label:'Сопернику · '+money(budget.cost);
   compact=budget.rivalWins?budget.label:'Плата '+money(budget.cost);
  }else if(tile?.kind==='infra'){
   const project=infrastructureForecast(s,route.to,budget.cash);
   if(project.text){detail=project.text;compact=project.compact}
  }
  if(p.persona==='kolchak'&&sum<6&&budget.kind!=='victory'){
   const doubled=planMove(p.position,sum*2);
   const next=routeBudget(s,doubled.to,doubled.startPasses*lapIncome(s));
   const alternative=' · ×2 '+(CITY_BY_ID[doubled.to]?.city||tileName(doubled.to));
   if(next.rivalWins&&budget.rivalWins){compact='Оба хода проигрышны';detail=compact+alternative}
   else if(next.rivalWins||next.kind==='victory'){
    compact=next.rivalWins?'Проигрыш при ×2':'Победа при ×2';
    detail+=alternative+(next.rivalWins?' · проигрыш':' · победа');
   }else{
    detail+=alternative;
    if(budget.rivalWins)compact='Без ×2 проигрыш';
   }
  }
  if(award)detail+=' · '+award;
  return {sum,ways,chance:ways/36,position:route.to,path:route.path,startPasses:route.startPasses,name:city?.city||(AIRPORTS.includes(route.to)?'Аэропорт':tile.name.charAt(0)+tile.name.slice(1).toLowerCase()),tone,detail,compact,award};
 });
}

export function routeArt(pos){
 if(AIRPORTS.includes(pos))return './assets/reference-v45/airport-terminal.jpg?width=896';
 if(CITY_BY_ID[pos])return './assets/board-tiles/city-'+pos+'.webp';
 const kind=TILE_BY_ID[pos]?.kind;
 return kind==='start'?'./assets/salon/itinerary.webp':compactArt('./assets/edition/'+kind+'.webp');
}
const number=n=>String(n).padStart(2,'0');
const percent=f=>(f.chance*100).toFixed(1).replace('.',',')+'%';
export function forecastPanel(s,sum=7){
 const forecasts=rollForecast(s),f=forecasts.find(x=>x.sum===sum)||forecasts[5];if(!f)return '';
 const pos=s.players[s.current].position,from=tileName(pos).toLowerCase();
 const {detail,compact,award:income}=f;
 const steps=f.sum+' '+(f.sum>=5?'шагов':'шага');
 return `<section class="rp-route" aria-label="Маршруты броска">
  <div class="rp-hero" style="--scene:url(${routeArt(f.position)})" aria-live="polite">
   <span class="rp-art" aria-hidden="true"></span>
   <div class="rp-origin" data-long="${from.length>10}"><span>${from}</span><b> · ${number(pos)}</b><i></i> ${steps}</div>
   <div class="rp-address"><span><small>Клетка ${number(f.position)}</small><em>${number(f.position)}</em><b class="rp-name" data-long="${f.name.length>12}">${f.name}</b></span>
   <span class="rp-odds">${percent(f)}<small>${f.ways} из 36</small></span></div>
   <div class="rp-detail" data-wrap="${detail.length>39}">${detail}</div>
   ${compact||income?`<div class="rp-compact">${compact}${income?'<b>'+income+'</b>':''}</div>`:''}
  </div>
  <div class="rp-stepper" role="group" aria-label="Сумма двух кубиков">
   <button data-action="forecastStep" data-sum="${f.sum-1}" aria-label="На шаг меньше" ${f.sum===2?'disabled':''}>−</button>
   <span><strong>Прогноз · ${steps}</strong><small>Бросок случайный</small></span>
   <button data-action="forecastStep" data-sum="${f.sum+1}" aria-label="На шаг больше" ${f.sum===12?'disabled':''}>+</button>
  </div>
  <div class="rp-distro">
   <div class="rp-rule">Прогноз · бросок случайный</div>
   <div class="rp-options" role="group" aria-label="Сумма двух кубиков">${forecasts.map(x=>`<button data-action="forecastSum" data-sum="${x.sum}" aria-pressed="${x.sum===f.sum}" aria-label="${x.sum}, ${x.name}, ${percent(x)}" style="--odds:${x.ways/6}"><i></i><span>${x.sum}</span></button>`).join('')}</div>
  </div>
 </section>`;
}
