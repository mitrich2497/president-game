import {playVisual} from './visual-director.js';
import {PORTRAIT_ASSETS} from './design-assets.js';
import {deckEscape as esc} from './deck-folio.js';
import {PERSONAS} from './engine.js';
import {CAMPAIGN_COLORS} from './campaign-ui.js';

const template=`<link rel="stylesheet" href="./round-chart.css?v=3">
<svg aria-hidden="true" width="0" height="0" class="vault">
 <defs>
  <linearGradient id="glint" x1="0" y1="0" x2="0.5" y2="1">
   <stop stop-color="#9d6423"/><stop offset=".23" stop-color="#ffec96"/><stop offset=".48" stop-color="#fff5c3"/><stop offset=".7" stop-color="#b37026"/><stop offset="1" stop-color="#ffe2a2"/>
  </linearGradient>
  <linearGradient id="edge" x1="0" y1="0" x2="0" y2="1">
   <stop stop-color="#fffce1"/><stop offset=".19" stop-color="#eab663"/><stop offset=".44" stop-color="#fae393"/><stop offset=".57" stop-color="#bf7c36"/><stop offset=".78" stop-color="#f8c975"/><stop offset="1" stop-color="#b26f1c"/>
  </linearGradient>
  <g id="branch" fill="url(#edge)" stroke="#783e0d" stroke-width=".6">
   <path d="M1 22Q29 23 55 18L102 9Q73 21 50 21L26 23Z" />
   <path d="M14 23C28 25 43 23 48 32C32 32 33 29 14 23M37 22Q51 19 65 29Q54 31 37 22M50 20C71 17 74 28 84 23Q73 32 50 20M73 16C84 20 86 13 103 20Q86 24 73 16"/>
   <path d="M29 22C42 21 46 8 55 7Q48 18 29 22M44 21C62 20 67 9 73 3Q67 17 44 21M60 18C77 6 80 7 87 2Q82 12 60 18M81 14C96 4 103 7 115 3Q101 14 81 14"/>
  </g>
  <g id="corner" fill="none" stroke="url(#glint)" stroke-width="1.7" stroke-linecap="round">
   <path d="M2 91V38Q31 34 38 2H91M7 68V42Q36 38 42 7H68M14 60V47Q39 40 47 14H60M10 28C-4 17 8-7 25 6S19 34 14 24C23 29 27 9 16 10S7 22 17 18"/>
   <path d="M38 31Q39 41 47 32T61 29Q53 23 44 28Q33 41 31 38Q21 60 29 61Q25 51 35 46Q39 40 38 31"/>
   <path fill="url(#glint)" d="M23 51 18 59 19 52ZM51 23 59 18 52 19Z"/>
  </g>
  <g id="crown" fill="url(#edge)" stroke="#744911" stroke-width=".8">
   <path d="M2 5 11 12 18 2 25 12 34 5 30 21Q18 19 6 21Z M6 23Q18 21 30 23V26Q18 24 6 26Z"/>
   <circle cx="2" cy="5" r="2"/><circle cx="18" cy="2" r="2"/><circle cx="34" cy="5" r="2"/>
   <path d="M18 10 21 14 18 18 15 14Z" fill="#204b37"/>
  </g>
 </defs>
</svg>
<main>
 <div class="frame" aria-hidden="true">
  <svg viewBox="0 0 94 94"><use href="#corner"/></svg>
  <svg viewBox="0 0 94 94"><use href="#corner"/></svg>
  <svg viewBox="0 0 94 94"><use href="#corner"/></svg>
  <svg viewBox="0 0 94 94"><use href="#corner"/></svg>
 </div>
 <header>
  <img src="./assets/interface-v24/president-crest.png" alt="" class="crest">
  <h1>Статистика партии</h1>
  <div class="modes" role="group" aria-label="Что сравнить">
   <button id="support" aria-pressed="true"><img src="./assets/collection-candidates/reward-votes.webp" alt=""><span>Влияние</span></button>
   <button id="finance" aria-pressed="false"><img src="./assets/collection-settings/coins.webp" alt=""><span>Бюджет</span></button>
  </div>
 </header>
 <section class="body">
  <figure>
   <figcaption>
    <h2 id="axis"></h2>
    <div id="target"></div>
   </figcaption>
   <div id="graph" role="slider" aria-label="Раунд партии" title="Нажмите на график или проведите по нему, чтобы выбрать раунд" tabindex="0">
    <svg id="chart" aria-hidden="true"></svg>
    <div id="crosshair" hidden><span></span></div>
   </div>
   <div class="timeline" aria-hidden="true"><span></span>Раунды<span></span></div>
  </figure>
  <aside>
   <div class="stepper">
    <button id="before" aria-label="Предыдущий раунд"><svg viewBox="0 0 20 26" aria-hidden="true"><path d="M17 2 4 13 17 24" fill="none" stroke="url(#edge)" stroke-width="3"/></svg></button>
    <h2 id="round"></h2>
    <button id="after" aria-label="Следующий раунд"><svg viewBox="0 0 20 26" aria-hidden="true"><path d="M3 2 16 13 3 24" fill="none" stroke="url(#edge)" stroke-width="3"/></svg></button>
   </div>
   <div id="legend" role="group" aria-label="Выделить кандидата" aria-describedby="legendHint"></div>
   <p id="legendHint"></p>
  </aside>
 </section>
 <div class="recap" aria-live="polite">
   <svg viewBox="0 0 118 36" aria-hidden="true"><use href="#branch"/></svg>
   <div id="insight"></div>
   <svg viewBox="0 0 118 36" aria-hidden="true"><use href="#branch"/></svg>
 </div>
</main>
`;
const shapes=['diamond','circle','square','triangle','star','hexagon'];
const fmt=(n,decimal=false)=>n.toLocaleString('ru-RU',{maximumFractionDigits:decimal?3:0});
export const resultBudget=n=>Math.abs(n)<1000?fmt(n)+' млн ₽':fmt(n/1000,true)+' млрд ₽';
export const victoryReason=(votes,cash)=>cash>=15000?'бюджет '+resultBudget(cash):fmt(votes)+'% поддержки';

// Distances are proportional to actual round numbers, including sparse old samples.
export function chartScale(rows,metric,goal){
 const values=rows.flatMap(r=>r[metric]);
 const low=Math.min(0,...values),high=Math.max(metric==='votes'?goal:1000,...values);
 const rough=(high-low)/6;
 const unit=10**Math.floor(Math.log10(rough));
 const step=[1,2,2.5,5,10].find(n=>n*unit>=rough)*unit;
 return {low:Math.floor(low/step)*step,high:Math.ceil(high/step)*step,step};
}
// The board and the two charts keep the same seat identity across reconnects.
export function chartSeries(seats,rows,viewer){
 return seats.map(p=>({
  name:p.name,short:['catherine','catherine_i','nicholas'].includes(p.persona)?p.name:PERSONAS[p.persona].short,
  color:CAMPAIGN_COLORS[p.id],shape:shapes[p.id],photo:PORTRAIT_ASSETS[p.persona],mine:p.id===viewer,
  support:rows.map(r=>r.votes[p.id]),finance:rows.map(r=>r.cash[p.id])
 }));
}
export function mountHistory(host,seats,rows,goal,winner,viewer){
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=template;
 const players=chartSeries(seats,rows,viewer);
 const count=rows.length-1,first=rows[0].round,last=rows[count].round;
 const el=id=>root.getElementById(id);
 const legend=el('legend'),chart=el('chart'),graph=el('graph');
 legend.style.setProperty('--seats',players.length);
 legend.style.setProperty('--pairs',Math.ceil(players.length/2));
 if(players.length>4)legend.classList.add('crowded');
 let key='support',cursor=count,focus=-1,geometry,dragging=false;
 const label=n=>key==='support'?fmt(n)+'%':resultBudget(n);
 graph.setAttribute('aria-valuemin',first);
 graph.setAttribute('aria-valuemax',last);
const crown='<svg viewBox="-1 -1 38 28" aria-hidden="true"><use href="#crown"/></svg>';
function marker(shape,x,y,r,color,stroke='#081f1c',sw=1.2){
 const pos=' transform="translate('+x+' '+y+')" fill="'+color+'" stroke="'+stroke+'" stroke-width="'+sw+'" ';
 if(shape==='circle')return '<circle'+pos+'r="'+r+'"/>';
 if(shape==='star'||shape==='hexagon'){
  const n=shape==='star'?10:6;
  const points=Array.from({length:n},(_,i)=>{
   const a=i*Math.PI*2/n,radius=shape==='star'&&i%2?r*.62:r*1.38;
   return Math.sin(a)*radius+','+Math.cos(a)*radius;
  });
  return '<polygon'+pos+'points="'+points.join(' ')+'"/>';
 }
 const d=shape==='diamond'?[0,-r*1.25,r*1.25,0,0,r*1.25,-r*1.25,0]:
 shape==='triangle'?[0,-r*1.3,r*1.19,r*.95,-r*1.19,r*.95]:
 [-r,-r,r,-r,r,r,-r,r];
 return '<polygon'+pos+'points="'+d.join(' ')+'"/>';
}
function drawLegend(){
 legend.innerHTML=players.map((p,i)=>
  '<button class="candidate" aria-pressed="false" style="--color:'+p.color+'" data-key="'+i+'">'+
  '<span class="portrait"><img src="'+p.photo+'" alt="">'+(i===winner?'<span class="winner-label" title="Победитель">'+crown+'</span>':'')+(p.mine?'<span class="self-label">Вы</span>':'')+'</span>'+
  '<span class="person"><strong><span class="short">'+esc(p.short)+'</span><span class="full">'+esc(p.name)+'</span></strong><span class="score">'+
  '<svg viewBox="0 0 42 21" aria-hidden="true"><path d="M1 10.5H41" stroke="currentColor" stroke-width="2.5"/>'+
  marker(p.shape,21,10.5,6.7,p.color)+'</svg><span></span></span></span></button>').join('');
 [...legend.children].forEach((btn,i)=>btn.addEventListener('click',()=>selectLine(focus===i?-1:i)));
}
function selectLine(who){
 focus=who;
 el('legendHint').textContent=focus===-1?'Нажмите на игрока, чтобы выделить линию':'Нажмите снова, чтобы снять выделение';
 [...legend.children].forEach((btn,i)=>{
  btn.setAttribute('aria-pressed',String(i===focus));
  btn.classList.toggle('inactive',focus!==-1&&focus!==i);
  el('line-'+i)?.setAttribute('opacity',focus===-1||focus===i?1:.17);
 });
 if(focus!==-1)el('lines')?.append(el('line-'+focus));
}
let revealedMetric;
function drawChart(){
 const w=graph.clientWidth,h=graph.clientHeight;
 if(!w||!h)return;
 const pad=Math.max(w>270&&h>165?12:10,Math.min(w*.018,h*.049,28));
 const {low,high,step}=chartScale(rows,key==='support'?'votes':'cash',goal);
 const tickLabel=v=>fmt(key==='support'?v:v/1000,true);
 const tickWidth=Math.max(tickLabel(low).length,tickLabel(high).length);
 const left=pad*Math.max(2.85,.75+tickWidth*.63),right=w-pad*Math.max(1.25,String(last).length*.38),top=pad*1.05,bottom=h-pad*1.86;
 const x=i=>count?left+(right-left)*(rows[i].round-first)/(last-first):(left+right)/2;
 const y=v=>bottom-(bottom-top)*(v-low)/(high-low);
 geometry={left,right,top,bottom,x,y};
 chart.setAttribute('viewBox','0 0 '+w+' '+h);
 const radius=Math.max(2.4,pad*.24);
 let content='<defs><linearGradient id="tint" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#f8be4c" stop-opacity=".12"/><stop offset="1" stop-color="#f8be4c" stop-opacity=".01"/></linearGradient></defs>';
 const txt=(a,b,t,anchor)=>'<text x="'+a+'" y="'+b+'" fill="#dbcba7" font-size="'+pad+'" text-anchor="'+anchor+'">'+t+'</text>';
 for(let v=low;v<=high;v+=step){
  content+='<path d="M'+left+' '+y(v)+'H'+right+'" stroke="#bfa873" stroke-opacity="'+(v===0?.73:.24)+'"/>'+
   txt(left-.42*pad,y(v)+pad*.34,tickLabel(v),'end');
 }
 const labels=Math.max(2,Math.floor((right-left)/pad/Math.max(3.5,String(last).length*.7+1)));
 const stride=Math.ceil((last-first)/labels)||1;
 for(let r=0;r<=count;r++){
  const round=rows[r].round;
  if(r!==count&&r!==0&&((round-first)%stride||last-round<stride*.72))continue;
  content+='<path d="M'+x(r)+' '+top+'V'+bottom+'" stroke="#d0bb78" stroke-opacity="'+(r===0?.64:.13)+'"/>'+
   txt(x(r),bottom+pad*1.5,round,'middle');
 }
 const threshold=key==='support'?goal:15000;
 if(threshold<=high)content+='<path d="M'+left+' '+y(threshold)+'H'+right+'" stroke="#fddc7a" stroke-dasharray="6 6" stroke-opacity=".55"/>';
 content+='<g id="lines">';
 for(let i=players.length-1;i>=0;i--){
  const p=players[i];
  const d=p[key].map((v,t)=>(t===0?'M':'L')+x(t)+' '+y(v)).join(' ');
  content+='<g id="line-'+i+'" stroke-linecap="round" stroke-linejoin="round" fill="none">';
  if(i===winner&&key==='support'&&count)content+='<path d="'+d+'V'+bottom+'H'+left+'Z" fill="url(#tint)"/>';
  content+='<path d="'+d+'" stroke="#02170c" stroke-opacity=".82" stroke-width="'+pad*.43+'"/>'+
   '<path d="'+d+'" stroke="'+p.color+'" stroke-width="'+pad*.61+'" opacity=".09"/>'+
   '<path d="'+d+'" stroke="'+p.color+'" stroke-width="'+Math.max(1.9,pad*.174)+'"/>';
  for(const [t,v] of p[key].entries()){
   const end=t===count;
   if(end||t%Math.max(2,Math.ceil(count/12))===0)content+=marker(p.shape,x(t),y(v),end?radius*1.45:radius*.78,p.color);
  }
  content+='<g id="dot-'+i+'"></g></g>';
 }
 chart.innerHTML=content+'</g>';
 selectLine(focus);
 current(cursor);
 if(key!==revealedMetric){
  revealedMetric=key;
  playVisual(el('lines'),[{clipPath:'inset(-5% 98% -5% -5%)'},{clipPath:'inset(-5% -5% -5% -5%)'}],{duration:570});
 }
}
function current(t){
 if(!geometry)return;
 cursor=Math.max(0,Math.min(count,t));
 const round=rows[cursor].round;
 el('round').innerHTML=round?'Раунд '+round+' <span>/ '+last+'</span>':'Старт';
 el('before').disabled=cursor===0;
 el('after').disabled=cursor===count;
 graph.setAttribute('aria-valuenow',round);
 graph.setAttribute('aria-valuetext',(round?'Раунд '+round:'Старт')+'. '+players.map(p=>p.name+' '+label(p[key][cursor])).join(', '));
 el('axis').textContent=key==='support'?'Поддержка, %':'Бюджет, млрд ₽';
 el('target').innerHTML=crown+(key==='support'?'Цель — '+goal+'%':'Цель — 15 млрд ₽');
 const {x,y,top,bottom}=geometry;
 const cross=el('crosshair');
 cross.hidden=cursor===count;
 cross.style.left=x(cursor)+'px';
 cross.style.top=top+'px';
 cross.style.height=bottom-top+'px';
 cross.firstChild.textContent=round||'Старт';
 players.forEach((p,i)=>{
  const v=p[key][cursor];
  legend.children[i].querySelector('.score span').textContent=label(v);
  legend.children[i].setAttribute('aria-label',p.name+(p.mine?', вы':'')+(i===winner?', победитель':'')+', '+label(v));
  el('dot-'+i).innerHTML=marker(p.shape,x(cursor),y(v),Math.max(3,Math.min(7,graph.clientWidth/126)),p.color,'#fff5cd');
 });
 const most=Math.max(...players.map(p=>p[key][cursor]));
 const leaders=players.filter(p=>p[key][cursor]===most);
 let insight;
 if(!count)insight='В сохранении есть данные только за последний раунд.';
 else if(!round)insight='Старт кампании. Выберите раунд на графике.';
 // The winner can differ from the leader in the currently selected metric.
 else if(cursor===count)insight='Победитель — <b>'+esc(players[winner].name)+'</b><span>'+victoryReason(rows[count].votes[winner],rows[count].cash[winner])+'</span>';
 else if(leaders.length===1)insight='<b>'+esc(leaders[0].name)+'</b> '+(key==='support'?'лидирует по поддержке':'лидирует по бюджету')+' — '+label(most);
 else insight='Лидерство делят '+leaders.length+' '+(leaders.length>4?'кандидатов':'кандидата')+' · '+label(most);
 el('insight').innerHTML=insight;
}
function choose(next){
 key=next;
 for(const id of ['support','finance'])el(id).setAttribute('aria-pressed',String(key===id));
 drawChart();
}
for(const id of ['support','finance'])el(id).onclick=()=>choose(id);
el('before').onclick=()=>current(cursor-1);
el('after').onclick=()=>current(cursor+1);
function point(e){
 if(!geometry)return;
 const offset=e.clientX-graph.getBoundingClientRect().left;
 const closest=rows.reduce((best,row,i)=>Math.abs(offset-geometry.x(i))<Math.abs(offset-geometry.x(best))?i:best,0);
 if(closest!==cursor)current(closest);
}
graph.addEventListener('pointerdown',e=>{dragging=true;graph.setPointerCapture(e.pointerId);point(e)});
graph.addEventListener('pointermove',e=>{if(dragging)point(e)});
graph.addEventListener('lostpointercapture',()=>dragging=false);
root.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||!geometry)return;
 const t={ArrowLeft:cursor-1,ArrowRight:cursor+1,ArrowDown:cursor-1,ArrowUp:cursor+1,Home:0,End:count}[e.key];
 if(t!==undefined){e.preventDefault();e.stopPropagation();current(t);}
});
drawLegend();
let frame;
const observer=new ResizeObserver(()=>{
 cancelAnimationFrame(frame);
 frame=requestAnimationFrame(drawChart);
});
const dialog=host.closest('dialog');
function cleanup(){
 if(host.isConnected&&dialog.open)return;
 cancelAnimationFrame(frame);
 observer.disconnect();
 dialog.removeEventListener('close',cleanup);
}
dialog.addEventListener('close',cleanup);
const ready=()=>{
 if(!host.isConnected||!dialog.open)return;
 observer.observe(graph);
 drawChart();
 host.style.visibility='visible';
 el('support').focus({preventScroll:true});
};
const sheet=root.querySelector('link');
if(sheet.sheet)ready();
else{ host.style.visibility='hidden';sheet.onload=ready;sheet.onerror=ready; }
}
