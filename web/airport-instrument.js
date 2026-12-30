import {EXITS,POLITICAL_EXITS,TILE_BY_ID,airportTransferInfo} from './engine.js';
import {endTurnLabel} from './arrival-ui.js';
import {createCasts} from './airport-casts.js';
import {arrivalScenes,compactArt} from './asset-variants.js';
export {castPosition} from './airport-casts.js';
import {flightMotion,sectorAt} from './airport-drive.js';
export const AIRPORT_ART = './assets/collection-airport/';

// The four emblems, their leather and the hub come from the same 404px dial.
// Each [x,y,size] is the centre and diameter of one badge in that painting.
const politicalDial=AIRPORT_ART+'political-dial.webp';
const politicalArt={
 9:{stamp:[126,124,109],leather:'#10264c',light:'#b1ceff',scene:'./assets/debate/hall.webp'},
 10:{stamp:[277,125,104],leather:'#541613',light:'#ffb886',scene:'./assets/finale/win.webp'},
 11:{stamp:[282,275,108],leather:'#123314',light:'#96edba',scene:compactArt(arrivalScenes[4])},
 12:{stamp:[122,275,103],leather:'#39103a',light:'#d9b7ff',scene:'./assets/edition/lawyer.webp'}
};
const isPolitical=exits=>exits[0].value===POLITICAL_EXITS[0].value;
const teeth=exits=>isPolitical(exits)?24:25;

// The fixed aircraft points north. The painted ring turns around its hub.
// All angular positions are clockwise from north, including the neutral divider.
function arcs(exits){
 // The debate lecterns fill the upper left quadrant, the ballot the upper right.
 let edge=isPolitical(exits)?-90:-exits[0].chance*1.8;
 return exits.map(({chance,value})=>{
  const start=edge;
  edge=+(edge+chance*3.6).toFixed(3);
  const center=+((start+edge)/2).toFixed(3);
  return {value,start,end:edge,angle:center<0?center+360:center};
 });
}
const point=(radius,degrees)=>{
 const a=degrees*Math.PI/180;
 return [617+Math.sin(a)*radius,618-Math.cos(a)*radius].map(v=>+v.toFixed(2));
};
function wedge({start,end},inset=0,rim=503){
 const inner=166+inset,outer=rim-inset;
 const edge=(radius,angle,side)=>point(radius,angle+side*inset*180/(Math.PI*radius));
 return 'M'+edge(inner,start,1)+'L'+edge(outer,start,1)+'A'+outer+' '+outer+' 0 0 1 '+edge(outer,end,-1)+
  'L'+edge(inner,end,-1)+'A'+inner+' '+inner+' 0 0 0 '+edge(inner,start,1)+'Z';
}

// The legend, outcome, and airport rules share the same minted artwork.
export function flightIcon(id){
 let style='';
 if(politicalArt[id]){
  const [x,y,size]=politicalArt[id].stamp;
  const at=v=>(v-size/2)*100/(404-size)+'%';
  style=` style="--stamp:${at(x)} ${at(y)} / ${40400/size}%"`;
 }
 return `<i class="flight-badge flight-${id}"${style} aria-hidden="true"></i>`;
}
function departureHeader(political){
 return `<div class="departures-head">
  <svg class="takeoff-sign" viewBox="0 0 32 32" aria-hidden="true">
   <path fill="currentColor" d="M3 25h26v2H3zm2-6L2 12l2-1 5 4 5-2-7-8 3-1 10 7 6-2c4-1 5 2 2 4l-19 7z"/>
  </svg>
  <span>${political?'Политическая рулетка':'Вылеты'}</span>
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
 const political=isPolitical(exits);
 const compact={1:'Округ',6:'Следствие',7:'У суда',8:'Выбор'};
 const label=(title,short)=>full&&short?`<span class="flight-long">${title}</span><span class="flight-short">${short}</span>`:`<span>${title}</span>`;
 const effects={9:'На кону до 2%',10:'+1% голосов',11:lenin?'Без пропуска':'Пропуск хода',12:'Замена одной карты'};
 const rows=political?exits.map(e=>[e.value,e.name,effects[e.value]]):[
  [1,'Федеральный округ','Сумма кубиков'],
  [5,'Президент',lenin?'Без пропуска':'Пропуск хода'],
  [7,'Остановка у суда','Без обвинения'],
  [6,'Под следствием',lenin?'Выход за 0 ₽':'До 3 ходов'],
  [8,'Свободный выбор','Любая из '+Object.keys(TILE_BY_ID).length+' клеток']
 ];
 return rows.slice(full||political?0:1).map(([id,name,note])=>{
  const exit=exits.find(x=>x.value===id);
  const chance=(id===1?'<b>4 × </b>':'')+(full?splitFlaps(exit.chance):exit.chance)+'<em>%</em>';
  return `<div class="flight-row flight-${id}">${flightIcon(id)}${label(name,compact[id])}<small>${note}</small><strong>${chance}</strong></div>`;
 }).join('');
}
export function routeKey(exits,lenin=false){
 return '<div class="airport-key">'+keyRows(exits,lenin,false)+'</div>';
}

// One recess per 4% in classic mode, six per quadrant in political mode.
// Its teeth cross the fixed tip at the same angles as the sound detents.
function detents(count){
 const pitch=360/count;
 const seats=Array.from({length:count},(_,i)=>`<g transform="rotate(${i*pitch})">
  <path d="M-55-486Q0-493 55-486" stroke="#38200b" stroke-width="15"/>
  <path d="M-55-486Q0-493 55-486" stroke="url(#slot-rim)" stroke-width="10"/>
  <path d="M-5-489l5-6 5 6-5 5z" fill="#fff2b0"/>
  <g transform="rotate(${pitch/2})"><path d="M-5-504h10l-3 24h-4z" fill="#efcb83"/></g>
 </g>`).join('');
 return `<defs>
  <linearGradient id="slot-rim" x1="0" x2="1"><stop stop-color="#846339"/><stop offset=".46" stop-color="#d6ad70"/><stop offset=".53" stop-color="#fff5c3"/><stop offset="1" stop-color="#825224"/></linearGradient>
  <linearGradient id="route-rim" x1="0" y1="0" x2=".82" y2="1">
   <stop stop-color="#ab6e2d"/><stop offset=".22" stop-color="#ffe4a3"/><stop offset=".44" stop-color="#bd7832"/>
   <stop offset=".63" stop-color="#ffebae"/><stop offset="1" stop-color="#a66735"/>
  </linearGradient>
 </defs><g transform="translate(617 618)" fill="none">
  <circle r="492" stroke="#150f0b" stroke-width="26"/>
  <circle r="479" stroke="url(#route-rim)" stroke-width="5"/>${seats}</g>`;
}

function flightPointer(){
 return `<svg class="flight-pointer" viewBox="0 0 108 146" aria-hidden="true">
  <defs>
   <linearGradient id="aero-brass">
    <stop stop-color="#88451d"/><stop offset=".14" stop-color="#fff1b7"/><stop offset=".25" stop-color="#ce8b3c"/>
    <stop offset=".51" stop-color="#fff8d5"/><stop offset=".68" stop-color="#b9702b"/><stop offset="1" stop-color="#663515"/>
   </linearGradient>
   <radialGradient id="aero-light" cx=".35" cy=".23" r=".75">
    <stop stop-color="#fff"/><stop offset=".32" stop-color="#ffea8b"/><stop offset=".6" stop-color="#ff9e14"/><stop offset="1" stop-color="#7c2504"/>
   </radialGradient>
  </defs>
  <path fill="url(#aero-brass)" stroke="#4b210a" stroke-width="3" d="M6 17L22 4H86l16 13v24L79 80L54 140L29 80L6 41Z"/>
  <path fill="#392213" stroke="#fff1bd" stroke-width="2" d="M15 22l13-10h52l13 10v17L54 115L15 39Z"/>
  <path fill="#f3b552" d="M21 39L54 63V111Z"/><path fill="#9d541e" d="M87 39L54 63V111Z"/>
  <path fill="#fff3ba" d="M50 58h8l-4 55Z"/>
  <circle cx="54" cy="39" r="32" fill="#35190b"/><circle cx="54" cy="39" r="28" fill="url(#aero-brass)"/>
  <circle class="beacon" cx="54" cy="39" r="19" fill="url(#aero-light)" stroke="#4b280c" stroke-width="3"/>
  <path fill="#fffce5" d="M44 26q14-7 19 3q-14-2-22 8Z"/>
 </svg>`;
}

export function dialPlate(exits,guide=false){
 const slices=arcs(exits);
 const political=isPolitical(exits);
 const title=exits.map(e=>e.name+' '+e.chance+'%').join(', ');
 const awards=slices.map(arc=>`<path class="instrument-sector" data-sector="${arc.value}" d="${wedge(arc)}" fill="transparent"/>`).join('');
 const anchors=[[618,189],[951,634],[773,1033],[474,1034]];
 const labels=political?'':anchors.map(([x,y],i)=>`<g transform="translate(${x} ${y})"><text class="air-inscription" y="16" text-anchor="middle">${exits[i].district}</text></g>`).join('');
 const plate=political?
  `<image x="3" y="4" width="1228" height="1228" href="${politicalDial}" style="clip-path:circle(48.45% at 49.20255% 49.2823%)"/>`:
  `<image width="1254" height="1254" href="${AIRPORT_ART}flight-dial.webp?v=kremlin" style="clip-path:circle(48.95% at 49.65% 49.75%)"/>`;
 return `<svg class="${guide?'rb-compass':'instrument-plate'}" viewBox="0 0 1254 1254" role="img" aria-label="${title}">
  ${plate}${awards}${labels}${guide?'':detents(teeth(exits))}</svg>`;
}

export function airportInstrument(exits){
 const markers=arcs(exits).map(({angle})=>`<g transform="rotate(${angle})"><path d="M-32-516 Q0-522 32-516"/><path fill="#f3d9a8" d="M0-523l6 10-6 10-6-10Z"/></g>`).join('');
 return `<div class="wheel-wrap">
  <svg class="flight-radar" viewBox="-570 -570 1140 1140" fill="none" stroke="#f8d59b" aria-hidden="true">
   <circle r="513" stroke-opacity=".44"/><circle r="539" stroke-opacity=".46" stroke-dasharray="1 9.02" stroke-width="6"/><path d="M0-534V-557M-534 0h-23M0 534v23M534 0h23" stroke-width="1.4"/>${markers}
  </svg>
  <img class="relief-source" hidden alt="" src="${isPolitical(exits)?politicalDial:landArt}" decoding="async" draggable="false">
  <div class="flight-rotor">${dialPlate(exits)}<div class="landing-marks" aria-hidden="true"></div></div>
  <span class="bezel-glint" aria-hidden="true"></span>${flightPointer()}
  <span class="wheel-hub" aria-hidden="true"></span>
  <span class="wheel-needle" aria-hidden="true"><i></i></span>
 </div>`;
}

const planeSilhouette = 'M320 146l5 35-1 104 4 27 32 23v5l-32-7-2 11 8 7v5l-14-4-14 4v-5l8-7-2-11-32 7v-5l32-23 4-27-1-104Z';

export function airportPlane(className = '') {
 return `<svg class="${className}" viewBox="271 141 98 223" aria-hidden="true"><path class="airport-plane-icon" d="${planeSilhouette}"/></svg>`;
}



const rotate=angle=>'rotate('+angle+'deg)';
// Upright, uninterrupted landscape reliefs. The atlas has four 400px scenes
// and four 200px scenes. Its edges fade into the leather under the brass ribs.
const engravings=[
 // width, height, subject centre (fraction of the tile), leather, enamel
 [455,391,.526,.462,'#512407','#ffba59'],
 [364,351,.52,.414,'#042f38','#67f6f7'],
 [371,398,.503,.375,'#520d0c','#ff9267'],
 [341,319,.516,.381,'#1c320b','#c4f575'],
 [173,186,.5,.5,'#081838','#86cbff'],
 [93,104,.5,.46,'#570714','#ff7b71'],
 [93,104,.5,.46,'#063d27','#6affc8'],
 [146,130,.5,.48,'#350e35','#e091ff']
];
const landArt=AIRPORT_ART+'flight-reliefs.webp';
function arrivalView(panel,value){
 const frame=panel?.querySelector('.flight-scenery');
 if(!frame?.append)return;
 const image=document.createElement('img');
 image.className='flight-arrival';
 image.alt='';
 image.draggable=false;
 image.decoding='async';
 image.onload=()=>image.classList.add('loaded');
 image.onerror=()=>image.remove();
 image.src=politicalArt[value]?.scene??compactArt(arrivalScenes[value-1]);
 frame.append(image);
}

// On landing the four seals stand upright under the aircraft. Crop the same
// symbols as on the departures board, without rotating their illustrations.
function politicalMarks(sectors,angle){
 const emblems=sectors.map(({value,start,end,angle:center})=>{
  const {stamp:[sx,sy,size],leather,light}=politicalArt[value];
  const chosen=angle===center;
  const sector={start:start-angle,end:end-angle},outline=wedge(sector,0,478);
  const [x,y]=point(322,center-angle);
  const radius=chosen?138:118;
  return `<g data-mark="${value}" class="landing-mark${chosen?' landed-here':''}" style="--enamel:${light}">
   <clipPath id="medal-${value}"><circle cx="${x}" cy="${y}" r="${radius}"/></clipPath>
   <path d="${outline}" fill="${leather}" stroke="url(#route-rim)" stroke-width="5"/>
   <path d="${outline}" fill="url(#medal-grain)" style="mix-blend-mode:overlay"/>
   <path d="${outline}" fill="url(#medal-shade)"/>
   <g transform="translate(617 618) rotate(${center-angle})" fill="url(#route-rim)">
    <path d="M-166 -322l-28 9-12-9 12-9ZM166 -322l28 9 12-9-12-9Z"/>
    <path d="M-167 -319l-14 5-7-5 7-5ZM167 -319l14 5 7-5-7-5Z" fill="#ffefb5"/>
   </g>
   <circle cx="${x}" cy="${y+4}" r="${radius+11}" fill="#090508" stroke="url(#route-rim)" stroke-width="3"/>
   <g clip-path="url(#medal-${value})">
    <svg x="${x-radius}" y="${y-radius}" width="${radius*2}" height="${radius*2}" viewBox="${sx-size/2} ${sy-size/2} ${size} ${size}">
     <use href="#medal-plate"/>
    </svg>
   </g>
   <circle cx="${x}" cy="${y}" r="${radius}" fill="none" stroke="url(#route-rim)" stroke-width="${chosen?8:5}"/>
   ${chosen?`<path class="relief-edge" d="${wedge(sector,13,478)}" fill="none" stroke="${light}" stroke-width="13"/>
   <path class="relief-highlight" d="${wedge(sector,8,478)}"/>`:''}
  </g>`;
 }).join('');
 return `<svg viewBox="0 0 1254 1254" class="engraved-ring">
  <defs>
   <image id="medal-plate" href="${politicalDial}" width="404" height="404"/>
   <pattern id="medal-grain" width="270" height="270" patternUnits="userSpaceOnUse">
    <image href="${AIRPORT_ART}panel-leather.webp" width="270" height="270" style="filter:grayscale(1) brightness(5)"/>
   </pattern>
   <radialGradient id="medal-shade" gradientUnits="userSpaceOnUse" cx="617" cy="618" r="480">
    <stop offset=".34" stop-color="#080508" stop-opacity=".85"/><stop offset=".64" stop-color="#ffdc8d" stop-opacity=".05"/>
    <stop offset="1" stop-color="#060307" stop-opacity=".7"/>
   </radialGradient>
  </defs>${emblems}</svg>`;
}

function landingMarks(angle,withDice){
 const signs=[];
 const paintings=arcs(EXITS).map(({value,start,end,angle:center},i)=>{
  const district=EXITS[i].district,chosen=angle===center;
  const bearing=center-angle;
  const sector={start:start-angle,end:end-angle};
  const outline=wedge(sector,0,478);
  const [w,h,cx,cy,leather,light]=engravings[i];
  const south=Math.max(0,-Math.cos(bearing*Math.PI/180));
  const sx=district?(i%2)*400:(i-4)*200;
  const sy=district?Math.floor(i/2)*400:800;
  const size=district?400:200;
  const radius=district?337-33*south:value===5?364:392;
  const [x,y]=point(radius,bearing);
  // When two dice dock on the hub, allow more headroom for the two
  // engravings directly below them. Keep all four nameplates level.
  const belowDice=district&&withDice&&south>.7;
  const width=w*(belowDice ? .87:1),height=h*(belowDice ? .78:chosen&&district ? .9:1);
  const top=y-cy*height+(belowDice?11:district?-20:0);
  const active=chosen?' landed-here':'';
  if(district){
   const b=district.length===4?110:88;
   const baseline=y+(chosen?92:belowDice?101:95);
   signs.push(`<g transform="translate(${x} ${baseline})" class="flight-name${active}">
    <path d="M${-b+12}-29H${b-12}L${b} -17V17L${b-12} 29H${-b+12}L${-b} 17V-17Z"/>
    <text text-anchor="middle" y="17">${district}</text>
   </g>`);
  }
  return `<g data-mark="${value}" class="landing-mark${active}" style="--enamel:${light}">
   <clipPath id="landing-edge-${value}"><path d="${outline}"/></clipPath>
   <g clip-path="url(#landing-edge-${value})">
    <path d="${outline}" fill="${leather}"/>
    <svg x="${x-cx*width}" y="${top}" width="${width}" height="${height}" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="hidden">
     <g mask="url(#relief-margin)">
      <svg width="100" height="100" viewBox="${sx+1} ${sy+1} ${size-2} ${size-2}" preserveAspectRatio="none" overflow="hidden">
       <use href="#route-paintings"/>
      </svg>
     </g>
    </svg>
    <path class="relief-shade" d="${outline}" fill="url(#relief-depth)"/>
    ${chosen?`<path class="relief-edge" d="${outline}" fill="none" stroke="${light}" stroke-width="16"/>`:''}
   </g>
   <path d="${outline}" fill="none" stroke="url(#route-rim)" stroke-width="5"/>
   ${chosen?`<path class="relief-highlight" d="${wedge(sector,8,478)}"/>`:''}
  </g>`;
 }).join('');
 return `<svg viewBox="0 0 1254 1254" class="engraved-ring">
  <defs>
   <image id="route-paintings" href="${landArt}" width="800" height="1000"/>
   <linearGradient id="relief-x"><stop/><stop offset=".09" stop-color="white"/><stop offset=".91" stop-color="white"/><stop offset="1"/></linearGradient>
   <linearGradient id="relief-y" x2="0" y2="1"><stop/><stop offset=".063" stop-color="white"/><stop offset=".82" stop-color="white"/><stop offset="1"/></linearGradient>
   <mask id="relief-sides"><rect width="100" height="100" fill="url(#relief-x)"/></mask>
   <mask id="relief-margin"><rect width="100" height="100" fill="url(#relief-y)" mask="url(#relief-sides)"/></mask>
   <radialGradient id="relief-depth" gradientUnits="userSpaceOnUse" cx="617" cy="618" r="480">
    <stop offset=".34" stop-color="#0b0602" stop-opacity=".85"/><stop offset=".53" stop-color="#0d0601" stop-opacity=".03"/>
    <stop offset=".84" stop-color="#0d0601" stop-opacity="0"/><stop offset="1" stop-color="#0d0601" stop-opacity=".61"/>
   </radialGradient>
   <linearGradient id="relief-brass" x2="0" y2="1"><stop stop-color="#fff5c3"/><stop offset=".6" stop-color="#eeb763"/><stop offset="1" stop-color="#c18136"/></linearGradient>
  </defs>${paintings}${signs.join('')}</svg>`;
}
function showPace(wheel,dice,value){
 const panel=wheel.closest('.airport-navigation');
 const title=panel?.querySelector('.flight-title span');
 if(title)title.textContent=politicalArt[value]?'СОБЫТИЕ':'МАРШРУТ';
 const pace=panel?.querySelector('.flight-pace');
 if(!pace)return;
 const district=EXITS[value-1]?.district;
 const code=panel.querySelector('.flight-code');
 if(code&&district)code.innerHTML=splitFlaps(district);
 pace.hidden=!dice;
 if(!dice){pace.textContent='';return;}
 const [a,b]=dice,n=a+b;
 const steps=n>=2&&n<=4?'шага':'шагов';
 pace.innerHTML='<b>'+a+'</b> + <b>'+b+'</b> <span>=</span> <em>'+n+' '+steps+'</em>';
}

// The resolved state is independent of the animation timeline. A restored
// session, backgrounded WebView or skipped animation displays it immediately.
export async function spinAirportWheel(wheel,value,dice=null,reduced=false,options={}){
 const political=!!politicalArt[value];
 const exits=political?POLITICAL_EXITS:EXITS;
 const sectors=arcs(exits);
 const route=sectors.find(a=>a.value===value);
 const rotor=wheel.querySelector('.flight-rotor');
 if(!route||!rotor)return;
 const pair=EXITS[value-1]?.district&&Array.isArray(dice)&&dice.length===2&&dice.every(v=>Number.isInteger(v)&&v>=1&&v<=6)?dice:null;
 const instant=reduced||document.hidden||!rotor.animate;
 const plan=flightMotion(route.angle,options.launch,{teeth:teeth(exits),casts:!political});
 const {from,end,duration,castDelay,progress}=plan;
 const panel=wheel.closest('.airport-navigation');
 panel?.style?.setProperty('--flight-duration',duration+'ms');
 arrivalView(panel,value);
 rotor.style.transform=rotate(-route.angle);
 // Keep the original painted wheel if a slow connection delays the reliefs.
 const source=wheel.querySelector('.relief-source');
 if(source?.tagName==='IMG'&&!source.naturalWidth){
  wheel.classList.add('loading-reliefs');
  source.addEventListener('load',()=>wheel.classList.remove('loading-reliefs'),{once:true});
 }
 const marks=wheel.querySelector('.landing-marks');
 marks.style.transform=rotate(route.angle);
 marks.innerHTML=political?politicalMarks(sectors,route.angle):landingMarks(route.angle,!!pair);
 const casts=!political&&(pair||!instant)?createCasts(wheel,pair,end<from):[];
 const pointer=wheel.querySelector('.flight-pointer');
 let motion,timeout,frame,settling=false;
 const stop=()=>motion?.cancel();
 try {
  if(instant)return;
  const frames=Array.from({length:61},(_,i)=>({transform:rotate(from+(end-from)*progress(i/60))}));
  motion=rotor.animate(frames,{duration,easing:'linear'});
  options.onStart?.(plan);
  let passing=0;
  const tick=()=>{
   const t=Math.min(1,(motion.currentTime||0)/duration);
   const rotation=from+(end-from)*progress(t);
   const underNose=sectorAt(rotation,sectors);
   // The small pawl rides over a tooth and springs back. The aircraft
   // remains perfectly still. Only the slower clicks need visible travel.
   if(pointer&&t>.5){
    const phase=Math.abs(rotation/plan.pitch-Math.round(rotation/plan.pitch))*2;
    pointer.style.transform=rotate(Math.sign(from-end)*7*phase**3);
   }
   if(passing!==underNose){
    passing=underNose;
    showPassingRoute(wheel,passing);
   }
   if(Math.abs(end-rotation)<=70&&!settling){
    settling=true;
    wheel.classList.add('wheel-landing','wheel-landed');
   }
   const flightTime=(t*duration-castDelay)/(duration-castDelay);
   for(const cast of casts)cast(flightTime);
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
  if(pointer)pointer.style.transform='';
  for(const cast of casts)cast(1);
  if(settling)wheel.classList.remove('wheel-landing');
  wheel.classList.add('wheel-landed');
  showPace(wheel,pair,value);
 }
}


const wing=`<svg viewBox="0 0 96 48" fill="currentColor" aria-hidden="true"><path d="M1 12H30l2 5H8zm10 9h22l2 5H17zm10 9h15l4 5H27zM95 12H66l-2 5h24zm-10 9H63l-2 5h18zM75 30H60l-4 5h13z"/><path d="M48 2l5 16 11 6-11 4-5 18-5-18-11-4 11-6zM48 9v15l-9-1 7-3Z" fill-rule="evenodd"/><circle cx="48" cy="24" r="15" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
const aircraft='<svg viewBox="-7 -7 50 50" fill="currentColor" aria-hidden="true"><circle cx="18" cy="18" r="20" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M18 -6v8M-6 18h8m32 0h8M18 34v8" stroke="currentColor" stroke-width="1.6"/><path transform="rotate(32 18 18)" d="M17 3Q18 0 19 3l1.5 10 12 8.5v2l-12-4-.8 10 4 3v1.5L18 33l-5.7 1v-1.5l4-3-.8-10-12 4v-2l12-8.5z"/></svg>';

// A purely visual repeater of the sector under the nose. Keep the letters
// out of the live region so a screen reader announces only a confirmed route.
const serviceCodes={5:'ПРЕЗИДЕНТ',6:'СЛЕДСТВИЕ',7:'ОСТАНОВКА',8:'ВЫБОР',
 ...Object.fromEntries(POLITICAL_EXITS.map(e=>[e.value,e.name.toUpperCase()]))};
function showPassingRoute(wheel,value){
 const drum=wheel.closest('.airport-navigation')?.querySelector('.flight-drum');
 if(!drum?.children||drum.dataset.passing===String(value))return;
 const code=EXITS[value-1]?.district||serviceCodes[value];
 if(!code)return;
 drum.dataset.passing=String(value);
 const offset=Math.floor((drum.children.length-code.length)/2);
 for(let i=0;i<drum.children.length;i++){
  const tile=drum.children[i],letter=code[i-offset]||'';
  if(tile.textContent!==letter){
   tile.textContent=letter;
   tile.classList.toggle('tock');
  }
 }
}

const runway='<span class="flight-runway" aria-hidden="true"><i><svg viewBox="0 0 42 42" fill="currentColor"><path d="M37 19q7 2 0 4l-12 1-12 16h-3l6-16-10-1-4 5H1l1-7-1-7h1l4 5 10-1-6-16h3l12 16Z"/></svg></i></span>';
export function airportDirection(exits,primary,lenin=false,round=1){
 const political=isPolitical(exits);
 const emblems=exits.filter(e=>!e.district).map(e=>flightIcon(e.value)).join('');
 return `<div class="airport-navigation${political?' political-flight':''}">
  <div class="flight-scenery"><img id="route-landscape-image" src="${AIRPORT_ART}flight-apron.webp" alt="" width="1672" height="941" draggable="false"></div>
  <div class="flight-brand">${wing}ПРЕЗИДЕНТ<span>РАУНД ${round}</span></div>
  ${airportInstrument(exits)}
  <section class="flight-deck" aria-label="Маршрут кампании">
   <div class="flight-title" aria-hidden="true"><span>АЭРОПОРТ</span></div>
   <div class="flight-controls">
    <section class="flight-manifest airport-route-note" aria-label="Табло вылетов и вероятности маршрутов">${departureHeader(political)}${keyRows(exits,lenin,true)}</section>
    <div class="flight-result" role="status" aria-live="polite" aria-atomic="true">
     <div class="flight-strip">
      <span class="flight-code" aria-hidden="true"></span>
      ${runway}
      <div class="flight-emblem" aria-hidden="true">${emblems}</div>
      <div class="flight-pace" hidden></div>
     </div>
     <div class="flight-drum" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
     <strong class="wheel-outcome" id="wheel-outcome"></strong>
     <p class="wheel-description" id="wheel-description"></p>
    </div>
    <div id="wheel-action">${primary(aircraft+'<span>'+(political?'Крутить рулетку':'Определить маршрут')+'</span>','spin')}</div>
   </div>
  </section>
 </div>`;
}

export function airportArrival(primary,mode='classic',state) {
 const {note}=airportTransferInfo(state,mode);
 return `<div class="airport-arrival-card">
  <picture class="airport-arrival-art">
   <source media="(max-width:700px) and (orientation:portrait)" srcset="${AIRPORT_ART}transfer-portrait.webp">
   <img src="${AIRPORT_ART}transfer-wide.webp" alt="" width="1012" height="344" draggable="false">
  </picture>
  <div class="airport-arrival-copy">
   <span class="airport-arrival-crest" aria-hidden="true">${airportPlane('airport-arrival-plane')}</span>
   <span class="airport-arrival-kicker">Аэропорт</span>
   <h2>Пересадка</h2>
   <p>${note}</p>
   ${primary(state?endTurnLabel(state):'Завершить ход','end')}
  </div>
 </div>`;
}
