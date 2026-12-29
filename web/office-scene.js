import {officeCityPoints} from './office-geo.js';

const symbols={
 deals:'<path d="M3 19V6h6l2 2h10v11zM6 3h7l2 2h4M7 13h10m-3-3 3 3-3 3"/>',
 back:'<path d="m15 4-8 8 8 8"/>',
 go:'<path d="m8 4 8 8-8 8"/>',
 coins:'<ellipse cx="12" cy="5.6" rx="9" ry="3.6"/><path d="M3 5.6v12.8c0 4.8 18 4.8 18 0V5.6M3 10c0 4.8 18 4.8 18 0M3 14.4c0 4.8 18 4.8 18 0"/>',
 votes:'<circle cx="9" cy="6" r="3.8"/><path d="M2 21v-2.7a7 7 0 0 1 14 0V21H2ZM16 4a3.1 3.1 0 1 1 0 6.2m1.6 2c3 .3 4.4 2.9 4.4 5.4V21h-3.1"/>',
 sprig:'<path d="M44 21Q19 16 6 3M32 17Q33 12 27 7Q25 12 32 17M20 12Q20 5 15 3Q13 7 20 12M12 8Q9 1 2 2Q5 7 12 8M29 17Q25 20 17 18Q21 15 29 17M17 11Q10 10 5 13Q9 15 17 11"/>'
};
const icon=key=>'<svg width="24" height="24" viewBox="'+(key==='sprig'?'0 0 46 24':'0 0 24 24')+'" fill="none" stroke="currentColor" stroke-width="'+(key==='sprig'?1:1.75)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(symbols[key]||'')+'</svg>';
const tag=(action,name)=>'<button type="button" class="cab-tag cab-'+action+'" data-office="'+action+'" aria-label="'+name+'"><span>'+name+'</span></button>';

// The two original paintings have different desk perspectives. These vectors
// project the very same city anchors used by the full atlas onto each sheet.
const papers=[
 {width:1672,height:877,x:244,y:584,dx:661,dy:-46,tx:144,ty:185},
 {width:909,height:1020,x:127,y:687,dx:554,dy:-48,tx:169,ty:157}
];
function project([x,y],paper){
 const u=.067+.866*x,v=.04+.9133*y;
 return [100*(paper.x+paper.dx*u+paper.tx*v)/paper.width,100*(paper.y+paper.dy*u+paper.ty*v)/paper.height];
}

function deskMarkers(state,id,target){
 const pins=[];
 for(const [key,point] of Object.entries(officeCityPoints)){
  const r=state.regions[key],owned=r?.owner===id,focus=Number(key)===target;
  if(!owned&&!focus)continue;
  const [x,y]=project(point,papers[0]),[u,v]=project(point,papers[1]);
  const level=owned?r.level:'destination';
  pins.push({key,x,y,u,v,level,focus});
 }
 // More developed cities stand taller. Keep their plane order independent
 // from board order so the closer flags cover the bases behind them.
 return pins.sort((a,b)=>a.y-b.y).map(({key,x,y,u,v,level,focus},i)=>{
  const style='--x:'+x.toFixed(3)+'%;--y:'+y.toFixed(3)+'%;--u:'+u.toFixed(3)+'%;--v:'+v.toFixed(3)+'%;--i:'+i;
  const kind=level==='regional_office'?'office':level==='headquarters'?'hq':'dot';
  return '<i aria-hidden="true" class="cab-pin cab-'+kind+(focus?' cab-aim':'')+'" data-cell="'+key+'" style="'+style+'"></i>';
 }).join('');
}
function fitTypography(root){
 const lines=Array.from(root.querySelectorAll('.cab-fit'));
 let disposed=false;
 const layout=()=>{
  if(disposed||!root.isConnected)return;
  for(const line of lines)line.style.removeProperty('font-size');
  const sizes=lines.map(line=>{
   const style=getComputedStyle(line),font=parseFloat(style.fontSize);
   const full=Math.max(line.scrollWidth,Array.from(line.children).reduce((w,el)=>w+el.offsetWidth,0));
   return full>line.clientWidth&&line.clientWidth>0?Math.floor(font*(line.clientWidth-2)/full*10)/10:null;
  });
  for(let i=0;i<lines.length;i++)if(sizes[i])lines[i].style.fontSize=sizes[i]+'px';
 };
 // Measure the final container before the first frame after a rotation.
 const resize=new ResizeObserver(layout);
 resize.observe(root.querySelector('.cab-note'));
 resize.observe(root.querySelector('.cab-bar'));
 layout();
 // Cold starts may finish the dialog transition before the webfont arrives.
 document.fonts?.load('700 28px Cormorant','Кабинет 1%').then(layout,layout);
 document.fonts?.addEventListener('loadingdone',layout);
 return ()=>{disposed=true;resize.disconnect();document.fonts?.removeEventListener('loadingdone',layout)};
}

// Advice is explanatory only. The caller owns all state and navigation,
// including returning to pending decisions without regenerating the roll.
export function mountOfficeScene(container,{state,viewerId,advice,funds,support,cityArt,onBack,onMap,onSummary,onAdvice,onDeals}){
 const {late,target,title,rows,actionLabel}=advice;
 const root=document.createElement('section');
 root.className='office-scene'+(late?' cab-evening':'');
 root.setAttribute('aria-labelledby','cabinet-title');
 const pins=deskMarkers(state,viewerId,target);
 root.innerHTML='<header class="cab-bar">'+
   '<button type="button" data-office="back" aria-label="К полю">'+icon('back')+'<span>К полю</span></button>'+
   '<h2 id="cabinet-title" tabindex="-1">'+icon('sprig')+'Кабинет'+icon('sprig')+'</h2>'+
   '<div class="cab-numbers cab-fit"><span class="cab-round"></span>'+
   '<span>'+icon('coins')+'<span class="cab-funds"></span></span>'+
   '<span>'+icon('votes')+'<span class="cab-support"></span></span></div>'+
   '<button type="button" data-action="toggleFull" aria-label="На весь экран">'+icon('fullscreen')+'</button>'+
  '</header>'+
  '<div class="cab-desk">'+
   '<div class="cab-view"><div class="cab-room">'+
     '<div class="cab-light" aria-hidden="true"></div>'+
     '<div class="cab-markers'+(Object.keys(state.regions).length>14?' cab-many':'')+'">'+pins+'</div>'+
     tag('map','Карта округов')+tag('summary','Мои города')+
   '</div>'+
    '<button type="button" class="cab-deal-link" data-office="deals">'+icon('deals')+'Сделки</button>'+
   '</div>'+
   '<article class="cab-note" aria-labelledby="office-advice">'+
    '<div class="cab-paper"></div><div class="cab-cut" aria-hidden="true"></div><div class="cab-stamp" aria-hidden="true"></div>'+
    '<div class="cab-kicker">Совет штаба</div>'+
    '<h3 class="cab-fit" id="office-advice"></h3>'+
    '<div class="cab-rows">'+rows.map(()=>'<div class="cab-row cab-fit"><span></span><strong></strong></div>').join('')+'</div>'+
    '<button type="button" data-office="advice"><span class="cab-fit"></span>'+icon('go')+'</button>'+
   '</article>'+
  '</div>';
 const find=key=>root.querySelector(key);
 find('.cab-round').textContent='Раунд '+state.round;
 find('.cab-funds').textContent=funds;
 find('.cab-support').textContent=support+'%';
 find('.cab-numbers').setAttribute('aria-label','Раунд '+state.round+'. Бюджет '+funds+'. Поддержка '+support+'%.');
 find('#office-advice').textContent=title;
 if(title.length<=13)find('#office-advice').classList.add('cab-short');
 find('[data-office="advice"] span').textContent=actionLabel;
 root.querySelectorAll('.cab-row').forEach((row,i)=>{
  const [label,value]=rows[i];
  row.firstElementChild.textContent=label;
  const strong=row.lastElementChild,parts=String(value).split(' → ');
  strong.textContent=parts[0];
  if(parts.length>1){
   const after=document.createElement('b');
   after.textContent=parts[1];strong.append(' → ',after);
  }
 });
 const cut=find('.cab-cut');
 if(target===19)cut.classList.add('cab-cathedral');
 else if(target&&target!==1&&cityArt){
  const city=new Image();
  city.alt='';city.decoding='async';
  city.onload=()=>{cut.classList.add('cab-landmark');cut.append(city)};
  city.src=cityArt;
 }
 const handlers={back:onBack,map:onMap,summary:onSummary,advice:onAdvice,deals:()=>onDeals()};
 for(const button of root.querySelectorAll('button')){
  button.tabIndex=0;
  const action=handlers[button.dataset.office];
  if(action)button.addEventListener('click',()=>action());
 }
 container.replaceChildren(root);
 const stop=fitTypography(root);
 return ()=>{stop();root.remove()};
}
