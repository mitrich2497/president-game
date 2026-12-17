import {EXITS} from './engine.js';
export const AIRPORT_ART = './assets/collection-airport/';

// Angles are measured clockwise from north. Painting, focus and landing all use
// the same arc table so changing a probability cannot desynchronise the pointer.
function arcs(exits) {
 let edge=-exits[0].chance*1.8;
 return exits.map(({chance,value})=>{
  const start=edge;
  edge+=chance*3.6;
  return {value,start,end:edge,angle:(start+edge)/2};
 });
}
const point=(radius,degrees)=>{
 const a=degrees*Math.PI/180;
 return [320+Math.sin(a)*radius,315-Math.cos(a)*radius].map(v=>+v.toFixed(2));
};
const wedge=({start,end},r=258)=>'M320 315L'+point(r,start)+'A'+r+' '+r+' 0 0 1 '+point(r,end)+'Z';
const colors=['#905022','#09605c','#973537','#2d642c','#214797','#ae253a','#088771'];
const icons=[
 'M-19 18H19M-16 13H16M-14 -1V9M-5 -1V9M5 -1V9M14 -1V9M-18 -6L0 -16L18 -6Z',
 'M0 -16V15M-9 16H9M-16 -9H16M-13 -9L-20 4Q-13 12 -6 4ZM13 -9L6 4Q13 12 20 4ZM-20 4H-6M6 4H20',
 'M0 18C-3 14 -14 2 -14 -5A14 14 0 1 1 14 -5C14 2 3 14 0 18ZM-5 -5a5 5 0 1 1 10 0a5 5 0 1 1 -10 0'
];
function symbol(id){
 return '<path d="'+icons[id-5]+'" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round"/>';
}
export function routeKey(exits,lenin=false){
 return '<div class="airport-key">'+[5,7,6].map(id=>{
  const exit=exits.find(x=>x.value===id);
  const title=id===5?'Президент':id===6?'Суд':'Остановка';
  const note=id===5?(lenin?'Без пропуска':'Пропуск хода'):id===6?(lenin?'Выход за 0 ₽':'Под следствием'):'Без штрафа';
  return '<div class="air-key-'+id+'"><svg viewBox="-25 -25 50 50" aria-hidden="true">'+symbol(id)+'</svg><span>'+title+'</span><b>'+exit.chance+'%</b><small>'+note+'</small></div>';
 }).join('')+'</div>';
}
export function dialPlate(exits,guide=false){
 const slices=arcs(exits);
 const title=exits.map(e=>e.name+' '+e.chance+'%').join(', ');
 const ticks=Array.from({length:100},(_,k)=>{
  const a=k*3.6-36;
  return '<path d="M'+point(261,a)+'L'+point(k%5===0?281:272,a)+'" stroke-width="'+(k%5===0?3:1.55)+'"/>';
 }).join('');
 const sectors=slices.map((arc,i)=>{
  const a=arc.angle,exit=exits[i];
  const [tx,ty]=[[320,106],[505,321],[422,483],[218,483]][i]||[0,0];
  const [ix,iy]=point(i===4?176:200,a);
  // Reuse the four original reliefs in clips. Keep the original numbered
  // rim and its dividers outside each clipping path.
  const source=i*60;
  const relief=i<4?'<g clip-path="url(#air-mask-'+i+')"><use href="#air-hide" transform="translate(320 315) rotate('+a+') scale(1.235 .93) rotate('+(-source)+') translate(-320 -315)"/></g>':
   '<path d="'+wedge(arc)+'" fill="url(#air-grain)" opacity=".32"/>';
  const emblem=i<4?'':'<g transform="translate('+ix+' '+iy+') scale('+(i===4?1.82:1.15)+')" color="#ffe5ae">'+symbol(exit.value)+'</g>';
  return '<path d="'+wedge(arc)+'" fill="'+colors[i]+'"/>'+relief+
    '<path d="'+wedge(arc)+'" fill="url(#air-depth)" stroke="#301508" stroke-width="5"/>'+
    '<path d="'+wedge(arc)+'" fill="none" stroke="url(#air-gilt)" stroke-width="2.1"/>'+
    '<path class="instrument-sector" data-sector="'+exit.value+'" d="'+wedge(arc)+'" fill="transparent"/>'+
    emblem+(i<4?'<g transform="translate('+tx+' '+ty+')"><rect x="-'+(i===2?64:53)+'" y="-22" width="'+(i===2?128:106)+'" height="44" rx="14" fill="#060d0a" fill-opacity=".72" stroke="#eec684" stroke-width="1.6"/><text class="air-inscription" y="11" font-size="35">'+exit.district+'</text></g>':'');
 }).join('');
 const badges=slices.map(({angle},i)=>{
  const e=exits[i],[x,y]=point(277,angle);
  return '<g transform="translate('+x+' '+y+')"><circle r="35.5" cy="3" fill="#0c0700"/><circle r="35" fill="url(#air-gilt)"/><circle r="31.5" fill="#081510"/><circle r="29" fill="'+colors[i]+'" stroke="#ffedbf" stroke-opacity=".58"/><circle r="29" fill="url(#air-glass)"/><text class="airport-dial-number" data-number="'+e.value+'" y="9">'+e.chance+'<tspan font-size="21">%</tspan></text></g>';
 }).join('');
 return '<svg class="'+(guide?'rb-compass':'instrument-plate')+'" viewBox="0 0 640 640" role="img" aria-label="'+title+'"><defs>'+
   '<linearGradient id="air-gilt" x1="0" x2=".8" y1="0" y2="1"><stop stop-color="#743a0a"/><stop offset=".15" stop-color="#ffdf91"/><stop offset=".23" stop-color="#fff5c8"/><stop offset=".39" stop-color="#b77127"/><stop offset=".57" stop-color="#ffd67d"/><stop offset=".75" stop-color="#a86624"/><stop offset=".88" stop-color="#ffe9a8"/><stop offset="1" stop-color="#80440b"/></linearGradient>'+
   '<radialGradient id="air-depth" gradientUnits="userSpaceOnUse" cx="320" cy="315" r="258"><stop stop-color="#020700" stop-opacity=".85"/><stop offset=".56" stop-color="#000" stop-opacity="0"/><stop offset=".87" stop-color="#080901" stop-opacity=".14"/><stop offset="1" stop-color="#0d0502" stop-opacity=".68"/></radialGradient>'+
   '<linearGradient id="air-glass" x2="0" y2="1"><stop stop-color="#ffffce" stop-opacity=".17"/><stop offset=".4" stop-color="#090500" stop-opacity=".17"/><stop offset="1" stop-color="#000" stop-opacity=".64"/></linearGradient>'+
   '<pattern id="air-grain" width="160" height="160" patternUnits="userSpaceOnUse"><image width="160" height="160" href="'+AIRPORT_ART+'panel-leather.webp"/></pattern>'+
   '<image id="air-hide" width="640" height="640" href="'+AIRPORT_ART+'wheel-plate.webp"/>'+
   slices.slice(0,4).map((arc,i)=>'<clipPath id="air-mask-'+i+'"><path d="'+wedge(arc)+'"/></clipPath>').join('')+
   '</defs><circle cx="320" cy="319" r="307" fill="#040a06"/><circle cx="320" cy="315" r="305" fill="url(#air-gilt)"/><circle cx="320" cy="315" r="300" fill="none" stroke="#653516" stroke-width="2"/><circle cx="320" cy="315" r="287" fill="#0e1c18" stroke="#4b280c" stroke-width="5"/><circle cx="320" cy="315" r="286" fill="none" stroke="#ffe0a2" stroke-width="2"/><g stroke="#ebbb6a">'+ticks+'</g>'+sectors+
   '<circle cx="320" cy="315" r="258" stroke="url(#air-gilt)" stroke-width="4" fill="none"/>'+
   '<circle cx="320" cy="319" r="77" fill="#1d1006"/><circle cx="320" cy="315" r="76" fill="url(#air-gilt)"/><circle cx="320" cy="315" r="67" fill="#062820" stroke="#261104" stroke-width="4"/><circle cx="320" cy="315" r="61" fill="url(#air-glass)" stroke="#e9b86a" stroke-width="2"/>'+
   badges+(guide?'<path d="'+planeSilhouette+'" fill="url(#air-gilt)" stroke="#ffda91"/>':'')+'</svg>';
}

const planeSilhouette = 'M320 146l5 35-1 104 4 27 32 23v5l-32-7-2 11 8 7v5l-14-4-14 4v-5l8-7-2-11-32 7v-5l32-23 4-27-1-104Z';

export function airportPlane(className = '') {
 return `<svg class="${className}" viewBox="271 141 98 223" aria-hidden="true"><path class="airport-plane-icon" d="${planeSilhouette}"/></svg>`;
}

export function airportCompass() {
 return '<svg class="airport-compass" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="24" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m40 4 6 26 20-16-16 20 26 6-26 6 16 20-20-16-6 26-6-26-20 16 16-20-26-6 26-6-16-20 20 16z" fill="currentColor" stroke="#ffe3a1" stroke-width=".8"/><path d="m40 6 1 34 33 0-33 1-1 33-1-33-33-1 33-1z" fill="#54320f"/><circle cx="40" cy="40" r="3.5" fill="#f6dd9c"/></svg>';
}

export function airportInstrument(exits) {
 return `<div class="wheel-wrap">
  ${dialPlate(exits)}
  <div class="airport-dial-shine" aria-hidden="true"></div>
  <span class="wheel-hub" aria-hidden="true"></span>
  <span class="wheel-needle" aria-hidden="true"><svg viewBox="260 130 120 240"><defs>
   <linearGradient id="airport-needle-metal"><stop stop-color="#9e5e24"/><stop offset=".15" stop-color="#edb959"/><stop offset=".495" stop-color="#ffefbd"/><stop offset=".505" stop-color="#de9a48"/><stop offset=".88" stop-color="#a96927"/><stop offset="1" stop-color="#f9d587"/></linearGradient>
  </defs><path d="${planeSilhouette}" fill="#180d03" stroke="#180d03" stroke-width="3" opacity=".74" transform="translate(0 3)"/><path d="${planeSilhouette}" fill="url(#airport-needle-metal)" stroke="#ffe6a5" stroke-width="1.25" stroke-linejoin="round"/><path d="M320 148v199m-39-10 34-18m10 0 34 18" fill="none" stroke="#ffe9ad" stroke-opacity=".6" stroke-width="1.1"/></svg></span>
 </div>`;
}

// Two complete rotations at a readable speed. The inline angle is always the
// resolved route, including if playback is interrupted by the host WebView.
export async function spinAirportNeedle(needle,value,reduced=false){
 const degrees=arcs(EXITS).find(a=>a.value===value).angle;
 needle.style.transform='rotate('+degrees+'deg)';
 if(reduced||document.hidden||!needle.animate)return;
 let motion,timeout;
 const stop=()=>motion?.cancel();
 try {
  motion=needle.animate([
   {transform:'rotate(0deg)'},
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

export function airportDirection(exits, primary, lenin=false) {
 return `<div class="airport-navigation">
  <div class="airport-scale">${airportInstrument(exits)}</div>
  <div class="route-landscape"><img id="route-landscape-image" src="${AIRPORT_ART}terminal.webp" alt="" width="1200" height="491" draggable="false"></div>
  <section class="airport-route-panel" aria-label="Маршрут кампании">
   <strong class="wheel-outcome" id="wheel-outcome" role="status" aria-live="polite"></strong>
   <p class="wheel-description" id="wheel-description">Четыре округа по ${exits[0].chance}%</p>
   <p class="airport-route-note">В округе бросьте кубики.</p>
   ${routeKey(exits,lenin)}
   <div id="wheel-action">${primary(airportCompass()+'<span>Определить маршрут</span>','spin')}</div>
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
