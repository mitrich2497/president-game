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
// The plate is a single, upright leather inlay. The artwork contains no type,
// selector, dividers or metalwork. Its registration follows the seven EXITS
// arcs (clockwise from -36°) and is shared by the rulebook and live wheel.
const neutralAngle=EXITS[0].chance*1.8;
const materials=['#874014','#095559','#812536','#365620','#153975','#8e1623','#006d58'];

export function routeKey(exits,lenin=false){
 return '<div class="airport-key">'+[5,7,6].map(id=>{
  const exit=exits.find(x=>x.value===id);
  const title=id===5?'Президент':id===6?'Суд':'Остановка';
  const note=id===5?(lenin?'Без пропуска':'Пропуск хода'):id===6?(lenin?'Выход за 0 ₽':'Под следствием'):'Без штрафа';
  return '<div class="air-key-'+id+'"><i class="air-seal" aria-hidden="true"></i><span>'+title+'</span><b>'+exit.chance+'%</b><small>'+note+'</small></div>';
 }).join('')+'</div>';
}

function plaque(i,name){
 const [x,y,w]=[[320,102,53],[504,308,51],[391,502,59],[242,502,50]][i];
 const d=`M${6-w} -20 H${w-6} q0 6 6 6 v28 q-6 0 -6 6 H${6-w} q0 -6 -6 -6 v-28 q6 0 6 -6Z`;
 return `<g transform="translate(${x} ${y})">
  <path d="${d}" stroke="#160d05" stroke-width="4" transform="translate(0 1.8)"/>
  <path d="${d}" fill="${materials[i]}" stroke="url(#air-gilt)" stroke-width="2.4"/>
  <path d="${d}" fill="url(#air-plaque)" transform="scale(.95 .88)" stroke="#ffdf91" stroke-opacity=".42" stroke-width=".95"/>
  <text class="air-inscription" y="11" font-size="34">${name}</text>
 </g>`;
}

function medallion(exit,angle,i){
 const [x,y]=point(i===0?277:282,angle);
 return `<g transform="translate(${x} ${y})">
  <circle r="36" cy="3" fill="#120b06" stroke="#000" stroke-opacity=".4" stroke-width="3"/>
  <circle r="35.5" fill="url(#air-gilt)" stroke="#673307" stroke-width="1"/>
  <circle r="31.8" fill="${materials[i]}" stroke="#1b0f06" stroke-width="2.2"/>
  <circle r="29" fill="url(#air-glass)" stroke="#ffe0a2" stroke-opacity=".68" stroke-width="1.1"/>
  <text class="airport-dial-number" data-number="${exit.value}" y="9">${exit.chance}<tspan font-size="21">%</tspan></text>
 </g>`;
}
export function dialPlate(exits,guide=false){
 const slices=arcs(exits);
 const title=exits.map(e=>e.name+' '+e.chance+'%').join(', ');
 const ticks=Array.from({length:100},(_,k)=>{
  const a=k*3.6+slices[0].start;
  return '<path d="M'+point(262,a)+'L'+point(k%5===0?281:272,a)+'" stroke-width="'+(k%5===0?3:1.55)+'"/>';
 }).join('');
 const dividers=slices.map(({start})=>{
  const d='M'+point(70,start)+'L'+point(258,start);
  return `<path d="${d}" stroke="#130905" stroke-width="7" stroke-opacity=".68"/>
   <path d="${d}" stroke="url(#air-brass)" stroke-width="3"/>
   <path d="M${point(76,start)}L${point(257,start)}" stroke="#ffdf94" stroke-width=".9"/>`;
 }).join('');
 const awards=slices.map((arc,i)=>`<path class="instrument-sector" data-sector="${exits[i].value}" d="${wedge(arc)}" fill="transparent"/>`).join('');
 const labels=exits.slice(0,4).map((e,i)=>plaque(i,e.district)).join('');
 const badges=slices.map(({angle},i)=>medallion(exits[i],angle,i)).join('');
 return `<svg class="${guide?'rb-compass':'instrument-plate'}" viewBox="0 0 640 640" role="img" aria-label="${title}">
  <defs>
   <linearGradient id="air-gilt" x1="0" x2=".7" y1="0" y2="1"><stop stop-color="#863f0b"/><stop offset=".14" stop-color="#ffe8aa"/><stop offset=".21" stop-color="#fff5c8"/><stop offset=".37" stop-color="#b66a21"/><stop offset=".54" stop-color="#ffde8a"/><stop offset=".7" stop-color="#9f5818"/><stop offset=".86" stop-color="#ffecb1"/><stop offset="1" stop-color="#924911"/></linearGradient>
   <radialGradient id="air-brass" gradientUnits="userSpaceOnUse" cx="320" cy="315" r="258"><stop stop-color="#60310e"/><stop offset=".44" stop-color="#edad54"/><stop offset=".76" stop-color="#fff3ba"/><stop offset="1" stop-color="#af641d"/></radialGradient>
   <radialGradient id="air-depth"><stop stop-color="#030600" stop-opacity=".85"/><stop offset=".32" stop-color="#0e0702" stop-opacity=".58"/><stop offset=".48" stop-color="#080400" stop-opacity=".06"/><stop offset=".69" stop-color="#000" stop-opacity=".02"/><stop offset=".92" stop-color="#0b0602" stop-opacity=".095"/><stop offset="1" stop-color="#0d0502" stop-opacity=".77"/></radialGradient>
   <linearGradient id="air-glass" x2=".22" y2="1"><stop stop-color="#ffefb6" stop-opacity=".34"/><stop offset=".46" stop-color="#150c07" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".76"/></linearGradient>
   <linearGradient id="air-plaque" x2="0" y2="1"><stop stop-color="#080502" stop-opacity=".9"/><stop offset=".48" stop-color="#090905" stop-opacity=".56"/><stop offset="1" stop-color="#070302" stop-opacity=".8"/></linearGradient>
  </defs>
  <g stroke="url(#air-gilt)">
   <circle cx="320" cy="319" r="307" fill="#070705" stroke="#090600" stroke-width="3"/>
   <circle cx="320" cy="315" r="306" fill="#522a0c" stroke-width="3"/>
   <circle cx="320" cy="315" r="298" fill="#7e4312" stroke-width="10"/>
   <circle cx="320" cy="315" r="302" fill="none" stroke="#fffadf" stroke-opacity=".64"/>
   <circle cx="320" cy="315" r="297" fill="none" stroke="#4c2309" stroke-opacity=".39" stroke-width="1.7"/>
   <circle cx="320" cy="315" r="295" fill="none" stroke="#fff9cd" stroke-opacity=".77"/>
   <circle cx="320" cy="315" r="288" fill="#091211" stroke-width="3"/>
   <circle cx="320" cy="315" r="284" fill="none" stroke-width="1"/>
  </g>
  <g stroke="#f6ce85">${ticks}</g>
  ${slices.map((a,i)=>'<path d="'+wedge(a)+'" fill="'+materials[i]+'"/>').join('')}
  <image x="60" y="55" width="520" height="520" href="${AIRPORT_ART}route-leather.webp"/>
  <circle cx="320" cy="315" r="258" fill="url(#air-depth)"/>
  <circle cx="320" cy="315" r="249" fill="none" stroke="#ffcd7d" stroke-opacity=".52" stroke-dasharray="4.3 4.65" stroke-width="1.4"/>
  ${dividers}${awards}
  <circle cx="320" cy="315" r="258" stroke="url(#air-gilt)" stroke-width="4" fill="none"/>
  ${labels}
  <g stroke="url(#air-gilt)">
   <circle cx="320" cy="318" r="76" fill="#160d05" stroke="#100802" stroke-width="4"/>
   <circle cx="320" cy="315" r="73" fill="#29170c" stroke-width="7"/>
   <circle cx="320" cy="315" r="66" fill="#0c382d" stroke-width="2.6"/>
   <circle cx="320" cy="315" r="61" fill="url(#air-glass)" stroke-width="1.4"/>
   <circle cx="320" cy="315" r="54" fill="none" stroke-dasharray="1 6.07" stroke-width="4"/>
  </g>
  ${badges}${guide?'<path transform="rotate('+neutralAngle+' 320 315)" d="'+dialPointer+'" fill="url(#air-gilt)" stroke="#ffda91"/>':''}</svg>`;
}

const dialPointer='M320 190l6 33-3-3v53q4 5 4 17v13l35 25v6l-35-12-2 17 10 9v5l-15-4-15 4v-5l10-9-2-17-35 12v-6l35-25v-13q0-12 4-17v-53l-3 3Z';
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
  <span class="wheel-needle" style="transform:rotate(${neutralAngle}deg)" aria-hidden="true"><svg viewBox="260 130 120 240"><defs>
   <linearGradient id="airport-needle-metal"><stop stop-color="#9e5e24"/><stop offset=".15" stop-color="#edb959"/><stop offset=".495" stop-color="#ffefbd"/><stop offset=".505" stop-color="#de9a48"/><stop offset=".88" stop-color="#a96927"/><stop offset="1" stop-color="#f9d587"/></linearGradient>
  </defs><path d="${dialPointer}" fill="#180d03" stroke="#180d03" stroke-width="3" opacity=".74" transform="translate(0 3)"/><path d="${dialPointer}" fill="url(#airport-needle-metal)" stroke="#ffe6a5" stroke-width="1.25" stroke-linejoin="round"/><path d="M320 192v155m-39-17 33-17m12 0 33 17" fill="none" stroke="#fff4c9" stroke-opacity=".82" stroke-width="1.1"/>
   <path d="M314 299v22l-35 12 35-20m12-10v18l34 12-34-20" fill="#844107" fill-opacity=".4"/>
   <path d="M315 292q5-6 10 0v-4q-5-6-10 0Z" fill="#6a3309"/>
   <path d="M315 294q5-5 10 0m-10 10v17m10-17v17" stroke="#ffedba" stroke-width="1.3" fill="none"/></svg></span>
 </div>`;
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
