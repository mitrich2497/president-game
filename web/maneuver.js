import {AIRPORTS,CITY_BY_ID,TILE_BY_ID,lapIncome,money,planMove} from './engine.js';
import {deckTileLabel} from './deck-ui.js';
import {EXIT_GATES,GATES} from './airport-hub.js';
import {referenceCorners} from './reference-art.js';

const isChoice=s=>s.phase==='decision'&&s.decision?.kind==='moveChoice';
const stepsLabel=n=>n<5?'шага':'шагов';
const icons={
 arrow:'<path d="m9 5 7 7-7 7"/>',
 airport:'<path d="m3 14 7-3 1-8h2l1 8 7 3v2l-7-1v4l2 2H8l2-2v-4l-7 1Z"/>',
 cards:'<path d="m4 6 13-2 3 16-13 2ZM7 5l1-3 13 3-2 10"/><path d="m10 13 2-3 3 2-2 3Z"/>',
 flag:'<path d="M5 22V3m0 1c5-3 9 3 15 0v9c-6 3-10-3-15 0"/>',
 scales:'<path d="M12 3v18m-5 0h10M4 6h16M6 6 2 15h8Zm12 0-4 9h8Z"/>',
 coin:'<circle cx="12" cy="12" r="9"/><path d="M9 10h5a2 2 0 0 0 0-4h-3v11m-2-4h6"/>',
 crown:'<path d="m3 7 4 4 5-7 5 7 4-4-2 12H5Z"/>'
};
const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const pips=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
function die(value){
 return `<span class="maneuver-die">${Array.from({length:9},(_,i)=>`<i${pips[value].includes(i)?' class="pip"':''}></i>`).join('')}</span>`;
}

const specialTiles={
 airport:['board-tiles/golden-hour.webp','airport','Пересадка на следующем ходу'],
 court:['turn-scenes/justice.webp','scales','Соперники могут предъявить иск'],
 infra:['edition/infra.webp','flag','Действие с инфраструктурой'],
 lawyer:['edition/lawyer.webp','cards','Заменить карту или предъявить иск'],
 president:['edition/president.webp','crown','Пропустить следующий ход'],
 swan:['edition/swan.webp','cards','Взять карту'],
 travel:['edition/travel.webp','cards','Взять карту'],
 start:['turn-scenes/compass.webp','coin','']
};
function tilePreview(s,position){
 const city=CITY_BY_ID[position];
 if(!city){
  const kind=AIRPORTS.includes(position)?'airport':TILE_BY_ID[position].kind;
  const [art,mark,hint]=specialTiles[kind];
  return {art,mark,hint:kind==='start'?'Доход за круг · +'+money(lapIncome(s)):hint};
 }
 const region=s.regions[position];
 const art=position===17?'turn-scenes/kaliningrad.webp':`board-tiles/city-${position}.webp`;
 if(!region)return {art,mark:'flag',hint:'Открыть кампанию за '+money(city.acquisition_cost_million_rub)};
 if(region.owner===s.current)return {art,mark:'flag',hint:'Ваш город'};
 return {art,mark:'coin',hint:'Платёж сопернику · '+money(city.levels[region.level].money_million_rub)};
}
function tileCard(s,steps,double,disabled){
 const {to}=planMove(s.players[s.current].position,steps);
 const {art,mark,hint}=tilePreview(s,to);
 const title=deckTileLabel(to);
 return `<button type="button" class="maneuver-card ${double?'maneuver-double':'maneuver-normal'}" data-action="${double?'kolchakDouble':'kolchakNormal'}" ${disabled?'disabled':''}>
  <img class="maneuver-card-art" src="./assets/${art}" alt="" draggable="false">
  <span class="maneuver-card-copy">
   <span class="maneuver-distance"><i aria-hidden="true"></i>${steps} ${stepsLabel(steps)}</span>
   <strong>${title}</strong>
   <span class="maneuver-card-hint">${icon(mark)}${hint}</span>
  </span>
  <span class="maneuver-card-arrow">${icon('arrow')}</span>
 </button>`;
}

export function maneuverPanel(s,disabled=false){
 if(!isChoice(s))return '';
 const {steps}=s.decision;
 const dice=s.lastRoll?.dice??s.lastDice;
 return `<section class="maneuver-panel" data-arrival-key="maneuver-${s.serial}-${s.current}-${steps}" aria-label="Решительный манёвр">
  ${referenceCorners()}
  <div class="maneuver-hero">
   <img src="./assets/turn-scenes/compass.webp" alt="" draggable="false">
   <div class="maneuver-heading">
    <span>Способность Колчака</span>
    <h2>Решительный манёвр</h2>
   </div>
   <div class="maneuver-dice" role="img" aria-label="На кубиках ${dice.join(' и ')}, сумма ${steps}">
    <span class="maneuver-dice-faces" aria-hidden="true">${dice.map(die).join('')}</span>
    <span class="maneuver-equals" aria-hidden="true">=</span><strong aria-hidden="true">${steps}</strong>
   </div>
  </div>
  <div class="maneuver-body">
   <p><span class="maneuver-explanation-wide">Если сумма меньше 6, Колчак может удвоить число шагов. Куда направимся?</span><span class="maneuver-explanation-narrow">Выпало меньше 6. Можно удвоить путь.</span></p>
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
