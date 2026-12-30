import {chipLayout,castingTray,boardChips,chipDefs,tableLights,candidateMedal} from './table-chips.js';
import {compactArt} from './asset-variants.js';
import {civicMark} from './engraving.js';
import {specialGuide} from './special-guide.js';
import {resultBudget} from './round-chart.js';
import {GATES,EXIT_GATES} from './airport-hub.js';
import {airportTransferInfo,canChooseAirportTile,canSwapAfterCourt,canControl,SWAN,cardChoice,cardDieOutcome,cardDieCost,isDieCard,lapIncome} from './engine.js';
import {arrivalIdentity,arrivalKind,developmentShortfall,endTurnLabel} from './arrival-ui.js';
import {audiencePanel} from './audience.js';
import {counselPanel} from './counsel.js';
import {turnIdentity,turnMast,turnRoster,updateTurnMast} from './turn-roster.js';
import {courtChoicePanel} from './court-choice.js';
import {routeBudget} from './city-budget.js';
import {infrastructureForecast} from './office-advice.js';
import {maneuverPanel,maneuverOverlay} from './maneuver.js';
import {cityOffer} from './city-offer.js';
import {reviewButton} from './card-review.js';
import {turnBrief} from './turn-brief.js';
import {deckAsset,swanPainting} from './deck-folio.js';
import {regionMarkers,infrastructureSummary,campaignFlag,ownerReceipts} from './infrastructure-ui.js';
import {DECK_NAMES,deckTileLabel,swanTerms} from './deck-ui.js';
import {rollForecast,forecastPanel,routeArt} from './tactics.js';
import {designedBoard} from './board-design.js';
import {designImage,DESIGN_ASSETS,CITY_ICON_ASSETS,CITY_THUMBNAILS,AVATAR_ASSETS} from './design-assets.js';
import {boardEmblems,emblem,DISTRICT_STYLE} from './emblems.js';
import {premiumBoard} from './concept-board.js';
import {CAMPAIGN_COLORS,pluralRu,presentationPlayerId,actorHeading,currentRoll} from './campaign-ui.js';
import {CITY_ART} from './city-catalog.js';
import {CITIES,TILES} from './data.js';
import {CITY_BY_ID,TILE_BY_ID,AIRPORTS,PERSONAS,planMove,getVotes,money,canHQ,canOffice,tileName,voteTarget,PLAYER_COLORS,cityFee,cityVotes,viewerId,actionPlayerId,infrastructureEntries,infrastructureProtected,infrastructureTurn,infrastructureLimit} from './engine.js';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iconPaths={
 sound:'<path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>',
 muted:'<path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="m17 9 5 6m0-6-5 6"/>',
 sliders:'<path d="M3 5h3m5 0h10M3 12h10m5 0h3M3 19h5m5 0h8"/><circle cx="8.5" cy="5" r="2.5"/><circle cx="15.5" cy="12" r="2.5"/><circle cx="10.5" cy="19" r="2.5"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 dice:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" stroke-width="3"/>',
 cards:'<path d="m3 5 12-2 3 17-12 2Z"/><path d="m8 2 13 4-5 16-4-1"/><path d="m8 9 3-2 3 3-2 4-3-1Z"/>',
 book:'<path d="M3 4h6l3 2 3-2h6v16h-6l-3 2-3-2H3zM12 6v16"/>',
 reset:'<path d="M5 7a8 8 0 1 1-1 8M5 2v5h5"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
 airport:'<path d="m3 14 7-3 1-8h2l1 8 7 3v2l-7-1v4l2 2H8l2-2v-4l-7 1z"/>',
 lab:'<path d="M9 3h6M10 3v7L4 20h16l-6-10V3M8 14h8"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z" fill="currentColor" fill-opacity=".3"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',
 coins:'<ellipse cx="8" cy="5" rx="6" ry="2.5"/><path d="M2 5v14c0 3 12 3 12 0V5M2 9c0 3 12 3 12 0M2 13c0 3 12 3 12 0M2 17c0 3 12 3 12 0M15 10c7-2 8 3 3 4M17 14v7c4 0 5-1 5-3v-7"/>',
 people:'<circle cx="12" cy="5" r="3"/><circle cx="4" cy="8" r="2"/><circle cx="20" cy="8" r="2"/><path d="M8 22V13a4 4 0 0 1 8 0v9ZM1 21v-6a3 3 0 0 1 5-2M23 21v-6a3 3 0 0 0-5-2" fill="currentColor" fill-opacity=".18"/>',
 crown:'<path d="m3 7 4 4 5-7 5 7 4-4-2 12H5ZM6 22h12"/><circle cx="3" cy="5" r="1"/><circle cx="12" cy="2" r="1"/><circle cx="21" cy="5" r="1"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
 flag:'<path d="M5 23V2m0 3c6-4 8 4 16 0v10c-8 4-10-4-16 0"/><circle cx="5" cy="2" r="1"/>',
 hq:'<path d="M3 21h18M5 21V10h14v11M2 10l10-7 10 7M9 21v-6h6v6M12 3V1h6v4h-6"/>',
 scales:'<path d="M12 3v18M5 21h14M3 6h18M5 6 1 15h8ZM19 6l-4 9h8Z"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',
 minus:'<path d="M4 12h16"/>',
 mapOpen:'<path d="M5 10V4h6M19 14v6h-6M5 4l5 5m9 11-5-5"/>',
 fit:'<path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/>'
};
export function icon(name){return `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]||iconPaths.info}</svg>`;}
export function frame(cls=''){return `<span class="metal-frame ${cls}" aria-hidden="true"></span>`;}
export function portrait(persona){return `<span class="portrait"><img src="${AVATAR_ASSETS[persona]||AVATAR_ASSETS.catherine}" alt="" draggable="false"></span>`;}
export function primary(label,action,disabled=false,extra=''){return `<button class="primary gilded" data-action="${action}" ${disabled?'disabled':''} ${extra}>${frame()}<span class="button-content">${({roll:icon('dice'),startGame:icon('crown'),close:icon('compass'),buy:icon('coins'),buildHQ:icon('flag'),buildOffice:icon('flag')})[action]||''}${label}</span></button>`;}
export function secondary(label,action,extra='',disabled=false){return `<button class="secondary" data-action="${action}" ${extra} ${disabled?'disabled':''}>${label}</button>`;}
export function tileRect(t){const x=(t.quadrant.endsWith('R')?558:31)+t.col*124.3,y=(t.quadrant.startsWith('B')?[651,782,906,1030]:[123,249,375,498])[t.row];return {x,y,w:124,h:(t.quadrant.startsWith('B')?[128,121,121,128]:[124,124,120,124])[t.row]};}
export {GATES,EXIT_GATES} from './airport-hub.js';
const spaceRect=pos=>AIRPORTS.includes(pos)?null:tileRect(TILE_BY_ID[pos]);
export function piecePlacement(pos,player,s){
 return chipLayout(s,pos,player,spaceRect(pos));
}
export function point(pos,player=0,s=null){
 const {x,y}=piecePlacement(pos,player,s);
 return {x,y};
}
function diePips(value){
 const pips={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
 return Array.from({length:9},(_,i)=>`<i class="${pips[value].includes(i+1)?'pip':''}"></i>`).join('');
}
export function die(value,rolling=false){
 return `<span class="ivory-die ${rolling?'rolling':''}" role="img" aria-label="Кубик: ${value}">${diePips(value)}</span>`;
}
function cardToss(s,value){
 const player=s.players[actionPlayerId(s)],card=s.decision.card;
 const {delta,summary}=cardDieOutcome(player,card,value,s);
 const rule=cardChoice(s).find(option=>option.value==='roll').details;
 // All six faces belong to one physical die. Opposite faces add up to seven.
 const [right,top]=[null,[2,3],[3,1],[1,2],[2,1],[1,3],[3,2]][value];
 const sides=[right,7-right,top,7-top,7-value].map(n=>`<span class="die-side">${diePips(n)}</span>`).join('');
 return `<section class="dice-theatre card-toss" role="status" aria-label="Бросок одного кубика">
  <div class="toss-player">${turnIdentity(s,true)}</div>
  <div class="dice-stage" aria-hidden="true"><div class="card-cube">${die(value)}${sides}</div></div>
  <div class="dice-copy">
   <div class="dice-before"><strong>${esc(card.name)}</strong><span>${esc(rule)}</span></div>
   <div class="dice-outcome ${delta>0?'bonus':delta<0?'penalty':''}" aria-hidden="true">
    <strong>Выпало ${value}</strong><span>${summary}</span>
   </div>
  </div>
  ${diceSkip}
 </section>`;
}
const diceSkip='<button class="dice-skip" data-action="skipDice">Показать результат</button>';
function boardToss(s,dice,purpose){
 if(!dice)return '';
 if(dice.length===1)return cardToss(s,dice[0]);
 const sum=dice[0]+dice[1],double=dice[0]===dice[1],jail=purpose==='jail';
 const actor=s.players[s.current],maneuver=actor.persona==='kolchak'&&sum<6;
 const outcome=jail?(double?'Дубль':'Без дубля'):sum<5?'шага':'шагов';
 return `<section class="dice-theatre" role="status" aria-label="Бросок кубиков">
  <div class="dice-stage" aria-hidden="true">${dice.map(n=>die(n)).join('')}${castingTray}</div>
  <div class="dice-copy">
   <div class="dice-before"><strong>${jail?'На дубль':'Бросок'}</strong><span>${esc(PERSONAS[actor.persona].short)}</span></div>
   <div class="dice-outcome" aria-hidden="true">
    <strong>${sum}</strong><small>${outcome}</small>
    ${!jail&&(double||maneuver)?'<span>'+(double?'Дубль':'Манёвр')+'</span>':''}
   </div>
  </div>
  ${diceSkip}
 </section>`;
}
export function campaignSeal(office=false){return campaignFlag('nicholas',CAMPAIGN_COLORS[1],office).replace('class="campaign-flag','class="campaign-seal campaign-flag');}
function cityLight({x,y,w,h}){
 const topLeft='M6 36V13Q6 6 13 6H49';
 const bottomRight=`M${w-6} ${h-36}V${h-13}Q${w-6} ${h-6} ${w-13} ${h-6}H${w-49}`;
 return `<g class="city-light" fill="none" pointer-events="none" transform="translate(${x} ${y})" aria-hidden="true">
  <rect class="city-aura" x="4" y="4" width="${w-8}" height="${h-8}" rx="8"/>
  <rect class="city-needle" x="3" y="3" width="${w-6}" height="${h-6}" rx="7" pathLength="100" stroke="#fff9d6" stroke-width="4" stroke-dasharray="7 93"/>
  <rect class="city-light-edge" x="3" y="3" width="${w-6}" height="${h-6}" rx="7"/>
  <path class="city-light-halo city-light-gold" d="${topLeft}"/>
  <path class="city-light-halo city-light-teal" d="${bottomRight}"/>
  <path class="city-light-glint city-light-gold" d="${topLeft}"/>
  <path class="city-light-glint city-light-teal" d="${bottomRight}"/>
  <use href="#hub-spark" transform="translate(24 4) scale(.53)"/>
  <use href="#hub-spark" transform="translate(${w-24} ${h-4}) scale(.4)"/>
 </g>`;
}
function boardHTML(s,selected,ui={}){
 const activePosition=s.players[presentationPlayerId(s)].position;
 const picking=choosingDestination(s)&&canControl(s);
 const tiles=TILES.map(t=>{
  const r=tileRect(t),owned=s.regions[t.n];
  const isCity=t.kind==='city';
  const marker=isCity?` data-city-light="${t.n===activePosition?'current':''}"`:
   t.n===activePosition&&!picking?' data-turn-space=""':'';
  const cityState=marker+(picking?` aria-pressed="${t.n===selected}"`:'');
  const ownership=owned?esc(s.players[owned.owner].name)+(owned.level==='base'?'':' · '+CITY_LEVEL_NAMES[owned.level]):'';
  return `<g class="tile-hotspot ${selected===t.n?'selected':''}" data-tile="${t.n}"${cityState} tabindex="0" role="button" aria-label="${esc(t.name)}${ownership?', '+ownership:''}${owned&&infrastructureEntries(s,t.n).length?', инфраструктура: '+infrastructureEntries(s,t.n).map(x=>s.players[x.player].name+' '+x.count+'/'+infrastructureLimit(s,x.player)).join(', '):''}"><title>${esc(t.name)}${ownership?' · '+ownership:''}</title><rect class="tile-hit" x="${r.x+3}" y="${r.y+3}" width="${r.w-6}" height="${r.h-6}" rx="7"/>${isCity?cityLight(r):''}${regionMarkers(s,t.n,r)}</g>`;
 }).join('');
 const pawns=boardChips(s,spaceRect,esc);
 return `<svg class="board-svg" viewBox="25 117 1037 1047" style="--turn-tint:${CAMPAIGN_COLORS[presentationPlayerId(s)]}" role="group" aria-label="Игровое поле: 24 города и общий аэропорт">${chipDefs}${premiumBoard(Object.fromEntries(TILES.map(t=>[t.n,tileRect(t)])),s.phase==='airport'?-1:s.players[s.current].position,s.regions)}${tiles}<g class="tile-hotspot" data-airport="true" tabindex="0" role="button" aria-label="Аэропорт — правила пересадки"><circle class="tile-hit" cx="541" cy="642" r="112"/></g>${ui.forecast?forecastBoard(s,ui.forecastSum):!ui.moving?maneuverOverlay(s,{tileRect,point:(pos,id)=>point(pos,id,s)}):''}${tableLights}${pawns}</svg>`;
}
function forecastBoard(s,sum=7){
 const all=rollForecast(s),chosen=all.find(f=>f.sum===sum);if(!chosen)return '';
 const p=s.players[s.current],stops=[point(p.position,p.id,s)];let previous=p.position;
 for(const pos of chosen.path){if(AIRPORTS.includes(pos))stops.push(GATES[pos]);else if(AIRPORTS.includes(previous)&&EXIT_GATES[pos])stops.push(GATES[EXIT_GATES[pos]]);stops.push(point(pos,p.id));previous=pos;}
 return `<g class="forecast-board" aria-hidden="true" pointer-events="none"><path class="forecast-path" d="${stops.map((q,i)=>(i?'L':'M')+q.x+' '+q.y).join(' ')}"/><g>${all.map(f=>{const airport=AIRPORTS.includes(f.position),r=airport?{x:492,y:603,w:98,h:80}:tileRect(TILE_BY_ID[f.position]),selected=f.sum===sum;return `<g class="forecast-marker ${f.tone} ${selected?'chosen':''}"><rect x="${r.x+4}" y="${r.y+4}" width="${r.w-8}" height="${r.h-8}" rx="14"/><circle cx="${r.x+r.w-19}" cy="${r.y+47}" r="12"/><text x="${r.x+r.w-19}" y="${r.y+51}" text-anchor="middle">${f.sum}</text></g>`;}).join('')}</g></g>`;
}
export function flightPlan(exit,dice,persona){
 const steps=dice[0]+dice[1];
 const destination=n=>{
  const to=planMove(exit.position,n).to;
  const name=tileName(to);
  return CITY_BY_ID[to]?.city??(name[0]+name.slice(1).toLowerCase());
 };
 if(persona==='kolchak'&&steps<6)return {
  label:'Выбрать манёвр',route:destination(steps)+' или '+destination(steps*2)+' при удвоении'
 };
 return {label:'Пройти '+steps+(steps<5?' шага':' шагов'),route:CITY_BY_ID[exit.city].city+' → '+destination(steps)};
}
function command(s,busy,rolling=false){
 const primary=actionButton;
 const secondary=(text,a,extra,disabled)=>actionButton(text,a,disabled,true,extra);
 const p=s.players[actionPlayerId(s)],disabled=busy||!canControl(s),d=s.decision;let actions='',context='';
 const endLabel=endTurnLabel(s);
 if(s.phase==='finished'){context=`<strong>${esc(s.players[s.winner].name)} побеждает</strong><span>${getVotes(s,s.winner)}% поддержки · ${resultBudget(s.players[s.winner].cash)}</span>`;actions=primary('Итоги партии','results');}
 else if(s.phase==='ready'&&s.airportDice){
  const flight=flightPlan(s.lastExit,s.airportDice,p.persona);
  context='<strong>'+s.lastExit.district+' · '+s.airportDice.join(' + ')+' = '+(s.airportDice[0]+s.airportDice[1])+'</strong><span>'+flight.route+'</span>';
  actions=primary(busy?'Фишка движется…':p.bot?'Ход соперника':flight.label,'airportMove',disabled);
 }
 else if(s.phase==='ready'){actions=primary(busy?(rolling?'Бросок кубиков…':'Фишка движется…'):p.bot?'Ход соперника':'Бросить кубики','roll',disabled);if(!busy&&s.notice)context=`<span>${esc(s.notice)}</span>`;}
 else if(s.phase==='airport'){const political=s.airportMode==='political';context=political?'<span>Дебаты, выборы, Президент или Юрист. По 25% на каждый сектор.</span>':'<span>Крутите колесо. Если выпадет округ, кубики покажут число шагов.</span>';actions=primary(political?'Крутить колесо':'Выбрать направление','airport',disabled);}
 else if(d?.kind==='politicalSwap'){
  context='<strong>Юрист</strong><span>Можно заменить одну карту перед броском.</span>';
  actions=primary('Выбрать карту','swap',disabled)+secondary('Оставить обе','politicalPass','',disabled);
 }
 else if(canSwapAfterCourt(s)){
  if(viewerId(s)===s.current&&!p.bot){
   context='<strong>Вы выиграли дело</strong><span>Можно заменить одну свою карту «Юрист».</span>';
   actions=primary('Выбрать карту','swap',disabled)+secondary(endLabel,'end','',disabled);
  }else context='<strong>Проверка завершена</strong><span>'+esc(p.name)+' решает, менять ли карту «Юрист».</span>';
 }else if(d.kind==='courtAccusation'){
  context=`<strong>Обвинение: ${esc(s.players[d.target].name)}</strong><span>Выберите закрытую карту соперника или откажитесь. Суд может решить дело против вас.</span><small>Решает ${esc(p.name)}.</small>`;
  actions=primary('Обвинить · выбрать карту','courtAccuse',disabled)+secondary('Не обвинять','courtDecline','',disabled);
 }else if(d.kind==='cardChoice'){
  context=`<span>${esc(d.prompt||d.card.text)}</span>`;
  actions=primary(d.purpose==='freedom'?'Выбрать маршрут':'Открыть варианты','eventCard',disabled);
 }else if(d.kind==='swan'){
  const {description,note,reverse,board}=swanTerms(s);
  context=(reverse?'<strong>Поворот судьбы</strong>':'')+`<span>${esc(board||description)}</span>`+(note?`<small>${esc(note)}</small>`:'');
  actions=primary(reverse?'Выбрать бонус':'Открыть событие','eventCard',disabled);
 }else if(d.kind==='travel'){
  context=`<span>${esc(d.card.text)}</span>`;
  actions=primary('Открыть командировку','eventCard',disabled);
 }else{
  // Older saves promised a flight even when another card was still pending.
  const transfer=p.airportPending&&d.kind==='end'&&d.title==='Пересадка в аэропорту';
  context=`<strong>${esc(d.title||deckTileLabel(p.position))}</strong><span>${esc(transfer?airportTransferInfo(s).text:d.text||'')}</span>`;
  if(infrastructureTurn(s)){
   const stop=!d.followup&&infrastructureForecast(s,p.position,p.cash);
   if(!d.followup)context='<span>'+esc(stop.blocked?stop.text:d.text)+'</span>';
   actions=primary(d.followup?'Продолжить':stop.blocked?'Подробнее':'Выбрать действие','infraOpen',disabled)+secondary(endLabel,'end','',disabled);
  }
  else if(d.kind==='lawyerSecond'){context+=`<small>Можно предъявить второй иск другому сопернику.${d.costsPaid?' Повторные издержки оплачивать не придётся.':''}</small>`;actions=primary('Второй иск · способность','sue',disabled)+secondary(endLabel,'end','',disabled);}
  else actions=primary(endLabel,'end',disabled);
 }
 return {actions,context};
}
const turnTrim=[0,1,2,3].map((n)=>'<svg viewBox="0 0 70 70" class="trim t'+n+'"><g fill="none" stroke="currentColor"><path d="M69 2H28Q25 23 2 28V69M51 6H31Q28 26 6 31V52" stroke-width="1.4"/><path d="M22 4C24 10 5 28 4 20S15 22 17 11C19 1 4 1 5 8S10 11 11 7M7 25Q6 35 15 31T18 26M25 7Q35 6 31 15T26 18"/></g><path fill="currentColor" d="M4 13Q18 19 14 4Q13 14 4 13M37 5l7-1 6 1-6 2Z M5 37l-1 7 1 6 2-6Z"/></svg>').join('');
// The map stays in its original SVG coordinate system. Only its frame and controls live here.
function playMap(s,selected,zoom,busy,stagedDice,ui){
 const expanded=!!ui.boardExpanded;
 return `<section class="atlas" aria-label="Игровая карта">
  ${expanded?`<div class="map-turn">${turnIdentity(s)}<button class="back-to-turn" data-action="expandBoard" aria-label="Вернуться к партии">К партии</button></div>`:''}
  <span class="turn-sr" id="movement-status" role="status"></span>
  <div class="board-viewport">
   <div class="board-window ${zoom>1?'zoomed':''}"><div class="board-sizer" style="width:${zoom*100}%">${boardHTML(s,selected,ui)}</div></div>
   ${boardToss(s,stagedDice,ui.dicePurpose)}
  </div>
  <div class="legend">
   <button data-action="airportInfo">${icon('airport')} Вход в аэропорт</button>
   <button data-action="airportInfo">${icon('airport')} Выход к городам</button>
   <div class="mag">
    <button data-action="zoomOut" aria-label="Уменьшить поле" ${zoom===1?'disabled':''}>${icon('minus')}</button>
    <button data-action="zoomReset" aria-label="Поле целиком" title="Поле целиком">${zoom===1?icon('fit'):Math.round(zoom*100)+'%'}</button>
    <button data-action="zoomIn" aria-label="Увеличить поле" ${zoom===2.5?'disabled':''}>${icon('plus')}</button>
    ${expanded?'':'<button data-action="expandBoard" aria-label="Развернуть поле" title="Развернуть поле">'+icon('mapOpen')+'</button>'}
   </div>
  </div>
 </section>`;
}

function turnTitle(s,stagedDice,completed){
 const actor=s.players[presentationPlayerId(s)],roll=currentRoll(s);
 // Old saves only have the final sentence. Never replay a check on restore.
 const face=completed&&(s.cardRoll?.value??Number(/^Выпало ([1-6])\./.exec(s.decision.text)?.[1]));
 const checking=completed||isDieCard(s.decision?.card)||s.cardRoll;
 const dice=stagedDice?.length===1?null:stagedDice||(face?[face]:checking?null:roll?.dice);
 const sum=dice?.reduce((a,b)=>a+b,0)??0,steps=stagedDice||checking?sum:roll?.steps;
 const longer=!stagedDice&&steps>sum;
 return `<header class="turnhead" role="status" aria-atomic="true">
  ${turnIdentity(s)}
  <div class="balance">${icon('coins')} ${money(actor.cash)}</div>
  ${dice?`<div class="throw">${dice.map(n=>die(n)).join('')}<b>${sum}${longer?' → '+steps:''}</b></div>`:`<button class="quick-map" data-action="expandBoard" aria-label="Развернуть поле">${icon('mapOpen')}Всё поле</button>`}
 </header>`;
}

const pairedDice=`<svg class="paired-dice" aria-hidden="true" viewBox="0 0 52 41"><defs><linearGradient id="ebony" x2="0.5" y2="1"><stop stop-color="#177059"/><stop offset="1" stop-color="#03191a"/></linearGradient></defs>
 <g transform="translate(2 10) rotate(-17 13 13)" fill="#fff3cd"><rect x="0" y="0" width="27" height="27" rx="6" fill="url(#ebony)" stroke="#d59f54" stroke-width="1.5"/><circle cx="6" cy="6" r="2"/><circle cx="20" cy="6" r="2"/><circle cx="6" cy="20" r="2"/><circle cx="20" cy="20" r="2"/><circle cx="13" cy="13" r="2"/></g>
 <g transform="translate(21 3) rotate(13 14 14)" fill="#fff3cd"><rect x="0" y="0" width="28" height="28" rx="6" fill="url(#ebony)" stroke="#ffdc8c" stroke-width="1.5"/><circle cx="7" cy="7" r="2.1"/><circle cx="21" cy="21" r="2.1"/></g></svg>`;

function actionButton(label,action,disabled,secondary=false,extra=''){
 const symbol={roll:'dice',airport:'airport',airportChoose:'airport',infraOpen:'hq',sue:'scales',swap:'cards',eventCard:'cards',new:'crown',forecast:'compass'}[action];
 return `<button class="${secondary?'pass':'commit'}" data-action="${action}" ${disabled?'disabled':''} ${extra}>${action==='roll'?pairedDice:symbol?icon(symbol):''}<span>${label}</span></button>`;
}

export const choosingDestination=s=>s.phase==='decision'&&s.decision?.kind==='airportChoice';

function destinationHint(s,position){
 if(CITY_BY_ID[position])return 'Ваш город · '+cityVotes(s,position)+'% поддержки';
 if(TILE_BY_ID[position].kind==='infra')return infrastructureForecast(s,position,s.players[s.current].cash).text||'Выберите действие с объектом.';
 return {
  start:'Без выплаты за проход «Старта».',court:'Соперники смогут вас обвинить.',
  president:s.players[s.current].persona==='lenin'?'Ленин не пропустит ход.':'Вы пропустите следующий ход.',
  swan:'Возьмите карту события.',travel:'Возьмите карту маршрута.',
  lawyer:'Предъявите иск или замените карту.'
 }[TILE_BY_ID[position].kind];
}

function destinationBrief(s,position,busy){
 const active=canControl(s),player=s.players[s.current];
 const tile=active&&canChooseAirportTile(s,position)?TILE_BY_ID[position]:null;
 const number=tile?String(position).padStart(2,'0'):'';
 const title=tile?deckTileLabel(position):'Свободный выбор';
 const src=!tile||tile.kind==='start'?'./assets/collection-airport/flight-apron.webp':
  './assets/board-tiles/'+(tile.kind==='city'?'city-'+position:'tile-'+tile.kind)+'.webp';
 const budget=tile?.kind==='city'?routeBudget(s,position):null;
 const hint=!active?(s.network&&!s.network.connected?'Восстанавливаем связь…':player.name+' выбирает клетку.'):
  tile?destinationHint(s,position):'Выберите клетку на поле или стрелками.';
 const preview=budget?.cost!=null?`<span>${budget.kind==='open'?'Открытие':'Плата'} · ${money(budget.cost)}</span>
   <b class="flight-budget${budget.short?' is-short':''}">${budget.label}</b>`:`<span>${esc(hint)}</span>`;
 const action=active?actionButton(busy?'Перелёт…':'Подтвердить перелёт','airportChoose',busy||!tile,false,tile?'data-position="'+position+'"':''):'';
 const step=(direction,label)=>active?`<button data-action="airportStep" data-step="${direction}" aria-label="${label}" ${busy?'disabled':''}><svg viewBox="0 0 20 24" aria-hidden="true"><path d="M6 3l9 9-9 9" stroke="currentColor" stroke-width="2" fill="none"/></svg></button>`:'';
 return `<div class="brief standard-brief airport-pick" aria-live="polite">
  <div class="picture" style="--art:url(${src})">
   ${turnTrim}<span class="credit"><svg viewBox="0 0 20 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M10 22S2 14 2 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z"/><circle cx="10" cy="9" r="3"/></svg>${tile?'Клетка '+number:'Аэропорт'}</span><span class="place-name">${esc(title)}</span>
  </div>
  <div class="destination-switch">
   ${step(-1,'Предыдущая клетка')}
   <div class="turn-copy">${preview}</div>
   ${step(1,'Следующая клетка')}
  </div>
  ${action?'<div class="turn-actions main-command">'+action+'</div>':''}
 </div>`;
}

// Keep the map and its decoded artwork in place while comparing destinations.
export function updateDestinationPreview(app,s,position){
 const panel=app.querySelector('.airport-choosing .airport-pick');
 if(!panel)return;
 const step=panel.contains(document.activeElement)&&document.activeElement.dataset.step;
 const old=app.querySelector('[data-tile].selected'),next=app.querySelector('[data-tile="'+position+'"]');
 old?.classList.remove('selected');old?.setAttribute('aria-pressed','false');
 next?.classList.add('selected');next?.setAttribute('aria-pressed','true');
 panel.outerHTML=destinationBrief(s,position,false);
 if(step)app.querySelector('.airport-pick [data-step="'+step+'"]')?.focus({preventScroll:true});
}

function goalMeter(symbol,label,current,target,value,goal){
 const fill=Math.max(0,Math.min(100,current/target*100));
 return `<div class="rp-goal"><span>${icon(symbol)} ${label}</span><b>${value}</b> <small>/ ${goal}</small><i aria-hidden="true"><i style="width:${fill}%"></i></i></div>`;
}
function turnHome(s,{title,caption,detail,summary,busy}){
 const p=s.players[s.current],votes=getVotes(s,p.id),target=voteTarget(s);
 const budget=(p.cash/1000).toLocaleString('ru-RU',{maximumFractionDigits:4});
 return `<section class="rp-home">
  <button class="rp-hero" style="--scene:url(${routeArt(p.position)})" ${detail} ${busy?'disabled':''} aria-label="Подробнее — ${esc(title)}">
   <span class="rp-art" aria-hidden="true"></span>
   <i class="rp-info">${icon('info')}</i>
   <span class="rp-address"><span><small>${esc(caption)}</small><b class="rp-name" data-long="${title.length>12}">${esc(title)}</b></span></span>
  </button>
  ${summary?`<div class="rp-notice" role="status">${summary}</div>`:`<div class="rp-goals" data-long="${budget.length>5}">
   <div class="rp-rule">Для победы</div>
   ${goalMeter('people','Голоса',votes,target,votes+'%',target+'%')}
   ${goalMeter('coins','Бюджет',p.cash,15000,budget,'15 млрд ₽')}
  </div>`}
 </section>`;
}
function readyBrief(s,ui,content){
 const show=!!ui.forecast;
 const toggle=ui.forecastEnabled===true?actionButton(show?'Скрыть<em> маршруты</em>':'Маршруты<em> броска</em>','forecast',content.busy,true,
  `aria-label="${show?'Скрыть маршруты':'Маршруты броска'}" aria-pressed="${show}"`):'';
 return `<div class="brief standard-brief turn-ready rp-panel">
  ${show?forecastPanel(s,ui.forecastSum):turnHome(s,content)}
  <div class="turn-actions main-command rp-commands">${content.actions}${toggle}</div>
 </div>`;
}

function standardBrief(s,busy,rolling,ui,completed){
 const pos=s.players[s.current].position,c=CITY_BY_ID[pos],d=s.decision,kind=AIRPORTS.includes(pos)?'airport':TILE_BY_ID[pos]?.kind;
 const hasCard=s.phase==='decision'&&['cardChoice','swan','travel'].includes(d?.kind),deck=hasCard&&(d.deck||d.kind);
 const card=completed||(hasCard?d.card:null);
 const title=card?card.name:kind==='airport'?'Аэропорт':deckTileLabel(pos);
 const art=card?.number?(completed||deck==='swan'?swanPainting(card):deckAsset(deck+'-'+String(card.number).padStart(2,'0'))):
  kind==='infra'?'./assets/works/bridge-mobile.webp':
  pos===5?'./assets/reference-v30/yaroslavl-panorama.png':pos===1?'./assets/reference-v16/moscow-panorama.png':
  c?CITY_ICON_ASSETS[pos]:kind==='start'?'./assets/salon/itinerary.webp':DESIGN_ASSETS[kind]||DESIGN_ASSETS.president;
 const caption=card?DECK_NAMES[completed?'swan':deck]+' · № '+card.number:
  (c?c.district_on_board+' · ':'')+'Клетка '+String(pos).padStart(2,'0');
 const {actions,context}=command(s,busy,rolling);
 const player=completed&&s.cardRoll?s.players[s.cardRoll.player]:null;
 const cost=player?cardDieCost(player,completed):0;
 const detail=kind==='airport'?'data-action="airportInfo"':completed?`data-action="reviewSwan" data-card="${completed.id}"`:hasCard?'data-action="eventCard"':'data-action="cityDetails" data-position="'+pos+'"';
 let summary=context;
 if(completed){
  const recipient=player&&player.id!==s.current?'<strong>'+esc(player.name)+'</strong>':'';
  let note=cost?(s.cardRoll.value>=completed.threshold?'Награда за ':'Нужно ')+completed.threshold+'–6 · −'+money(cost):'';
  if(player&&completed.effect==='vote-die'&&!cost){
   const range=completed.threshold+'–6';
   note=s.cardRoll.value>=completed.threshold?'Награда за '+range+' · карта сохранена':'Для награды нужно '+range+' на кубике';
  }
  summary=recipient+'<span class="ev-check-result">'+esc(d.text)+'</span>'+(note?'<small>'+esc(note)+'</small>':'');
 }
 if(s.phase==='ready'&&!s.airportDice)return readyBrief(s,ui,{actions,title,caption,detail,summary,busy});
 const intro=summary||`<strong>Ваша кампания</strong><span>${busy?'Дождитесь завершения движения.':'Наберите '+voteTarget(s)+'% голосов или соберите 15 млрд ₽.'}</span>`;
 return `<div class="brief standard-brief">
  <button class="picture" ${!card&&kind==='start'?'data-opening':''} style="--art:url(${art})" ${detail} data-motif="${esc(card?.id||kind)}" aria-label="Подробнее — ${esc(title)}" ${busy?'disabled':''}>
   ${turnTrim}<span class="credit">${esc(caption)}</span><span class="place-name">${esc(title)}</span><span class="brief-info">${icon('info')}</span>
  </button>
  <div class="turn-copy" aria-live="polite">${intro}</div>
  <div class="turn-actions main-command">${actions}</div>
 </div>`;
}

function turnOrder(s,busy,stagedDice,ui,selected){
 const completed=s.phase==='decision'&&s.decision?.kind==='end'&&SWAN.find(c=>isDieCard(c)&&
  (s.cardRoll?c.id===s.cardRoll.cardId:c.name===s.decision.title));
 const decision=s.phase==='decision'&&s.decision.kind;
 const folio=decision==='president'?audiencePanel(s,{icon,busy}):
  ['lawyer','reaction'].includes(decision)?counselPanel(s,{icon,busy}):cityOffer(s,{icon,busy});
 const specialized=!folio&&turnBrief(s,{busy,icon,choice:ui.choice});
 const kind=!specialized?'standard':s.decision.kind==='travel'?'journey':s.decision.kind==='cardChoice'?'exchange':'city';
 const scene=arrivalKind(s)||(folio?decision:null),key=arrivalIdentity(s,scene);
 const arrival=key?`data-arrival-key="${key}" data-arrival-kind="${scene}" data-arrival-position="${s.players[s.current].position}"`:'';
 return `<aside class="order ${kind}" ${arrival} aria-label="Панель хода" aria-busy="${busy}">
  ${turnTitle(s,stagedDice,completed)}
  ${choosingDestination(s)?destinationBrief(s,selected,busy):folio||specialized||standardBrief(s,busy,!!stagedDice,ui,completed)}
 </aside>`;
}

function decisionScene(s,busy,ui){
 if(ui.boardExpanded)return null;
 const court=courtChoicePanel(s,{disabled:busy});
 if(court)return {name:'court',panel:court};
 const maneuver=maneuverPanel(s,busy||!canControl(s));
 if(maneuver)return {name:'maneuver',panel:maneuver};
 return null;
}

function turnBody(s,selected,zoom,busy,stagedDice,ui){
 if(ui.forecast&&(ui.forecastEnabled!==true||s.phase!=='ready'||s.airportDice||busy))ui={...ui,forecast:false};
 const training=s.scenario?`<div class="scenario-ribbon"><span>Сценарий: ${{debate:'дебаты',catherine_i:'поворот судьбы Екатерины I',anna:'защита Анны',witte:'ответное развитие Витте',stolypin:'два проекта Столыпина',kirov:'защита Кирова',trotsky:'перехват Троцкого','court-visit':'остановка на судебной клетке','lawyer-deck':'карты «Юрист»','swan-deck':'карты «Чёрный лебедь»','swan-blizzard':'Метель','travel-deck':'карты «Командировка»',kolchak:'манёвр Колчака',milyukov:'событие Милюкова',khrushchev:'иски Хрущёва',kerensky:'ответ Керенского',airport:'аэропорт',yaroslavl:'штаб в Ярославле',rent:'платёж сопернику',infrastructure:'инфраструктура и перехват',multiplayer:'партия на четверых'}[s.scenario]}</span><button data-action="restore">Вернуться к партии ↗</button></div>`:'';
 const scene=decisionScene(s,busy,ui);
 return `${training}
   <div class="playarea${scene?' focus-turn focus-'+scene.name:''}${choosingDestination(s)&&canControl(s)&&!busy?' airport-choosing':''}">
    ${turnRoster(s,{icon,focus:scene?.name})}
    ${playMap(s,selected,zoom,busy,stagedDice,{...ui,moving:busy})}
    ${ui.boardExpanded?'':scene?scene.panel:turnOrder(s,busy,stagedDice,ui,selected)}
   </div>`;
}

export function renderScreen(s,selected,zoom,busy,stagedDice,ui={}){
 return `<main class="game-stage concept-edition arrival-edition ${s.players.length>2?'many-players':''} ${ui.boardExpanded?'board-expanded':''}">
  <div class="study">
   ${turnMast(s,ui,{icon})}
   <div class="turn-body">${turnBody(s,selected,zoom,busy,stagedDice,ui)}</div>
  </div>
 </main>`;
}

// Never detach the toolbar between pointerdown and click on a bot or room
// update. Native click handling then also cancels a drag off the button.
export function renderGameInto(app,s,selected,zoom,busy,stagedDice,ui={}){
 const stage=app.querySelector('.game-stage');
 if(!stage||!!stage.querySelector('.arrival-goal')!==!!s.network||stage.querySelector('.score')?.dataset.seats!==String(s.players.length)){
  app.innerHTML=renderScreen(s,selected,zoom,busy,stagedDice,ui);
  return;
 }
 app.querySelector('.room-connection-note')?.remove();
 stage.querySelector('.save-status')?.remove();
 stage.classList.toggle('board-expanded',!!ui.boardExpanded);
 updateTurnMast(stage.querySelector('.mast'),s,ui,{icon});
 stage.querySelector('.turn-body').innerHTML=turnBody(s,selected,zoom,busy,stagedDice,ui);
}

function cityInfrastructureSheet(s,position){
 const entries=infrastructureEntries(s,position);
 if(!s.regions[position]||(!entries.length&&!(infrastructureTurn(s)&&canControl(s))))return '';
 const label=entries.length?'Объекты соперников · '+entries.reduce((n,x)=>n+x.count,0):'Управление инфраструктурой';
 return `<details class="city-infra-sheet"><summary>${icon('hq')}<span>${label}</span><b>К показателям города</b></summary>${infrastructureSummary(s,position)}</details>`;
}

export function cityDetails(s,position,{interactive=true,previewLevel=null,atlas=!interactive,origin}={}){
 const c=CITY_BY_ID[position];
 if(!c){
  const kind=AIRPORTS.includes(position)?'airport':TILE_BY_ID[position]?.kind;
  const viewer=viewerId(s);
  const guide=specialGuide(kind,s.players[viewer]?.persona,s.players.length,kind==='start'?lapIncome(s,viewer):undefined);
  if(guide)return guide;
  const [chapter,page,text]={
   airport:['airport',0,s.airportMode==='political'?'При точной остановке ход завершается. В начале следующего хода вас ждут дебаты, выборы, Президент или Юрист.':'При точной остановке ход завершается. В начале следующего хода крутите колесо. Для округа шаги покажут кубики на колесе. В других секторах они не учитываются.']
  }[kind]||['turn',0,''];
  return `<div class="special-detail ${kind}">${designImage(kind,'',tileName(position))}<span>ОСОБАЯ КЛЕТКА</span></div><p>${text}</p>${secondary('Открыть правила','ruleChapter',`data-chapter="${chapter}" data-rule-page="${page}"`)}`;
 }
 const r=s.regions[position],p=s.players[s.current];
 const plan=cityActionPlan(s,position,interactive);
 // Browsing another cell must show its actual level, even when the owner could upgrade on a later turn.
 const target=interactive&&(plan.allowed||(s.phase==='decision'&&p.position===position&&['owncity','city'].includes(s.decision?.kind)));
 const preview=cityLevelPreview(s,position,previewLevel||(target?plan.next:null)||(!atlas&&r?.level)||'base',{atlas});
 const showAction=target&&plan.type&&plan.next===preview.level;
 const receipts=!atlas&&r?ownerReceipts(r):null;
 const beforeVotes=r?cityVotes(s,position):0;
 const status=atlas?'Атлас городов':r?(r.owner===viewerId(s)?'Ваша кампания':s.players[r.owner].name):'Свободный город';
 const district=DISTRICT_STYLE[c.district_on_board];
 const compare=!atlas&&r&&preview.level!==r.level;
 const current=!atlas&&r?.level===preview.level;
 const tip=showAction?plan.hint:preview.level==='regional_office'?'Нужны штабы во всех городах округа. Николай II может открыть отделение раньше.':preview.level==='headquarters'?'Штаб повышает поддержку и плату за остановку.':r?'Плату за остановку получает владелец города.':'Откройте кампанию при остановке в этом городе.';
 const back=atlas?'cities':'close';
 const backLabel=atlas?'К атласу':origin==='scene'?'В кабинет':origin==='ledger'?'К городам':origin==='map'?'К карте':'К полю';
 const priceLabel=preview.level==='base'?'Цена кампании':preview.level==='headquarters'?'Цена штаба':'Цена отделения';
 const stepLabels=['Влияние','Штаб','Отделение'];
 const steps=Object.keys(CITY_LEVEL_NAMES).map((id,i)=>{
  const exists=Object.hasOwn(c.levels,id),active=!atlas&&r?.level===id;
  return `<button type="button" data-action="cityLevel" data-position="${position}" data-level="${id}" aria-pressed="${preview.level===id}" aria-controls="city-level-summary" ${exists?'':'disabled'}>${civicMark(id)}<strong>${stepLabels[i]}</strong><small>${exists?(active?'Сейчас · ':'')+cityLevelPreview(s,position,id,{atlas}).votes+'%':'В центре округа'}</small></button>`;
 }).join('');
 const total=getVotes(s,p.id);
 return `<div class="civic-ledger">
 <header class="cl-rail">
 <button class="cl-back" data-action="${back}" aria-label="${backLabel}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12H4M11 5l-7 7 7 7"/></svg>${backLabel}</button>
 <div class="cl-brand">${atlas?'Атлас городов':'Развитие города'}</div>
 ${atlas?'':reviewButton(s,'sheet')}
 ${atlas?'':`<div class="cl-wallet"><img alt="" src="${AVATAR_ASSETS[p.persona]}"><span><small>${actorHeading(s)}</small><b>${esc(p.name)}</b></span><strong>${icon('coins')}${money(p.cash)}</strong><strong>${icon('people')}${total}%</strong></div>`}
 <button class="cl-fit" data-action="toggleFull" aria-label="На весь экран">${icon('fit')}</button>
 </header>
 <div class="cl-panorama" style="--city:url(./assets/board-tiles/city-${position}.webp)" title="${esc(CITY_ART[position]?.motif||c.city)}">
 <div class="cl-marker"><span>${c.district_on_board}</span>Клетка ${String(position).padStart(2,'0')}</div>
 <div class="cl-location"><i class="cl-crest">${emblem(c.district_on_board)}</i><div><h2 data-long="${c.city.length>12}">${c.city}</h2><p>${district.name}</p></div></div>
 <div class="cl-ledger"><span>${esc(status)}<b>${receipts?stepLabels[Object.keys(CITY_LEVEL_NAMES).indexOf(r.level)]:c.city}</b></span><span>${receipts?(r.rentPartial?'С обновления':'За остановки получено'):'Открытие кампании'}<b>${receipts?receipts.amount:money(c.acquisition_cost_million_rub)}</b></span></div>
 </div>
 <section class="cl-plan">
 <header><span>${current?'Текущий уровень':showAction?'План развития':'Просмотр уровня'}</span><h3>${preview.title}</h3></header>
 <div class="cl-steps" role="group" aria-label="Уровень развития города">${steps}</div>
 <div class="cl-terms" id="city-level-summary" aria-live="polite" aria-atomic="true" data-preview-level="${preview.level}">
 <div><span>${icon('people')}Голоса города</span><b>${compare?`<em>${beforeVotes}%</em>`:''}${preview.votes}%</b></div>
 <div><span>${icon('coins')}За остановку</span><b>${compare?`<em>${money(c.levels[r.level].money_million_rub)}</em>`:''}${money(preview.payment)}</b></div>
 <div><span>${icon('hq')}${priceLabel}</span><b>${money(preview.cost)}</b></div></div>
 ${showAction&&plan.allowed?`<div class="cl-future"><span>После ${plan.type==='buy'?'вложения':'постройки'}</span><b>${icon('coins')}${money(p.cash-plan.cost)}</b><b>${icon('people')}${supportAfterDevelopment(s,position,preview.level)}%</b></div>`:`<p class="cl-advice">${tip}</p>`}
 ${showAction?`<button class="cl-primary" data-city-command="true" data-action="${plan.type}" data-position="${position}" ${plan.allowed?'':'disabled'}>${icon('flag')}${plan.label}</button>`:`<button class="cl-primary" data-action="${back}">${atlas?'Вернуться к атласу':'Вернуться на поле'}</button>`}
 </section>${atlas?'':cityInfrastructureSheet(s,position)}</div>`;
}
const CITY_LEVEL_NAMES={base:'Влияние',headquarters:'Предвыборный штаб',regional_office:'Региональное отделение'};
function supportAfterDevelopment(s,position,level){
 // Apply the zero floor only after taking outstanding Swan penalties into account.
 const regions={...s.regions,[position]:{...s.regions[position],owner:s.current,level}};
 return getVotes({...s,regions},s.current);
}
export function cityLevelPreview(s,position,requestedLevel,{atlas=false}={}){
 const c=CITY_BY_ID[position];if(!c)return null;
 const r=s.regions[position],level=Object.hasOwn(c.levels,requestedLevel)?requestedLevel:!atlas&&r?r.level:'base';
 const stats=c.levels[level];
 return {level,title:CITY_LEVEL_NAMES[level],votes:!atlas?cityVotes(s,position,r?.owner??s.current,level):stats.votes_percent,baseVotes:stats.votes_percent,payment:stats.money_million_rub,cost:level==='base'?c.acquisition_cost_million_rub:level==='headquarters'?c.headquarters_cost_million_rub:c.regional_office_cost_million_rub};
}

export function cityActionPlan(s,position,interactive=true){
 const c=CITY_BY_ID[position];if(!c)return {allowed:false};
 const p=s.players[s.current],r=s.regions[position],d=s.decision,decision=s.phase==='decision',at=p.position===position,own=r?.owner===s.current;
 let type=null,next=null,cost=0,condition=false,label='',hint='';
 if(!r){type='buy';next='base';cost=c.acquisition_cost_million_rub;condition=decision&&d?.kind==='city'&&at&&p.cash>=cost;label='Открыть кампанию';hint='Откройте кампанию при остановке в свободном городе.';}
 else if(own&&canOffice(s,position)&&decision&&d?.kind==='owncity'&&at){type='buildOffice';next='regional_office';cost=c.regional_office_cost_million_rub;condition=true;label='Открыть отделение';hint=p.persona==='nicholas'?'Способность Николая II позволяет открыть отделение раньше.':'Все условия для регионального отделения выполнены.';}
 else if(own&&r.level==='base'){type='buildHQ';next='headquarters';cost=c.headquarters_cost_million_rub;condition=decision&&(infrastructureTurn(s)||(d?.kind==='owncity'&&at))&&canHQ(s,position);label='Построить штаб';hint='Штаб доступен при остановке в своём городе или на «Инфраструктуре».';}
 else if(own&&c.regional_office_cost_million_rub&&r.level!=='regional_office'){type='buildOffice';next='regional_office';cost=c.regional_office_cost_million_rub;label='Открыть отделение';hint='Остановитесь в столице округа. Нужны штабы во всех его городах, кроме исключения Николая II.';}
 else hint=own?'Город развит до максимального доступного уровня. Поддержка уже учтена в вашей кампании.':'При остановке здесь вы платите владельцу кампании напрямую.';
 if(type==='buildHQ'&&infrastructureEntries(s,position).length)hint='Сначала уберите чужие объекты на клетке «Инфраструктура».';
 if(type&&p.cash<cost&&(type==='buy'||developmentShortfall(s,position)?.action===type))hint='Не хватает '+money(cost-p.cash)+'.';
 if(!interactive)hint='Просмотр города. Игровые действия доступны во время кампании.';
 else if(p.bot)hint='Сейчас ход компьютерного соперника. Вы можете изучить город.';
 const allowed=!!(type&&condition&&interactive&&!p.bot);
 if(allowed)hint='Поддержка заменяет предыдущий уровень. Платёж соперника поступает владельцу.';
 return {type,next,cost,allowed,label,hint};
}

export function overviewContent(s){return `<div class="overview-intro"><span>${icon('crown')}</span><div><strong>Путь к победе</strong><p><em>${voteTarget(s)}% поддержки</em> или <em>15 млрд ₽</em></p></div><span class="overview-round">РАУНД <b>${s.round}</b></span></div><div class="standings">${s.players.map(p=>`<button style="--seat:${CAMPAIGN_COLORS[p.id]}" class="standing ${s.current===p.id?'current':''}" data-action="candidate" data-player="${p.id}">${portrait(p.persona)}<span class="standing-main"><strong>${p.name}</strong><small>${p.bot?'Компьютер':s.mode==='manual'?'Игрок '+(p.id+1):'Ваша кампания'}${s.current===p.id?' · Сейчас ходит':''}</small><span class="race-meter" aria-hidden="true"><i style="width:${Math.max(0,Math.min(100,getVotes(s,p.id)/voteTarget(s)*100))}%"></i><i style="width:${Math.max(0,Math.min(100,p.cash/150))}%"></i></span></span><span class="standing-stat"><strong>${getVotes(s,p.id)}%</strong><small>${money(p.cash)}</small></span></button>`).join('')}</div><div class="overview-actions">${secondary(icon('list')+' Хроника','log')}${secondary(icon('book')+' Правила','rules')}${secondary(icon('crown')+' Кандидаты и гербы','miniatures')}${secondary(icon('lab')+' Сценарии','demo')}${secondary(icon('reset')+' Новая партия','new')}</div><p class="save-note">Партия автоматически сохраняется в этом браузере.</p>`;}
function closestBuilder(s,position){
 if(infrastructureProtected(s,position))return null;
 return infrastructureEntries(s,position).map(({player,count})=>({
  id:player,count,remaining:infrastructureLimit(s,player)-count
 })).sort((a,b)=>a.remaining-b.remaining)[0]??null;
}
function captureWarning(s,threat){
 if(!threat)return '';
 const {id,count,remaining}=threat,limit=count+remaining;
 const persona=PERSONAS[s.players[id].persona],name=persona.name.length<=11?persona.name:persona.short;
 const segments=Array.from({length:limit},(_,i)=>i<count?'<i class="lit"></i>':'<i></i>').join('');
 return `<span class="capture-warning${remaining===1?' urgent':''}">
  <span class="capture-strip">
   <svg viewBox="0 0 28 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.25"><path d="M14 2c3 3 7 5 12 5-1 12-2 17-12 23C4 24 3 19 2 7c5 0 9-2 12-5Z"/><path stroke-linecap="round" d="M14 10v7m0 4v.4"/></svg>
   Угроза перехвата<span class="capture-meter" aria-hidden="true">${segments}</span>
  </span>
  <span class="capture-info"><span>${esc(name)} · ${count} из ${limit}</span><span>До перехвата ${remaining} ${pluralRu(remaining,'объект','объекта','объектов')}</span></span>
 </span>`;
}
function holdingRow(s,position,region,panoramic=false,threat=closestBuilder(s,position)){
 const city=CITY_BY_ID[position],receipts=ownerReceipts(region);
 const level={base:'Влияние',headquarters:'Штаб',regional_office:'Отделение'}[region.level];
 const label=region.rentPartial?receipts.label:'Получено';
 if(panoramic){
  const scene=position===1?'./assets/reference-v16/moscow-panorama.png'
   :position===5?'./assets/reference-v30/yaroslavl-panorama.png'
   :position===15?compactArt('./assets/federal/szfo.webp')
   :'./assets/board-tiles/city-'+position+'.webp';
  return `<button class="salon-city" data-action="cityDetails" data-position="${position}">
   <span class="salon-panorama" style="--city:url('${scene}')">
    ${position===15?'':'<img alt="" src="'+CITY_THUMBNAILS[position]+'" draggable="false">'}
    <span class="region-level">${city.district_on_board} · ${level}</span>
    <b class="${city.city.length>12?'long-city':''}">${esc(city.city)}</b>
    <strong>${cityVotes(s,position)}% <small>голосов</small></strong>
   </span>
   ${captureWarning(s,threat)}
   <span class="salon-cost"><span>Плата за остановку <em>${money(cityFee(s,position))}</em></span><span>${label} <em>${region.rentCollected==null?'Нет данных':receipts.amount}</em></span></span>
  </button>`;
 }
 const progress=threat?`<small class="holding-challenge" style="--rival:${CAMPAIGN_COLORS[threat.id]}">${esc(PERSONAS[s.players[threat.id].persona].short)} · ${threat.count}/${threat.count+threat.remaining} до перехвата</small>`:'';
 return `<button class="city-choice holding-row" data-action="cityDetails" data-position="${position}">
  <img class="city-choice-art" src="${CITY_THUMBNAILS[position]}" alt="">
  <span><strong>${esc(city.city)}</strong><small>${city.district_on_board} · ${level}</small>${progress}</span>
  <b>${cityVotes(s,position)}%</b>
  <span class="holding-money"><span>Плата <em>${money(cityFee(s,position))}</em></span><span>${label} <em>${receipts.amount}</em></span></span>
 </button>`;
}
export function candidateContent(s,id){
 const p=s.players[id],cities=Object.entries(s.regions).filter(([,r])=>r.owner===id);
 const mine=!p.bot&&id===viewerId(s);
 const empty=mine?'Откройте кампанию в свободном городе. Здесь появятся плата за остановку и доход от соперников.':'Кандидат пока не открыл кампанию ни в одном городе.';
 return `<div class="candidate-bio" style="--seat:${CAMPAIGN_COLORS[id]}">
  ${candidateMedal(p)}<div><span class="eyebrow">${mine?'Ваш кандидат':'Соперник'} · Фишка ${id+1}</span>
  <h3>${esc(p.name)}</h3><p>${esc(PERSONAS[p.persona].ability)}</p></div>
 </div>
 <div class="cost-strip"><span>Бюджет <b>${money(p.cash)}</b></span><span>Поддержка <b>${getVotes(s,id)}% / ${voteTarget(s)}%</b></span></div>
 <h3 class="section-caption">Города кампании <small>${cities.length}</small></h3>
 <div class="holdings">${cities.length?cities.map(([n,r])=>holdingRow(s,+n,r)).join(''):`<p class="holdings-empty">${icon('flag')}${empty}</p>`}</div>`;
}

// The totals describe the visible candidate's entire portfolio, regardless
// of the current page. Card bonuses and debts do not belong to a city.
export function regionPortfolio(s,id){
 const p=s.players[id],cities=Object.entries(s.regions).filter(([,r])=>r.owner===id);
 // The nearest captures come first, then keep the board order within each group.
 const byRisk=cities.map(([pos,r])=>({pos:+pos,r,threat:closestBuilder(s,+pos)}))
  .sort((a,b)=>(a.threat?.remaining??Infinity)-(b.threat?.remaining??Infinity)||a.pos-b.pos);
 const votes=cities.reduce((v,[pos])=>v+cityVotes(s,+pos),0);
 const support=getVotes(s,id),target=voteTarget(s),remaining=target-support;
 // Show the net effect on actual support, including unpaid penalties and the floor at zero.
 const extra=support-votes,rate=n=>Math.min(100,n*100/target)+'%';
 const total=cities.reduce((sum,[,r])=>sum+(r.rentCollected??0),0);
 const unknown=cities.some(([,r])=>r.rentCollected==null);
 const partial=unknown||cities.some(([,r])=>r.rentPartial);
 const income=unknown&&!total?'Нет данных':(partial?'от ':'')+(total?money(total):'0 ₽');
 const empty=id===viewerId(s)?'Откройте кампанию в свободном городе. Здесь появятся плата за остановку и доход от соперников.':'У кандидата пока нет городов.';
 return `<div class="salon-identity" style="--seat-color:${CAMPAIGN_COLORS[id]}">
   <div class="salon-face"><img alt="" src="${AVATAR_ASSETS[p.persona]}"></div>
   <div><b>${esc(p.name)}</b><span>Бюджет · ${money(p.cash)}</span></div>
   <button data-action="world" data-persona="${p.persona}" aria-label="История и досье кандидата">${icon('book')}Досье</button>
  </div>
  <div class="support-ledger${extra<0?' has-penalty':''}" style="--city-votes:${rate(votes)};--all-votes:${rate(support)}">
   <div class="support-res">
    <div><b>${support}%</b> Поддержка</div>
    <div class="support-meter" aria-hidden="true"><i></i><i></i></div>
    <div class="support-target">${icon('crown')} Цель ${target}% <span>${remaining>0?'Ещё '+remaining+' п. п.':'Достигнута'}</span></div>
   </div>
   <div class="support-detail">
    <div><span>От городов</span><b>${votes}%</b></div>
    <div><span>${extra<0?'Штрафы':'Бонусы'}</span><b>${extra<0?'−':extra>0?'+':''}${Math.abs(extra)} п. п.</b></div>
   </div>
   <div class="support-income${income.length>11?' long-income':''}">${icon('coins')}
    <span><b>${cities.length}</b>${pluralRu(cities.length,'город','города','городов')}</span>
    <span><b>${income}</b>${partial?'учтено':'получено'}</span>
   </div>
  </div>
  <div class="salon-rows">${cities.length?byRisk.map(({pos,r,threat})=>holdingRow(s,pos,r,true,threat)).join(''):'<p>'+icon('flag')+empty+'</p>'}</div>`;
}
