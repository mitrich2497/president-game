import {AIRPORTS,CITY_BY_ID,TILE_BY_ID,getVotes,lapIncome,money,planMove,voteTarget} from './engine.js';
import {officeAdvice,officePurchaseVotes,infrastructureForecast} from './office-advice.js';
import {routeBudget} from './city-budget.js';
import {deckTileLabel} from './deck-ui.js';
import {EXIT_GATES,GATES} from './airport-hub.js';
import {referenceCorners} from './reference-art.js';

const isChoice=s=>s.phase==='decision'&&s.decision?.kind==='moveChoice';
const stepsLabel=n=>n<5?'шага':'шагов';
const icons={
 arrow:'<path d="m9 5 7 7-7 7"/>',
 crown:'<path d="m3.3 7 4.9 4.2L12 4l3.8 7.2L21 7 18 17H6zM7 20h10"/><circle cx="3" cy="6" r=".65"/><circle cx="12" cy="3" r=".65"/><circle cx="21" cy="6" r=".65"/>',
 votes:'<circle cx="12" cy="7" r="3.3"/><path d="M6.5 20v-1.6a5.5 5.5 0 0 1 11 0V20M4.6 6a2.8 2.8 0 0 0 0 5.6M2 19v-2a3.1 3.1 0 0 1 3.3-3M19.4 6a2.8 2.8 0 0 1 0 5.6M22 19v-2a3.1 3.1 0 0 0-3.3-3"/>',
 coins:'<ellipse cx="9.5" cy="5.6" rx="6.3" ry="3"/><path d="M3.2 5.6v11.6a6.3 3 0 0 0 12.6 0V5.6M3.2 9.5a6.3 3 0 0 0 12.6 0M3.2 13.4a6.3 3 0 0 0 12.6 0M16 8.3c3 .2 4.8 1.2 4.8 2.5v6.8c0 1.4-2.6 2.4-4.1 2.45M16 13.5c2.4 0 4.8-1.2 4.8-2.7M16 16.8c2.4 0 4.8-1.2 4.8-2.7"/>',
 start:'<path d="M5 21V4m1 1c5-4 9 2 14-1v9c-5 3-9-3-14 1"/>'
};
const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const pips=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
function die(value){
 return `<span class="maneuver-die">${Array.from({length:9},(_,i)=>`<i${pips[value].includes(i)?' class="pip"':''}></i>`).join('')}</span>`;
}

const specialTiles={
 airport:['board-tiles/golden-hour.webp','Пересадка на следующем ходу'],
 court:['turn-scenes/justice.webp','Соперники могут предъявить иск'],
 infra:['edition/infra.webp','Действие с инфраструктурой'],
 lawyer:['edition/lawyer.webp','Заменить карту или предъявить иск'],
 president:['edition/president.webp','Пропустить следующий ход'],
 swan:['edition/swan.webp','Взять карту'],
 travel:['edition/travel.webp','Взять карту'],
 start:['turn-scenes/compass.webp','']
};
function tilePreview(s,route){
 const {to,startPasses}=route,income=startPasses*lapIncome(s);
 const budget=routeBudget(s,to,income);
 const city=CITY_BY_ID[to];
 const kind=AIRPORTS.includes(to)?'airport':TILE_BY_ID[to].kind;
 const art=city?(to===17?'turn-scenes/kaliningrad.webp':'board-tiles/city-'+to+'.webp'):specialTiles[kind][0];
 let hint=budget.label;
 if(budget.kind==='open'||budget.kind==='fee'){
  hint=(budget.kind==='open'?'Открытие':'Плата сопернику')+' · '+money(budget.cost);
 }else if(budget.kind==='event'){
  hint=kind==='start'?'Бюджет · '+money(budget.cash):specialTiles[kind][1];
  if(kind==='infra')hint=infrastructureForecast(s,to,budget.cash).compact||hint;
 }
 return {art,hint,budget,income};
}

function projectedResult(budget,votes,goal){
 if(!['open','fee'].includes(budget.kind))return '';

 return `<span class="hq-result${budget.short?' is-short':''}">
  <span>${icon('coins')}<b>${budget.label}</b></span>
  ${votes!==null?`<span class="hq-votes">${icon('votes')}<b>${votes}%</b></span>
   ${votes>=goal?'<span class="winner">'+icon('crown')+'Победа</span>':'<span class="ordinary">Цель '+goal+'%</span>'}` : ''}
 </span>`;
}

function tileCard(s,steps,double,disabled){
 const route=planMove(s.players[s.current].position,steps);
 const {art,hint,budget,income}=tilePreview(s,route);
 const votes=budget.kind==='open'&&!budget.short?officePurchaseVotes(s,route.to):null;
 const goal=voteTarget(s);
 const result=projectedResult(budget,votes,goal);
 const title=deckTileLabel(route.to);
 const distance=steps+' '+stepsLabel(steps),gain=income?'Старт +'+money(income):'';
 const price=budget.kind==='open'?'Открыть кампанию за <b>'+money(budget.cost)+'</b>':hint;
 const detail=votes===null?'':'Поддержка после покупки '+votes+'%. '+(votes>=goal?'Победа':'Цель '+goal+'%');
 const label=[distance,title,gain,hint,result&&budget.label,detail].filter(Boolean).join('. ');
 return `<button type="button" aria-label="${label}" class="maneuver-card ${double?'maneuver-double':'maneuver-normal'}" data-action="${double?'kolchakDouble':'kolchakNormal'}" ${disabled?'disabled':''}>
  <img class="maneuver-card-art" src="./assets/${art}" alt="" draggable="false">
  <span class="maneuver-card-copy">
   <span class="maneuver-distance"><i aria-hidden="true"></i>${distance}${gain?`<span class="income">${icon('start')}${gain}</span>`:''}</span>
   <strong>${title}</strong>
   <span class="price">${price}</span>
  </span>
  <span class="maneuver-card-arrow">${icon('arrow')}</span>
  ${result}
 </button>`;
}

export function maneuverPanel(s,disabled=false){
 if(!isChoice(s))return '';
 const {steps}=s.decision;
 const dice=s.lastRoll?.dice??s.lastDice;
 return `<section class="maneuver-panel" data-arrival-key="maneuver-${s.serial}-${s.current}-${steps}" aria-label="Решительный манёвр">
  ${referenceCorners()}
  <div class="hq-tools">
   <div class="maneuver-hero">
    <img src="./assets/turn-scenes/compass.webp" alt="" draggable="false">
    <div class="maneuver-heading">
     <span>Способность Колчака</span>
     <h2>Решительный манёвр</h2>
     <small>При сумме меньше 6 можно удвоить путь</small>
    </div>
    <div class="maneuver-dice" role="img" aria-label="На кубиках ${dice.join(' и ')}, сумма ${steps}">
     <span class="maneuver-dice-faces" aria-hidden="true">${dice.map(die).join('')}</span>
     <span class="maneuver-equals" aria-hidden="true">=</span><strong aria-hidden="true">${steps}</strong>
    </div>
   </div>
   <div class="maneuver-budget hq-stats">
    <span>${icon('coins')} Бюджет <b>${money(s.players[s.current].cash)}</b></span><i></i>
    <span>${icon('votes')} Поддержка <b>${getVotes(s,s.current)}%</b></span>
   </div>
   <button type="button" class="hq-panel" data-action="office">
    <span class="hq-icon"><img src="./assets/works/pavilion.webp" alt=""></span><b>Кабинет</b>
    <i></i><span class="hq-copy">${officeAdvice(s).short}</span>${icon('arrow')}
   </button>
  </div>
  <div class="maneuver-body">
   ${tileCard(s,steps,false,disabled)}
   ${tileCard(s,steps*2,true,disabled)}
  </div>
 </section>`;
}

function routePath(points){
 return points.map(({x,y},i)=>`${i?'L':'M'}${x} ${y}`).join(' ');
}
function direction(a,b){
 const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
 const angle=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
 return `<path class="maneuver-route-arrow" transform="translate(${x} ${y}) rotate(${angle})" d="M-9-9-1 0-9 9H-3L6 0-3-9ZM0-9 8 0 0 9H5L14 0 5-9Z"/>`;
}
function segment(from,to,anchor){
 const a=anchor(from),b=anchor(to);
 return AIRPORTS.includes(from)?[a,GATES[EXIT_GATES[to]],b]:[a,b];
}
function routeLayer(origin,path,tone,anchor){
 let previous=origin;
 const sections=path.map(pos=>{
  const points=segment(previous,pos,anchor);
  previous=pos;
  return points;
 });
 const points=[...sections.flatMap(row=>row.slice(0,-1)),anchor(path.at(-1))];
 const arrows=sections.map(row=>{
  // Center the chevron on the longest span, clear of the runway seals.
  const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  return row.length===3&&length(row[0],row[1])>length(row[1],row[2])?direction(row[0],row[1]):direction(row.at(-2),row.at(-1));
 }).join('');
 const nodes=path.slice(0,-1).map(pos=>{
  const {x,y}=anchor(pos);
  return `<circle class="maneuver-route-node" cx="${x}" cy="${y}" r="8"/>`;
 }).join('');
 const d=routePath(points);
 return `<g class="maneuver-route maneuver-route-${tone}">
  <path class="maneuver-route-underlay" d="${d}"/>
  <path class="maneuver-route-line" d="${d}"/>
  ${arrows}${nodes}
 </g>`;
}
function destinationMark(pos,tone,steps,tileRect){
 const gate=GATES[pos];
 const r=gate?{x:gate.x-26,y:gate.y-26,w:52,h:52}:tileRect(TILE_BY_ID[pos]);
 const title=deckTileLabel(pos);
 const width=62+Math.max(106,title.length*12.3),height=45;
 const center=r.x+r.w/2,left=r.x+r.w>1034&&r.y>=175,below=r.y<175;
 const x=left?r.x-width-9:Math.min(Math.max(center-width/2,36),1051-width);
 const y=left?r.y+(r.h-height)/2:below?r.y+r.h+9:r.y-height-9;
 const tipX=Math.min(Math.max(center-x,14),width-14);
 const tip=left?`M${width-1} 15l9 7-9 7Z`:below?`M${tipX-7} 1l7 -9 7 9Z`:`M${tipX-7} ${height-1}l7 9 7 -9Z`;
 return `<g class="maneuver-route maneuver-route-${tone} maneuver-destination">
  ${gate?`<circle class="maneuver-route-outline" cx="${gate.x}" cy="${gate.y}" r="23"/>`:`<rect class="maneuver-route-outline" x="${r.x+3}" y="${r.y+3}" width="${r.w-6}" height="${r.h-6}" rx="7"/>`}
  <g transform="translate(${x} ${y})">
   <path class="maneuver-tag-tip" d="${tip}"/>
   <rect class="maneuver-tag" width="${width}" height="${height}" rx="${height/2}"/>
   <circle class="maneuver-tag-medal" cx="22" cy="22" r="16"/>
   <text class="maneuver-tag-steps" x="22" y="23" text-anchor="middle" dominant-baseline="middle">${steps}</text>
   <text class="maneuver-tag-title" x="46" y="23" dominant-baseline="middle">${title}</text>
  </g>
 </g>`;
}

export function maneuverOverlay(s,{tileRect,point}){
 if(!isChoice(s))return '';
 const {steps}=s.decision,player=s.players[s.current];
 const {path}=planMove(player.position,steps*2);
 const normal=path[steps-1],doubled=path.at(-1);
 const anchor=pos=>{
  if(pos===player.position)return point(pos,player.id);
  if(GATES[pos])return GATES[pos];
  const {x,y,w,h}=tileRect(TILE_BY_ID[pos]);
  return {x:x+w/2,y:y+h/2};
 };
 // Both choices share the first leg. The dashed route begins where the options diverge.
 return `<g class="maneuver-board-overlay" aria-hidden="true" pointer-events="none">
  ${routeLayer(player.position,path.slice(0,steps),'gold',anchor)}
  ${routeLayer(normal,path.slice(steps),'teal',anchor)}
  ${destinationMark(normal,'gold',steps,tileRect)}
  ${destinationMark(doubled,'teal',steps*2,tileRect)}
 </g>`;
}
