import {EXITS,TILE_BY_ID} from './engine.js';
export const AIRPORT_ART = './assets/collection-airport/';

// The artwork is a stationary inlay. Only the small rotor in the middle moves.
// All angular positions are clockwise from north, including the neutral divider.
const neutralAngle=EXITS[0].chance*1.8;
function arcs(exits){
 let edge=-neutralAngle;
 return exits.map(({chance,value})=>{
  const start=edge;
  edge=+(edge+chance*3.6).toFixed(3);
  return {value,start,end:edge,angle:+((start+edge)/2).toFixed(3)};
 });
}
const point=(radius,degrees)=>{
 const a=degrees*Math.PI/180;
 return [617+Math.sin(a)*radius,618-Math.cos(a)*radius].map(v=>+v.toFixed(2));
};
const wedge=({start,end})=>'M'+point(166,start)+'L'+point(503,start)+'A503 503 0 0 1 '+point(503,end)+'L'+point(166,end)+'A166 166 0 0 0 '+point(166,start)+'Z';

// The legend, outcome, and airport rules share the same minted artwork.
export function flightIcon(id){
 return `<i class="flight-badge flight-${id}" aria-hidden="true"></i>`;
}
function departureHeader(){
 return `<div class="departures-head">
  <svg class="takeoff-sign" viewBox="0 0 32 32" aria-hidden="true">
   <path fill="currentColor" d="M3 25h26v2H3zm2-6L2 12l2-1 5 4 5-2-7-8 3-1 10 7 6-2c4-1 5 2 2 4l-19 7z"/>
  </svg>
  <span>Вылеты</span>
  <i class="departures-rail"></i>
  <time class="departures-clock" title="Местное время"></time>
  <button type="button" class="departures-pa" data-action="airportSignal" aria-label="Послушать сигнал аэропорта" title="Послушать сигнал аэропорта">
   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>
    <path class="pa-wave" d="M16 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/>
    <path class="pa-muted" d="m16 10 5 5m0-5-5 5"/>
   </svg>
  </button>
 </div>`;
}

// Keep real, contiguous text for screen readers. Split only the numeric tiles.
const splitFlaps=value=>[...String(value)].map(digit=>`<i>${digit}</i>`).join('');
function keyRows(exits,lenin,full){
 const rows=[
  [1,'Федеральный округ','Бросьте кубики'],
  [5,'Президент',lenin?'Без пропуска':'Пропуск хода'],
  [7,'Остановка у суда','Без обвинения'],
  [6,'Под следствием',lenin?'Выход за 0 ₽':'До трёх ходов'],
  [8,'Свободный выбор','Любая из '+Object.keys(TILE_BY_ID).length+' клеток']
 ];
 return rows.slice(full?0:1).map(([id,name,note])=>{
  const exit=exits.find(x=>x.value===id);
  const chance=(id===1?'<b>4 × </b>':'')+(full?splitFlaps(exit.chance):exit.chance)+'<em>%</em>';
  return `<div class="flight-row flight-${id}">${flightIcon(id)}<span>${name}</span><small>${note}</small><strong>${chance}</strong></div>`;
 }).join('');
}
export function routeKey(exits,lenin=false){
 return '<div class="airport-key">'+keyRows(exits,lenin,false)+'</div>';
}

export function dialPlate(exits,guide=false){
 const slices=arcs(exits);
 const title=exits.map(e=>e.name+' '+e.chance+'%').join(', ');
 const awards=slices.map(arc=>`<path class="instrument-sector" data-sector="${arc.value}" d="${wedge(arc)}" fill="transparent"/>`).join('');
 const anchors=[[627,163],[951,634],[773,1033],[474,1034]];
 const labels=anchors.map(([x,y],i)=>`<g transform="translate(${x} ${y})"><text class="air-inscription" y="16" text-anchor="middle">${exits[i].district}</text></g>`).join('');
 return `<svg class="${guide?'rb-compass':'instrument-plate'}" viewBox="0 0 1254 1254" role="img" aria-label="${title}">
  <image width="1254" height="1254" href="${AIRPORT_ART}flight-dial.webp?v=kremlin" style="clip-path:circle(48.95% at 49.65% 49.75%)"/>
  ${awards}${labels}</svg>`;
}

export function airportInstrument(exits){
 const markers=arcs(exits).map(({angle})=>`<g transform="rotate(${angle})"><path d="M-32-516 Q0-522 32-516"/><path fill="#f3d9a8" d="M0-523l6 10-6 10-6-10Z"/></g>`).join('');
 return `<div class="wheel-wrap">
  <svg class="flight-radar" viewBox="-570 -570 1140 1140" fill="none" stroke="#f8d59b" aria-hidden="true">
   <circle r="513" stroke-opacity=".44"/><circle r="539" stroke-opacity=".46" stroke-dasharray="1 9.02" stroke-width="6"/><path d="M0-534V-557M-534 0h-23M0 534v23M534 0h23" stroke-width="1.4"/>${markers}
  </svg>
  ${dialPlate(exits)}
  <span class="wheel-hub" aria-hidden="true"></span>
  <span class="wheel-needle" style="transform:rotate(${neutralAngle}deg)" aria-hidden="true"><i></i></span>
 </div>`;
}

const planeSilhouette = 'M320 146l5 35-1 104 4 27 32 23v5l-32-7-2 11 8 7v5l-14-4-14 4v-5l8-7-2-11-32 7v-5l32-23 4-27-1-104Z';

export function airportPlane(className = '') {
 return `<svg class="${className}" viewBox="271 141 98 223" aria-hidden="true"><path class="airport-plane-icon" d="${planeSilhouette}"/></svg>`;
}


// Rest on a divider. Set the resolved angle before starting the animation
// so an interrupted WebView still shows the correct destination.
export async function spinAirportNeedle(needle,value,reduced=false){
 const degrees=arcs(EXITS).find(a=>a.value===value).angle;
 needle.style.transform='rotate('+degrees+'deg)';
 if(reduced||document.hidden||!needle.animate)return;
 let motion,timeout;
 const stop=()=>motion?.cancel();
 try {
  motion=needle.animate([
   {transform:'rotate('+neutralAngle+'deg)'},
   {transform:'rotate('+(720+degrees)+'deg)'}
  ],{duration:2450,easing:'cubic-bezier(.16,.18,.28,1)'});
  document.addEventListener('visibilitychange',stop,{once:true});
  // An embedded browser may suspend the animation timeline without firing finish.
  await Promise.race([motion.finished,new Promise(done=>{timeout=setTimeout(done,2800);})]);
 } catch {
  // Cancellation or unavailable Web Animations support leaves the final angle.
 } finally {
  clearTimeout(timeout);
  document.removeEventListener('visibilitychange',stop);
  stop();
 }
}


const wing=`<svg viewBox="0 0 96 48" fill="currentColor" aria-hidden="true"><path d="M1 12H30l2 5H8zm10 9h22l2 5H17zm10 9h15l4 5H27zM95 12H66l-2 5h24zm-10 9H63l-2 5h18zM75 30H60l-4 5h13z"/><path d="M48 2l5 16 11 6-11 4-5 18-5-18-11-4 11-6zM48 9v15l-9-1 7-3Z" fill-rule="evenodd"/><circle cx="48" cy="24" r="15" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
const aircraft='<svg viewBox="-7 -7 50 50" fill="currentColor" aria-hidden="true"><circle cx="18" cy="18" r="20" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M18 -6v8M-6 18h8m32 0h8M18 34v8" stroke="currentColor" stroke-width="1.6"/><path transform="rotate(32 18 18)" d="M17 3Q18 0 19 3l1.5 10 12 8.5v2l-12-4-.8 10 4 3v1.5L18 33l-5.7 1v-1.5l4-3-.8-10-12 4v-2l12-8.5z"/></svg>';

export function airportDirection(exits,primary,lenin=false,round=1){
 return `<div class="airport-navigation">
  <div class="flight-scenery"><img id="route-landscape-image" src="${AIRPORT_ART}flight-apron.webp" alt="" width="1672" height="941" draggable="false"></div>
  <div class="flight-brand">${wing}ПРЕЗИДЕНТ<span>РАУНД ${round}</span></div>
  ${airportInstrument(exits)}
  <section class="flight-deck" aria-label="Маршрут кампании">
   <div class="flight-title" aria-hidden="true"><span>АЭРОПОРТ</span></div>
   <div class="flight-controls">
    <section class="flight-manifest airport-route-note" aria-label="Табло вылетов и вероятности маршрутов">${departureHeader()}${keyRows(exits,lenin,true)}</section>
    <div class="flight-result" role="status" aria-live="polite">
     <div class="flight-emblem" aria-hidden="true">${[5,6,7,8].map(flightIcon).join('')}</div>
     <strong class="wheel-outcome" id="wheel-outcome"></strong>
     <p class="wheel-description" id="wheel-description"></p>
    </div>
    <div id="wheel-action">${primary(aircraft+'<span>Определить маршрут</span>','spin')}</div>
   </div>
  </section>
 </div>`;
}

export function airportArrival(primary) {
 return `<div class="airport-arrival-card">
  <picture class="airport-arrival-art">
   <source media="(max-width:700px) and (orientation:portrait)" srcset="${AIRPORT_ART}transfer-portrait.webp">
   <img src="${AIRPORT_ART}transfer-wide.webp" alt="" width="1012" height="344" draggable="false">
  </picture>
  <div class="airport-arrival-copy">
   <span class="airport-arrival-crest" aria-hidden="true">${airportPlane('airport-arrival-plane')}</span>
   <span class="airport-arrival-kicker">Аэропорт</span>
   <h2>Пересадка</h2>
   <p>В начале следующего хода колесо определит направление.</p>
   ${primary('Завершить ход','end')}
  </div>
 </div>`;
}
