import {playVisual} from './visual-director.js';
import {AVATAR_ASSETS} from './design-assets.js';
import {deckEscape as esc} from './deck-folio.js';
import {PERSONAS,money} from './engine.js';
import {CAMPAIGN_COLORS} from './campaign-ui.js';

const template=`<link rel="stylesheet" href="./round-chart.css?v=8">
<svg aria-hidden="true" width="0" height="0" class="vault">
 <defs>
  <linearGradient id="edge" x1="0" y1="0" x2="0" y2="1">
   <stop stop-color="#fffce1"/><stop offset=".19" stop-color="#eab663"/><stop offset=".44" stop-color="#fae393"/><stop offset=".57" stop-color="#bf7c36"/><stop offset=".78" stop-color="#f8c975"/><stop offset="1" stop-color="#b26f1c"/>
  </linearGradient>
  <g id="crown" fill="url(#edge)" stroke="#744911" stroke-width=".8">
   <path d="M2 5 11 12 18 2 25 12 34 5 30 21Q18 19 6 21Z M6 23Q18 21 30 23V26Q18 24 6 26Z"/>
   <circle cx="2" cy="5" r="2"/><circle cx="18" cy="2" r="2"/><circle cx="34" cy="5" r="2"/>
   <path d="M18 10 21 14 18 18 15 14Z" fill="#204b37"/>
  </g>
  <g id="river" fill="none" stroke="url(#edge)" stroke-linejoin="round" stroke-width=".85">
   <path d="M1 43H156M0 39H31V22L36 19L41 22V39H48V28H60V39H72V23L79 17L85 23V39H103V30L111 25L119 30V39H147M74 21V13L79 2L83 13V21M79 2V0M31 22L36 10L41 22M50 28Q54 18 58 28M54 23V19M105 29V25Q111 10 117 25V29M111 17V12"/>
   <path d="M1 34H20V27H29M7 39V30H15V39M31 25H41M35 28V36M38 28V36M52 31V36M56 31V36M72 25H85M75 26V38M82 26V38M78 32V38M88 39V31H99V39M91 33V37M96 33V37M104 31H118M107 33V37M111 33V37M115 33V37M120 32H126V39M128 35H133V39"/>
   <path d="M4 47H67M73 47H122M125 47H149M13 50H28M30 50H84M88 50H117M39 53H68M74 53H91M32 17L14 12H2M84 9H100M87 12H125M117 15H149M126 25H163" opacity=".6"/>
  </g>
 </defs>
</svg>
<main>
 <header>
  <img src="./assets/interface-v24/president-crest.png" alt="" class="crest">
  <h1>Статистика<span> партии</span></h1>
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
    <div id="crosshair" hidden></div>
    <div id="rail" hidden><span></span></div>
   </div>
   <div class="stepper">
    <svg viewBox="0 0 165 55" class="skyline" aria-hidden="true"><use href="#river"/></svg>
    <button id="before" aria-label="Предыдущий раунд"><svg viewBox="0 0 20 26" aria-hidden="true"><path d="M17 2 4 13 17 24" fill="none" stroke="url(#edge)" stroke-width="3"/></svg></button>
    <h2 id="round"></h2>
    <button id="replay" type="button" aria-label="Воспроизвести партию" aria-controls="graph" aria-pressed="false">
     <svg viewBox="0 0 24 24" aria-hidden="true"><path class="play" d="M5 2 22 12 5 22Z"/><path class="pause" d="M4 3H10V21H4ZM14 3H20V21H14Z"/></svg>
    </button>
    <button id="after" aria-label="Следующий раунд"><svg viewBox="0 0 20 26" aria-hidden="true"><path d="M3 2 16 13 3 24" fill="none" stroke="url(#edge)" stroke-width="3"/></svg></button>
    <svg viewBox="0 0 165 55" class="skyline" aria-hidden="true"><use href="#river"/></svg>
   </div>
  </figure>
  <aside>
   <div class="recap" aria-live="polite" aria-atomic="true">
    <div class="medal"><img alt=""></div>
    <div id="insight"></div>
    <div class="gap" id="difference"></div>
   </div>
   <div id="legend" role="group" aria-label="Выделить кандидата" aria-describedby="legendHint"></div>
   <p id="legendHint"><span><svg viewBox="-1 -1 38 28" aria-hidden="true"><use href="#crown"/></svg><span id="outcome"></span></span><span id="hint"></span></p>
  </aside>
 </section>
</main>
`;
const shapes=['diamond','circle','square','triangle','star','hexagon'];
const fmt=(n,decimal=false)=>n.toLocaleString('ru-RU',{maximumFractionDigits:decimal?3:0});
// Preserve even a half-million on a bank sale. A rounded total must never
// suggest that someone below the target has won.
export const resultBudget=n=>money(n).replaceAll(' ',' ');
export const victoryReason=(votes,cash)=>cash>=15000?'бюджет '+resultBudget(cash):fmt(votes)+'% поддержки';

// Older saves can have missing rounds. Don't attribute a multi-round change
// to one turn, or compare the first recorded point with an imaginary zero.
export function roundChange(rows,index,key,seat){
 const current=rows[index],previous=rows[index-1];
 if(!previous||!current||current.round!==previous.round+1)return null;
 const metric=key==='support'?'votes':'cash';
 return current[metric][seat]-previous[metric][seat];
}

// Distances are proportional to actual round numbers, including sparse old samples.
export function chartScale(rows,metric,goal){
 const values=rows.flatMap(r=>r[metric]);
 const low=Math.min(0,...values),high=Math.max(metric==='votes'?goal:1000,...values);
 const rough=(high-low)/6;
 const unit=10**Math.floor(Math.log10(rough));
 const step=[1,2,2.5,5,10].find(n=>n*unit>=rough)*unit;
 return {low:Math.floor(low/step)*step,high:Math.ceil(high/step)*step,step};
}
// Equal values share a place. Keep their seat order stable while scrubbing.
export function roundRanking(values){
 const order=values.map((_,i)=>i).sort((a,b)=>values[b]-values[a]);
 const places=[];
 order.forEach((seat,index)=>{
  const previous=order[index-1];
  places[seat]=index&&values[seat]===values[previous]?places[previous]:index+1;
 });
 return {order,places};
}
// Smooth adjacent rounds without overshooting a local high or low.
function roundCurve(values,x,y){
 const slopes=values.slice(1).map((v,i)=>(y(v)-y(values[i]))/(x(i+1)-x(i)));
 const tangent=i=>{
  const a=slopes[i-1]??slopes[i],b=slopes[i]??a;
  return a*b>0?Math.sign(a)*Math.min(Math.abs(a),Math.abs(b)):0;
 };
 let path='M'+x(0)+' '+y(values[0]);
 for(let i=1;i<values.length;i++){
  const width=(x(i)-x(i-1))/3;
  const control1=[x(i-1)+width,y(values[i-1])+width*tangent(i-1)];
  const control2=[x(i)-width,y(values[i])-width*tangent(i)];
  path+='C'+control1+' '+control2+' '+x(i)+' '+y(values[i]);
 }
 return path;
}
// The board and the two charts keep the same seat identity across reconnects.
export function chartSeries(seats,rows,viewer){
 return seats.map(p=>({
  name:p.name,short:['catherine','catherine_i','nicholas'].includes(p.persona)?p.name:PERSONAS[p.persona].short,
  color:CAMPAIGN_COLORS[p.id],shape:shapes[p.id],photo:AVATAR_ASSETS[p.persona],mine:p.id===viewer,
  support:rows.map(r=>r.votes[p.id]),finance:rows.map(r=>r.cash[p.id])
 }));
}
export function mountHistory(host,seats,rows,goal,winner,viewer){
 host.classList.toggle('vk-layout',document.body.classList.contains('vk-launch'));
 host.classList.toggle('still-chart',document.body.classList.contains('reduce-motion'));
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=template;
 const players=chartSeries(seats,rows,viewer);
 const count=rows.length-1,first=rows[0].round,last=rows[count].round;
 const el=id=>root.getElementById(id);
 const legend=el('legend'),chart=el('chart'),graph=el('graph');
 legend.style.setProperty('--seats',players.length);
 legend.style.setProperty('--pairs',Math.ceil(players.length/2));
 if(players.length>=4)legend.classList.add('crowded');
 let cards,standings;
 const byBudget=players[winner].finance[count]>=15000;
 const reason=byBudget?'Победа по бюджету':'Победа по голосам';
 el('outcome').textContent=players[winner].short+' · '+reason;
 let key=byBudget?'finance':'support',cursor=count,focus=-1,geometry,dragging=false;
 const replay=el('replay');
 const dialog=host.closest('dialog');
 const recapPanel=root.querySelector('.recap');
 let timer=null,playing=false;
 const delay=Math.max(300,Math.min(900,18500/Math.max(1,count)));
 replay.hidden=!count;
 replay.disabled=!count;
 if(!count)graph.setAttribute('aria-disabled','true');
 function playbackState(){
  const command=playing?'Приостановить повтор':!cursor||cursor===count?'Воспроизвести партию':'Продолжить повтор';
  replay.setAttribute('aria-label',command);
  replay.title=command;
  replay.setAttribute('aria-pressed',String(playing));
  recapPanel.setAttribute('aria-live',playing?'off':'polite');
  host.classList.toggle('replaying',playing);
 }
 function pause(){
  if(!playing)return;
  clearTimeout(timer);
  timer=null;playing=false;playbackState();
 }
 function advance(){
  if(!playing||document.hidden||!host.isConnected||!dialog.open){pause();return}
  current(cursor+1);
  if(cursor===count)pause();
  else timer=setTimeout(advance,delay);
 }
 function togglePlayback(){
  if(playing){pause();return}
  if(!geometry||!count||document.hidden)return;
  playing=true;playbackState();
  if(cursor===count)current(0);
  timer=setTimeout(advance,delay);
 }
 function visibility(){if(document.hidden)pause()}
 replay.addEventListener('click',togglePlayback);
 document.addEventListener('visibilitychange',visibility);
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
  '<span class="rank"></span><span class="portrait"><img src="'+p.photo+'" alt="">'+(i===winner?'<span class="winner-label" title="'+reason+'">'+crown+'</span>':'')+(p.mine?'<span class="self-label">Вы</span>':'')+'</span>'+
  '<span class="person"><strong><span class="short">'+esc(p.short)+'</span><span class="full">'+esc(p.name)+'</span></strong><span class="score">'+
  '<svg viewBox="0 0 42 21" aria-hidden="true"><path d="M1 10.5H41" stroke="currentColor" stroke-width="2.5"/>'+
  marker(p.shape,21,10.5,6.7,p.color)+'</svg><em class="swing" hidden></em><span></span></span></span></button>').join('');
 cards=[...legend.children];
 cards.forEach((btn,i)=>btn.addEventListener('click',()=>{pause();selectLine(focus===i?-1:i)}));
}
function selectLine(who){
 focus=who;
 el('hint').textContent=!count?'Доступен только итог партии':focus===-1?'Нажмите на имя для выделения':'Нажмите ещё раз для сброса';
 cards.forEach((btn,i)=>{
  btn.setAttribute('aria-pressed',String(i===focus));
  btn.classList.toggle('inactive',focus!==-1&&focus!==i);
  el('line-'+i)?.setAttribute('opacity',focus===-1||focus===i?1:.17);
 });
 recap();
}
let revealedMetric;
function drawChart(){
 const w=graph.clientWidth,h=graph.clientHeight;
 if(!w||!h)return;
 const pad=Math.max(w>270&&h>165?12:10,Math.min(w*.022,h*.055,25));
 const {low,high,step}=chartScale(rows,key==='support'?'votes':'cash',goal);
 const tickLabel=v=>fmt(key==='support'?v:v/1000,true);
 const tickWidth=Math.max(tickLabel(low).length,tickLabel(high).length);
 const left=pad*Math.max(2.85,.75+tickWidth*.63),right=w-pad*Math.max(1.25,String(last).length*.38),top=pad*1.05,bottom=h-pad*1.95-10;
 const x=i=>count?left+(right-left)*(rows[i].round-first)/(last-first):(left+right)/2;
 const y=v=>bottom-(bottom-top)*(v-low)/(high-low);
 geometry={left,right,top,bottom,x,y,high};
 const rail=el('rail');
 rail.hidden=!count;
 rail.style.left=left+'px';
 rail.style.width=right-left+'px';
 chart.setAttribute('viewBox','0 0 '+w+' '+h);
 const radius=Math.max(2.4,pad*.24);
 let content='';
 const txt=(a,b,t,anchor)=>'<text x="'+a+'" y="'+b+'" fill="#f3e7bf" font-size="'+pad+'" text-anchor="'+anchor+'">'+t+'</text>';
 const skip=Math.max(1,Math.ceil((high-low)/step*pad*1.35/Math.max(1,bottom-top)));
 for(let v=low;v<=high;v+=step*skip){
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
 if(threshold<=high)content+='<path d="M'+left+' '+y(threshold)+'H'+right+'" stroke="#fddc7a" stroke-dasharray="6 6" stroke-opacity=".86"/>';
 content+='<g id="lines">';
 for(let i=players.length-1;i>=0;i--){
  const p=players[i];
  const d=roundCurve(p[key],x,y);
  content+='<g id="line-'+i+'" stroke-linecap="round" stroke-linejoin="round" fill="none">';

  content+='<path d="'+d+'" stroke="#02170c" stroke-opacity=".82" stroke-width="'+pad*.43+'"/>'+
   '<path d="'+d+'" stroke="'+p.color+'" stroke-width="'+pad*.61+'" class="halo"/>'+
   '<path d="'+d+'" stroke="'+p.color+'" stroke-width="'+Math.max(1.9,pad*.174)+'"/>';
  for(const [t,v] of p[key].entries()){
   const end=t===count;
   if(end||t%Math.max(2,Math.ceil(count/12))===0)content+=marker(p.shape,x(t),y(v),end?radius*1.45:radius*.78,p.color);
  }
  content+='<g id="dot-'+i+'"></g></g>';
 }
 chart.innerHTML=content+'</g>';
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
 graph.style.setProperty('--until',geometry.x(cursor)+'px');
 graph.classList.toggle('past',cursor!==count);
 playbackState();
 el('round').innerHTML=!count?'Итог · раунд '+round:round?'Раунд '+round+' <span>/ '+last+'</span>':'Старт';
 el('before').disabled=cursor===0;
 el('after').disabled=cursor===count;
 graph.setAttribute('aria-valuenow',round);
 graph.setAttribute('aria-valuetext',(round?'Раунд '+round:'Старт')+'. '+players.map(p=>p.name+' '+label(p[key][cursor])).join(', '));
 el('axis').textContent=key==='support'?'Поддержка, %':'Бюджет, млрд ₽';
 const threshold=key==='support'?goal:15000;
 el('target').innerHTML=(threshold<=geometry.high?'<i></i>':'')+(key==='support'?'Цель — '+goal+'%':'Цель — 15 млрд ₽');
 const {x,y,top,bottom}=geometry;
 const cross=el('crosshair');
 cross.hidden=!count;
 cross.style.left=x(cursor)+'px';
 cross.style.top=top+'px';
 cross.style.height=bottom-top+'px';
 if(count)el('rail').style.setProperty('--progress',100*(round-first)/(last-first)+'%');
 const values=players.map(p=>p[key][cursor]);
 standings={values,...roundRanking(values)};
 const {order,places}=standings;
 // Keep keyboard traversal in the same order as the displayed standings.
 const active=root.activeElement;
 order.forEach((i,j)=>{
  if(legend.children[j]!==cards[i])legend.insertBefore(cards[i],legend.children[j]);
 });
 if(cards.includes(active)&&active!==root.activeElement)active.focus({preventScroll:true});
 players.forEach((p,i)=>{
  const v=p[key][cursor];
  cards[i].querySelector('.rank').textContent=places[i];
  cards[i].classList.toggle('leader',places[i]===1);
  cards[i].querySelector('.score span').textContent=label(v);
  const delta=roundChange(rows,cursor,key,i),swing=cards[i].querySelector('.swing');
  const change=delta?(delta>0?'+':'−')+(key==='support'?fmt(Math.abs(delta)):resultBudget(Math.abs(delta))):'';
  swing.hidden=!change;
  swing.textContent=change;
  swing.classList.toggle('down',delta<0);
  const diff=change?', за раунд '+change+(key==='support'?' п. п.':''):'';
  cards[i].setAttribute('aria-label',places[i]+' место, '+p.name+(p.mine?', вы':'')+(i===winner?', '+reason:'')+', '+label(v)+diff);
  el('dot-'+i).innerHTML=marker(p.shape,x(cursor),y(v),Math.max(3.6,Math.min(7,graph.clientWidth/96)),p.color,'#fff5cd');
 });
 selectLine(focus);
}
// The overall winner (crown in the legend) can differ from this round’s leader.
function recap(){
 const {values,order:rank}=standings;
 const most=values[rank[0]],leaders=values.filter(v=>v===most).length;
 const shared=leaders>1&&focus===-1;
 const i=focus===-1?rank[0]:focus,p=players[i];
 const first=values[i]===most;
 const gap=first?most-(values[rank[1]]??0):most-values[i];
 const amount=key==='support'?fmt(gap)+' п. п.':resultBudget(gap);
 const medal=root.querySelector('.medal');
 const photo=shared?'./assets/interface-v24/president-crest.png':p.photo;
 medal.classList.toggle('shared',shared);
 if(medal.firstChild.getAttribute('src')!==photo)medal.firstChild.src=photo;
 players.forEach((_,j)=>el('line-'+j)?.classList.toggle('emphasis',!shared&&i===j));
 if(!shared&&el('line-'+i))el('lines').append(el('line-'+i));
 const title=shared?'Лидерство делят':!first?'Выбранный кандидат':leaders>1?'Среди лидеров':key==='support'?'Лидер по влиянию':'Лидер по бюджету';
 const name=shared?leaders+(leaders>4?' кандидатов':' кандидата'):esc(p.name);
 const heading=shared||leaders>1&&first?key==='support'?'Поддержка':'Бюджет':first?'Отрыв':'До лидера';
 el('insight').innerHTML='<small>'+title+'</small><b>'+name+'</b>';
 el('difference').innerHTML='<small>'+heading+'</small><b>'+(leaders>1&&first?label(most):amount)+'</b>';
}
function choose(next){
 pause();
 key=next;
 legend.dataset.metric=key;
 for(const id of ['support','finance'])el(id).setAttribute('aria-pressed',String(key===id));
 drawChart();
}
for(const id of ['support','finance'])el(id).onclick=()=>choose(id);
el('before').onclick=()=>{pause();current(cursor-1)};
el('after').onclick=()=>{pause();current(cursor+1)};
function point(e){
 if(!geometry)return;
 const offset=e.clientX-graph.getBoundingClientRect().left;
 const closest=rows.reduce((best,row,i)=>Math.abs(offset-geometry.x(i))<Math.abs(offset-geometry.x(best))?i:best,0);
 if(closest!==cursor)current(closest);
}
graph.addEventListener('pointerdown',e=>{pause();dragging=true;graph.setPointerCapture(e.pointerId);point(e)});
graph.addEventListener('pointermove',e=>{if(dragging)point(e)});
graph.addEventListener('lostpointercapture',()=>dragging=false);
root.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||!geometry)return;
 const t={ArrowLeft:cursor-1,ArrowRight:cursor+1,ArrowDown:cursor-1,ArrowUp:cursor+1,Home:0,End:count}[e.key];
 if(t!==undefined){e.preventDefault();e.stopPropagation();pause();current(t);}
});
drawLegend();
let frame;
const observer=new ResizeObserver(()=>{
 cancelAnimationFrame(frame);
 frame=requestAnimationFrame(drawChart);
});
function cleanup(){
 if(host.isConnected&&dialog.open)return;
 pause();
 document.removeEventListener('visibilitychange',visibility);
 cancelAnimationFrame(frame);
 observer.disconnect();
 dialog.removeEventListener('close',cleanup);
}
dialog.addEventListener('close',cleanup);
const ready=()=>{
 if(!host.isConnected||!dialog.open)return;
 observer.observe(graph);
 choose(key);
 host.style.visibility='visible';
 el(key).focus({preventScroll:true});
};
const sheet=root.querySelector('link');
if(sheet.sheet)ready();
else{ host.style.visibility='hidden';sheet.onload=ready;sheet.onerror=ready; }
}
