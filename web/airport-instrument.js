import {EXITS,TILE_BY_ID} from './engine.js';
import {movementPainter} from './card-cube.js';
export const AIRPORT_ART = './assets/collection-airport/';

// The fixed aircraft points north. The painted ring turns around its hub.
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
function wedge({start,end},inset=0){
 const inner=166+inset,outer=503-inset;
 const edge=(radius,angle,side)=>point(radius,angle+side*inset*180/(Math.PI*radius));
 return 'M'+edge(inner,start,1)+'L'+edge(outer,start,1)+'A'+outer+' '+outer+' 0 0 1 '+edge(outer,end,-1)+
  'L'+edge(inner,end,-1)+'A'+inner+' '+inner+' 0 0 0 '+edge(inner,start,1)+'Z';
}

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
  [1,'Федеральный округ','Сумма кубиков'],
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
 const seam=guide?'':'<path class="flight-seam" fill="none" d="'+slices.map(arc=>wedge(arc,11)).join('')+'"/>';
 const anchors=[[627,163],[951,634],[773,1033],[474,1034]];
 const labels=anchors.map(([x,y],i)=>`<g transform="translate(${x} ${y})"><text class="air-inscription" y="16" text-anchor="middle">${exits[i].district}</text></g>`).join('');
 return `<svg class="${guide?'rb-compass':'instrument-plate'}" viewBox="0 0 1254 1254" role="img" aria-label="${title}">
  <image width="1254" height="1254" href="${AIRPORT_ART}flight-dial.webp?v=kremlin" style="clip-path:circle(48.95% at 49.65% 49.75%)"/>
  ${awards}${seam}${labels}</svg>`;
}

export function airportInstrument(exits){
 const markers=arcs(exits).map(({angle})=>`<g transform="rotate(${angle})"><path d="M-32-516 Q0-522 32-516"/><path fill="#f3d9a8" d="M0-523l6 10-6 10-6-10Z"/></g>`).join('');
 return `<div class="wheel-wrap">
  <svg class="flight-radar" viewBox="-570 -570 1140 1140" fill="none" stroke="#f8d59b" aria-hidden="true">
   <circle r="513" stroke-opacity=".44"/><circle r="539" stroke-opacity=".46" stroke-dasharray="1 9.02" stroke-width="6"/><path d="M0-534V-557M-534 0h-23M0 534v23M534 0h23" stroke-width="1.4"/>${markers}
  </svg>
  <div class="flight-rotor">${dialPlate(exits)}<div class="landing-marks" aria-hidden="true"></div></div>
  <span class="wheel-hub" aria-hidden="true"></span>
  <span class="wheel-needle" aria-hidden="true"><i></i></span>
 </div>`;
}

const planeSilhouette = 'M320 146l5 35-1 104 4 27 32 23v5l-32-7-2 11 8 7v5l-14-4-14 4v-5l8-7-2-11-32 7v-5l32-23 4-27-1-104Z';

export function airportPlane(className = '') {
 return `<svg class="${className}" viewBox="271 141 98 223" aria-hidden="true"><path class="airport-plane-icon" d="${planeSilhouette}"/></svg>`;
}


const duration=2450;
const rotate=angle=>'rotate('+angle+'deg)';
// The stamped figures turn with the leather. On settling, repeat each as a
// level coin so the names and both scales can be read from any orientation.
function landingMarks(angle){
 const crops=[[632,281,347],[918,439,279],[854,867,306],[417,851,300]];
 return arcs(EXITS).map(({value,angle:center},i)=>{
  const district=EXITS[i].district;
  const [x,y]=point(district?(center===angle?361:350):404,center-angle);
  const position='left:'+x/12.54+'%;top:'+y/12.54+'%';
  const active=center===angle?' landed-here':'';
  if(!district)return '<div class="landing-mark'+active+'" data-mark="'+value+'" style="'+position+'">'+flightIcon(value)+'</div>';
  const [cx,cy,w]=crops[i];
  const crop='background-position:'+(cx-w/2)/(1254-w)*100+'% '+(cy-w/2)/(1254-w)*100+'%;background-size:'+125400/w+'%';
  return '<div class="landing-mark district-mark'+active+'" data-mark="'+value+'" style="'+position+'"><i style="'+crop+'"></i><b>'+district+'</b></div>';
 }).join('');
}
function createCasts(wheel,dice){
 const size=Math.min(180,Math.max(80,Math.round(wheel.clientWidth*.087*Math.max(1.5,globalThis.devicePixelRatio||1))));
 // Special routes use only the airborne frames. They never roll game dice.
 return (dice||[1,6]).map((value,index)=>{
  const element=document.createElement('span');
  element.className='flight-cast';
  element.setAttribute('aria-hidden','true');
  const canvas=document.createElement('canvas');
  const paint=movementPainter(canvas,size,value,index?1:-1,true);
  if(paint)element.append(canvas);
  else element.textContent=value;
  wheel.append(element);
  return t=>{
   if(!dice&&t>=.82){element.remove();return;}
   const p=Math.min(1,Math.max(0,(t-index*.035)/(.96+index*.005)));
   const [x,y]=castPosition(p,index);
   element.style.transform='translate('+((x-617)/1.09)+'%,'+((y-618)/1.09)+'%)';
   element.style.opacity=Math.min(1,p*12,dice?1:(.82-t)*7);
   paint?.(p);
  };
 });
}

// Distances in dial coordinates. Keep the two casts on opposite sides during
// the fast lap. Each reflection loses energy before they roll in to the hub.
export function castPosition(t,index){
 const bounces=[[0,278],[.18,397],[.39,244],[.55,398],[.70,255],[.82,334],[.91,272],[1,162]];
 const next=bounces.findIndex(([time])=>time>=t);
 const [end,outer]=bounces[next], [start,inner]=bounces[next-1]||[0,outer];
 const radius=inner+(outer-inner)*(t-start)/(end-start||1);
 const angle=(index?130:230)-(index?675:562)*(1-t)**1.85;
 return point(radius,angle);
}

function showPace(wheel,dice){
 const pace=wheel.closest('.airport-navigation')?.querySelector('.flight-pace');
 if(!pace)return;
 pace.hidden=!dice;
 if(!dice){pace.textContent='';return;}
 const [a,b]=dice,n=a+b;
 const steps=n>=2&&n<=4?'шага':'шагов';
 pace.innerHTML='<b>'+a+'</b> + <b>'+b+'</b> <span>=</span> <em>'+n+' '+steps+'</em>';
}

// The resolved state is independent of the animation timeline. A restored
// session, backgrounded WebView or skipped animation displays it immediately.
export async function spinAirportWheel(wheel,value,dice=null,reduced=false){
 const route=arcs(EXITS).find(a=>a.value===value);
 const rotor=wheel.querySelector('.flight-rotor');
 if(!route||!rotor)return;
 const pair=EXITS[value-1].district&&Array.isArray(dice)&&dice.length===2&&dice.every(v=>Number.isInteger(v)&&v>=1&&v<=6)?dice:null;
 const instant=reduced||document.hidden||!rotor.animate;
 const turns=1080-route.angle;
 rotor.style.transform=rotate(-route.angle);
 const marks=wheel.querySelector('.landing-marks');
 marks.style.transform=rotate(route.angle);
 marks.innerHTML=landingMarks(route.angle);
 const casts=pair||!instant?createCasts(wheel,pair):[];
 let motion,timeout,frame,settling=false;
 const stop=()=>motion?.cancel();
 try {
  if(instant)return;
  motion=rotor.animate([
   {transform:rotate(0)},{transform:rotate(turns)}
  ],{duration,easing:'cubic-bezier(.15,.16,.29,1)'});
  const tick=()=>{
   const t=Math.min(1,(motion.currentTime||0)/duration);
   if(t>=.83&&!settling){
    settling=true;
    wheel.classList.add('wheel-landing','wheel-landed');
   }
   for(const cast of casts)cast(t);
   if(t<1&&wheel.isConnected)frame=requestAnimationFrame(tick);
  };
  tick();
  document.addEventListener('visibilitychange',stop,{once:true});
  // Some embedded browsers pause the animation timeline without firing finish.
  await Promise.race([motion.finished,new Promise(done=>{timeout=setTimeout(done,duration+350);})]);
 } catch {
  // Any cancellation falls through to the same static landing as reduced motion.
 } finally {
  if(frame)cancelAnimationFrame(frame);
  clearTimeout(timeout);
  document.removeEventListener('visibilitychange',stop);
  stop();
  for(const cast of casts)cast(1);
  if(settling)wheel.classList.remove('wheel-landing');
  wheel.classList.add('wheel-landed');
  showPace(wheel,pair);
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
     <div class="flight-pace" hidden></div>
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
