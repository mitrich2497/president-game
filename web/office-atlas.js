import {officeCityPoints} from './office-geo.js';
import {notes,districts as districtStyles} from './assets/office/atlas/notes.js';
import {ink} from './assets/office/atlas/ink.js';

// The engine is supplied by the calling game. Nothing here rolls dice,
// purchases a city or writes to the shared campaign.
const tiers = ['base','headquarters','regional_office'];
const labelsByTier = ['Без построек','Штаб','Региональное отделение'];
const lastSelection = new WeakMap();

export function officeMapModel({CITY_BY_ID}) {
 const cities=Object.keys(officeCityPoints).map(Number).map(id=>{
  const city = CITY_BY_ID[id], [x,y]=officeCityPoints[id];
  return {id,x:x*1400,y:y*805,city:city.city,district:city.district_on_board,
   capital:!!city.levels.regional_office,...notes[id]};
 });
 const districts=districtStyles.map(d=>({...d,cells:cities.filter(c=>c.district===d.id)
  .sort((a,b)=>Number(b.capital)-Number(a.capital)).map(c=>c.id)}));
 return {cities,districts};
}

export function officeCityDetails(state,viewerId,id,engine) {
 const region=state.regions[id], level=region?.level||'base';
 const owner=region?.owner;
 const name=owner===viewerId?'Ваш город':state.players[owner]?.name;
 const status=region?name+' · '+labelsByTier[tiers.indexOf(level)]:'Город свободен';
 return {
  status, kind:region?'Плата за визит':'Открытие',
  votes:engine.cityVotes(state,id,owner??viewerId,level),
  amount:region?engine.cityFee(state,id):engine.CITY_BY_ID[id].acquisition_cost_million_rub
 };
}

const icons={
 close:'<path d="M5 5l14 14M19 5 5 19"/>',
 map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3V5Zm7-3v17m6-14v17"/>',
 own:'<path d="M4 22V3m.5 1C10-1 14 9 21 3v11c-7 6-10-4-16.5 1Z"/>',
 zoom:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6.5 10h7M10 6.5v7"/>',
 out:'<path d="M20 12H3M10 5l-7 7 7 7"/>',
 crown:'<path d="m3 6 4.5 4.5L12 4l4.5 6.5L21 6l-2 11H5ZM6 20h12"/>',
 coins:'<ellipse cx="9" cy="6" rx="6.8" ry="3"/><path d="M2.2 6v11c0 3 6 4 9 3m4.6-14v3M2.2 11c0 2.5 5.5 3.8 9 3"/><ellipse cx="17.5" cy="16.5" rx="4" ry="5.3"/>',
 people:'<circle cx="12" cy="7" r="3.3"/><path d="M6.5 21v-3.5a5.5 5.5 0 0 1 11 0V21ZM3.5 5a3 3 0 0 1 0 6M20.5 5a3 3 0 0 0 0 6M1.5 20v-3c0-2 1.5-3 3.4-3M22.5 20v-3c0-2-1.5-3-3.4-3"/>',
 palace:'<path d="m2 9 10-6 10 6H2Zm2 9h16M2 21h20M6 9v9m4-9v9m4-9v9m4-9v9"/>',
 dot:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
 star:'<path fill="currentColor" stroke="none" d="m12 1 3.1 7 7.6.7-5.8 5.1 1.8 7.6-6.7-4-6.7 4 1.8-7.6-5.8-5.1L9 8Z"/>',
};
const icon=id=>'<svg class="fi fi-'+id+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+icons[id]+'</svg>';

const range=(start,end,step)=>Array.from({length:Math.floor((end-start)/step)+1},(_,i)=>start+step*i);
function compass(){
 const ticks=range(0,355,5).map(x=>'<path transform="rotate('+x+')" d="M0 -71V-'+(x%15?68:63)+'" stroke="currentColor" stroke-width="'+(x%15?1:1.75)+'"/>').join('');
 const roses=[...range(22.5,351,45),...range(45,315,90),...range(0,270,90)].map(x=>{
   const l=x%45?47:x%90?63:85;
   return '<g transform="rotate('+x+')"><path d="M-11 0 0 -'+l+'V0Z" fill="currentColor"/><path d="M11 0 0 -'+l+'V0Z" stroke="currentColor" stroke-width="1.25" fill="#fae5b3"/></g>';
 }).join('');
 return '<svg class="folio-compass" viewBox="-110 -110 220 220" aria-hidden="true"><g fill="none" stroke="currentColor"><circle r="73"/><circle r="77"/><circle r="61"/><circle r="40"/><path d="M-80 -80L80 80M80 -80L-80 80M-95 0H95M0 -90V95" opacity=".5"/></g>'+ticks+roses+'<circle r="9" stroke="#f8e0b0" stroke-width="3" fill="currentColor"/><text y="-91" fill="currentColor" text-anchor="middle" font-family="Cormorant,serif" font-size="24" font-weight="700">С</text></svg>';
}

function atlasMarkup(m){
 const districtButtons=m.districts.map(d=>'<button class="territory" type="button" aria-label="'+d.name+' федеральный округ" data-district="'+d.id+'" style="'+d.style+'"><span class="seal"></span><span class="fo-short">'+d.id+'</span></button>').join('');

 const markers=m.cities.map(c=>'<button type="button" data-pin="'+c.id+'" data-city="'+c.id+'" class="town-mark'+(c.capital?' capital':'')+'" aria-label="'+c.city+(c.capital?', центр округа':'')+'"><span class="pin-face">'+(c.capital?icon('star'):'')+'</span></button>').join('');
 const labels=m.cities.map(c=>'<button type="button" class="name-tag" data-label="'+c.id+'" data-city="'+c.id+'" tabindex="-1" aria-hidden="true" hidden>'+c.city+'</button>').join('');
 const rows='<button type="button" class="town-choice"><span class="town-label"></span></button>'.repeat(3);
 const records=[2,1,0].map((level,i)=>'<div class="building" data-tier="'+level+'"><div class="tier-title">'+icon(['palace','own','dot'][i])+['Региональные отделения','Штабы','Без построек'][i]+'<span class="tier-count"></span></div><div class="ledger-list"></div></div>').join('');
 return `<section id="atlas" class="office-atlas" aria-labelledby="atlas-title"><div class="atlas-frame">
  <div class="atlas-head">
    <div class="atlas-brand">${icon('map')}<h2 id="atlas-title" tabindex="-1">Мои регионы</h2></div>
    <div class="atlas-tabs" role="group" aria-label="Режим просмотра">
      <button type="button" data-view="map" aria-pressed="true">${icon('map')}Карта</button>
      <button type="button" data-view="ledger" aria-pressed="false">${icon('own')}Мои города <span id="held-total"></span></button>
    </div>
    <button type="button" class="atlas-close" aria-label="Закрыть карту">${icon('close')}</button>
  </div>
  <div class="atlas-spread">
    <div class="atlas-west">
     <div class="atlas-map paper" role="group" aria-label="Карта кампании">
       <div class="engraved"></div>
       <div class="chart">
        ${compass()}
        <div class="globe">${ink}</div>
        <div class="map-title" aria-hidden="true">
          <span class="seal"></span>
          <div><strong></strong><span>федеральный округ</span><small></small></div>
        </div>
        <svg class="leaders" aria-hidden="true"></svg>
        <div class="city-locations">${markers}${labels}</div>
       </div>
       <div class="atlas-legend"><span>${icon('star')}Центр округа</span><span><i></i><span class="map-own">Ваш город</span></span></div>
       <button class="lens" type="button">${icon('zoom')}${icon('out')}<span>Приблизить</span></button>
     </div>
     <div class="atlas-districts" role="group" aria-label="Федеральные округа">${districtButtons}</div>
     <div class="atlas-records paper" role="group" aria-label="Ваши города по типу постройки" hidden>
      ${records}
      <div class="atlas-empty" hidden>${icon('own')}<strong>Пока нет городов</strong><span>Откройте кампанию в свободном городе, и он появится здесь.</span></div>
      <div class="atlas-pager">
       <button type="button" class="atlas-portfolio">${icon('coins')}Доходы</button>
       <button type="button" class="atlas-deals">Сделки</button>
       <div class="atlas-pages" role="group" aria-label="Страницы городов">
        <button type="button" aria-label="Предыдущая страница" data-page="-1">${icon('out')}</button>
        <span aria-live="polite"></span>
        <button type="button" aria-label="Следующая страница" data-page="1">${icon('out')}</button>
       </div>
      </div>
     </div>
    </div>
    <div class="atlas-east">
     <div class="plate">
       <div class="city-art" aria-hidden="true"></div>
       <button class="atlas-open-city" type="button"></button>
       <div class="folio-cell"></div>
       <div class="folio-center">${icon('crown')}Центр округа</div>
       <div class="city-caption">
         <span class="seal"></span><div class="plate-text"><div class="d-name"></div><h3 class="city-name"></h3></div>
       </div>
     </div>
     <div class="atlas-copy paper">
       <div class="topic"></div>
       <p class="atlas-fact"></p>
       <div class="brief-state"></div>
       <div class="brief-stats">
        <div>${icon('people')}<span>Поддержка</span><strong class="brief-votes"></strong></div>
        <div>${icon('coins')}<span class="brief-kind"></span><strong class="brief-cash"></strong></div>
       </div>
     </div>
     <div class="city-choices" role="group" aria-label="Города округа">${rows}</div>
     <div class="folio-sr" role="status" aria-live="polite" aria-atomic="true"></div>
    </div>
  </div>
</div>
</section>`;
}

export function mountOfficeAtlas(container,{
 state, viewerId, engine, mode:initialMode='map', city, onBack, onPortfolio, onCity, onDeals
}) {
 const model=officeMapModel(engine);
 const {cities,districts}=model;
 container.innerHTML=atlasMarkup(model);
 const root=container.querySelector('#atlas');
 const reduced=()=>document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const $=s=>root.querySelector(s), $$=s=>Array.from(root.querySelectorAll(s));
 const byCity=new Map(cities.map(c=>[c.id,c]));
 const byDistrict=new Map(districts.map(d=>[d.id,d]));
 const previous=lastSelection.get(state);
 const sameViewer=previous?.viewerId===viewerId;
 const memories=sameViewer?new Map(previous.memories):new Map();
 const own=id=>state.regions[id]?.owner===viewerId;
 const owned=cities.filter(c=>own(c.id)).sort((a,b)=>
   tiers.indexOf(state.regions[b.id].level)-tiers.indexOf(state.regions[a.id].level)||a.city.localeCompare(b.city,'ru'));
 const initial=[city,sameViewer?previous.city:null,state.players[viewerId]?.position,owned[0]?.id,cities[0].id]
   .map(Number).find(n=>byCity.has(n));
 let zoom=sameViewer&&initial===previous.city&&previous.zoom;
 let active,mode='map',returnCity=null,timer,raf,prevTransform,prevPointer=null,hoverAfterMove=false,disposed=false;
 const markers=new Map($$('[data-pin]').map(n=>[+n.dataset.pin,n]));
 const labels=new Map($$('[data-label]').map(n=>[+n.dataset.label,n]));
 const mapBox=$('.chart'),globe=$('.globe'),leaders=$('.leaders');
 const cityButtons=$$('.town-choice'),foButtons=$$('.territory');
 const land=$$('[data-region]'),mapTitle=$('.map-title');
 const district=()=>byDistrict.get(active.district);
 const setPressed=(node,yes)=>node.setAttribute('aria-pressed',String(!!yes));
 const put=(key,value)=>{const e=$(key);if(e.textContent!==value)e.textContent=value};
 const clearMotion=()=>{clearTimeout(timer);mapBox.classList.remove('arriving');hoverAfterMove=false};
 const held=d=>d.cells.filter(id=>own(id)).length;
 // This is an inspection only. Moving across a district never initiates travel,
 // displaces the selected city or changes the magnification.
 let surveying=null;
 function describeDistrict(key=null,force=false){
  const next=zoom||mode!=='map'?null:key||null;
  if(!force&&next===surveying)return;
  surveying=next;
  const d=byDistrict.get(surveying)||district();
  mapTitle.style.cssText=d.style;
  put('.map-title strong',d.name);
  put('.map-title small','Ваши города · '+held(d)+' из '+d.cells.length);
  put('.map-own',zoom?'У вас '+held(d)+' из '+d.cells.length:'Ваш город');
  mapBox.classList.toggle('surveying',!!surveying);
  for(const b of foButtons)b.classList.toggle('nearby',b.dataset.district===surveying);
  for(const part of land){
    part.classList.toggle('nearby',part.dataset.okrug===surveying);
    part.classList.toggle('elsewhere',!!surveying&&part.dataset.okrug!==surveying);
  }
 }
 const ledger=$('.atlas-records'),pages=$('.atlas-pages'),blocks=$$('.building');
 const cityAction=$('.atlas-open-city');
 const ledgerItems=owned.map(c=>{
  const item=document.createElement('button');
  item.type='button';item.className='ledger-item';item.dataset.city=c.id;item.tabIndex=0;
  const seal=document.createElement('span');seal.className='seal';seal.style.cssText=byDistrict.get(c.district).style;
  item.append(seal,document.createTextNode(c.city));
  const tier=tiers.indexOf(state.regions[c.id].level);
  blocks.find(node=>+node.dataset.tier===tier).querySelector('.ledger-list').append(item);
  return item;
 });
 let page=0,sheets=[];
 function renderLedger(index) {
  const count=sheets.length;
  page=Math.max(0,Math.min(index,count-1));
  ledgerItems.forEach(b=>b.hidden=!sheets[page]?.includes(b));
  for(const box of blocks){
   box.hidden=!box.querySelector('button:not([hidden])');
  }
  pages.hidden=count<=1;
  $('.atlas-pager').hidden=count<=1&&!onPortfolio&&!onDeals;
  put('.atlas-pages span',count>1?(page+1)+' / '+count:'');
 }
 // Measure all rows in a single layout pass. A long name can wrap onto two
 // lines. Repeat the building heading when a group continues on another leaf.
 function fitLedger(){
  if(mode!=='ledger'||!ledger.clientHeight)return;
  const pager=$('.atlas-pager');
  ledgerItems.forEach(b=>b.hidden=false);
  for(const box of blocks)box.hidden=!box.querySelector('button');
  pager.hidden=false;pages.hidden=false;
  const style=getComputedStyle(ledger);
  const gap=parseFloat(style.rowGap);
  const room=ledger.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)
    -pager.getBoundingClientRect().height-gap-2;
  sheets=[];
  let leaf=[],used=0;
  for(const box of blocks){
   if(box.hidden)continue;
   const list=box.querySelector('.ledger-list'),items=Array.from(list.children);
   const heading=list.getBoundingClientRect().top-box.getBoundingClientRect().top;
   const rowGap=parseFloat(getComputedStyle(list).rowGap);
   for(let i=0;i<items.length;i+=2){
    const height=items[i].getBoundingClientRect().height;
    const row=height+(i===0?heading+(leaf.length?gap:0):rowGap);
    if(leaf.length&&used+row>room){
     sheets.push(leaf);
     leaf=[];
     used=heading+height;
    }else used+=row;
    leaf.push(...items.slice(i,i+2));
   }
  }
  if(leaf.length)sheets.push(leaf);
  renderLedger(sheets.findIndex(s=>s.some(b=>+b.dataset.city===active.id)));
 }
 function changePage(step){
  const count=sheets.length;
  if(count<2)return;
  renderLedger((page+step+count)%count);
  const id=+$('.ledger-item:not([hidden])').dataset.city;
  choose(id);
 }
 function displayMode(value){
  if(value==='ledger'&&mode==='map')returnCity=active?.id;
  mode=value;root.dataset.mode=mode;
  const showLedger=value==='ledger';
  $('.atlas-map').hidden=showLedger;ledger.hidden=!showLedger;$('.atlas-districts').hidden=showLedger;
  $('.city-choices').hidden=showLedger;
  for(const b of $$('[data-view]'))setPressed(b,b.dataset.view===value);
  if(showLedger){
    if(!own(active.id)&&owned.length)choose(owned[0].id);
    fitLedger();
  }else{
    if(returnCity!=null)choose(returnCity);
    returnCity=null;
    queue();
  }
 }

 // Fetch only the paintings that are inspected. Keep the last two layers
 // just long enough for an actual crossfade, even on a slow connection.
 const painting=$('.city-art');
 let nextImage=null;
 function paint(id){
  const image=new Image();
  nextImage=image;
  image.alt='';image.draggable=false;image.decoding='async';image.dataset.painting=id;
  image.onload=()=>{
    if(disposed||image!==nextImage)return;
    for(const prior of painting.children)if(!prior.classList.contains('shown'))prior.remove();
    const old=painting.firstElementChild;
    painting.append(image);
    if(old&&!reduced())image.getBoundingClientRect();
    old?.classList.remove('shown');image.classList.add('shown');
  };
  image.onerror=()=>{if(!disposed&&nextImage===image)painting.replaceChildren()};
  image.src='./assets/board-tiles/city-'+id+'.webp';
 }
 function choose(id,animate=false){
  const c=byCity.get(+id);
  if(!c||mode==='ledger'&&!own(c.id))return;
  const old=active;active=c;root.dataset.cell=c.id;root.dataset.district=c.district;
  if(mode==='map')memories.set(c.district,c.id);
  if(!old||old.district!==c.district){
    const d=district();
    for(const b of foButtons)setPressed(b,b.dataset.district===c.district);
    $('.city-caption .seal').style.cssText=d.style;
    put('.d-name',d.name+' федеральный округ');
    d.cells.forEach((key,i)=>{
      const city=byCity.get(key),b=cityButtons[i];b.dataset.city=key;
      b.classList.toggle('capital',city.capital);
      b.querySelector('.town-label').textContent=city.city;
      b.setAttribute('aria-label',city.city+(city.capital?', центр округа':''));
    });
    for(const p of land){
      const own=p.dataset.okrug===d.id;
      p.classList.toggle('emphasis',own);
      p.classList.toggle('pastel',zoom&&!own);
    }
    describeDistrict(null,true);
  }
  if(!old||c.id!==old.id){
    if(nextImage)paint(c.id);
    cityAction.setAttribute('aria-label','Открыть город '+c.city);
    for(const node of $$('[data-city]'))setPressed(node,+node.dataset.city===c.id);
    if(old)$('#area-'+old.region).classList.remove('inspected');
    else for(const n of $$('.inspected'))n.classList.remove('inspected');
    $('#area-'+c.region).classList.add('inspected');
    put('.city-name',c.city);$('.city-name').classList.toggle('long',c.city.length>11);
    put('.folio-cell','Клетка '+String(c.id).padStart(2,'0'));$('.folio-center').hidden=!c.capital;
    put('.topic',c.theme);put('.atlas-fact',c.fact);

    const info=officeCityDetails(state,viewerId,c.id,engine);
    put('.brief-state',info.status);
    put('.brief-kind',info.kind);
    put('.brief-votes',info.votes+'%');
    put('.brief-cash',engine.money(info.amount));
    put('.folio-sr',c.city+'. '+$('.d-name').textContent+'. '+(c.capital?'Центр округа. ':'')+c.fact+' '+info.status+'. Поддержка '+$('.brief-votes').textContent+'. '+$('.brief-kind').textContent+' '+$('.brief-cash').textContent+'.');
    for(const n of [$('.atlas-fact'),$('.topic')])if(!reduced()&&root.isConnected&&old)n.animate([{opacity:.42},{opacity:1}],{duration:175,easing:'ease-out'});
  }
  if(mode==='map'&&(!old||c.id!==old.id||animate))queue(animate);
 }
 function setZoom(next,id=active.id){
  zoom=next;
  for(const p of land)p.classList.toggle('pastel',next&&p.dataset.okrug!==byCity.get(id).district);
  choose(id,true);
  describeDistrict(null,true);
 }
 function goDistrict(key){
  const fo=byDistrict.get(key);
  if(fo)setZoom(true,memories.get(key)??fo.cells[0]);
 }
 function camera(w,h){
  const normal=Math.min((w-10)/1400,(h-8)/805);
  if(!zoom)return {k:normal,x:(w-1400*normal)/2,y:(h-805*normal)/2};
  const group=district().cells.map(id=>byCity.get(id));
  const xs=group.map(c=>c.x),ys=group.map(c=>c.y);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
  const k=Math.min(w*.57/(right-left),h*.58/(bottom-top),normal*9.5);
  return {k,x:w/2-k*(right+left)/2,y:h/2-k*(bottom+top)/2};
 }
 // Anchor each label to an exact projected point. Try alternative placements
 // at the screen edges, and keep the hit area of every visible pin clear.
 const preferred={1:'left',15:'tl',47:'right',11:'right',21:'bottom',29:'left',35:'bl',39:'left',45:'right'};
 function spacePins(points,k,w,h){
  // Only move the head of a tight pin, never the projected location under it.
  // The positions are independent of selection, so entering a pin doesn't
  // shift the next one away from the mouse or the fingertip.
  for(const p of points){p.ax=p.x;p.ay=p.y}
  if(!zoom&&k>.81)return;
  for(let sweep=0;sweep<14;sweep++){
    for(let i=0;i<points.length;i++){
      const a=points[i];
      for(let j=i+1;j<points.length;j++){
        const b=points[j],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
        const apart=zoom?Math.min(45,h*.44):Math.max(11,(a.size+b.size)*.5+5);
        if(len>=apart)continue;
        const f=(apart-len)/len*.51;
        a.x-=dx*f;a.y-=dy*f;b.x+=dx*f;b.y+=dy*f;
      }
    }
    for(const p of points){
      const edge=p.size*.56+5;
      p.x=Math.min(w-edge,Math.max(edge,p.x));p.y=Math.min(h-edge,Math.max(edge,p.y));
    }
  }
 }
 function drawLabels(points,w,h,k){
  const compact=w<620||h<290;
  const occupied=points.map(a=>[a.x-a.r,a.y-a.r,a.x+a.r,a.y+a.r]);
  if(mapTitle.offsetWidth)occupied.push([0,0,Math.min(w*.41,Math.max(mapTitle.offsetLeft+mapTitle.offsetWidth+6,mapTitle.offsetHeight*3.4)),mapTitle.offsetTop+mapTitle.offsetHeight+6]);
  const overlaps=r=>occupied.some(p=>r[0]<p[2]+2&&r[2]>p[0]-2&&r[1]<p[3]+2&&r[3]>p[1]-2);
  const selected=points.find(p=>p.c.id===active.id);
  // Reserve the first slot for the active city. Other capitals can yield
  // their labels on a short screen without losing a tappable marker.
  const list=zoom?points.slice().sort((a,b)=>b.c.city.length-a.c.city.length):
    [selected,...points.filter(p=>!compact&&p.c.capital&&p!==selected)];
  const tagSize=zoom?Math.max(11,Math.min(18,w*.03,h*.067)):Math.max(11,Math.min(19,k*22));
  mapBox.style.setProperty('--tag',tagSize+'px');
  for(const [id,tag] of labels)tag.hidden=!list.some(p=>p.c.id===id);
  const metrics=list.map(p=>{const el=labels.get(p.c.id);return [p,el,el.offsetWidth,el.offsetHeight]});
  let rule=points.filter(p=>Math.hypot(p.ax-p.x,p.ay-p.y)>p.size*.4).map(p=>'<path d="M'+p.ax+' '+p.ay+' L'+p.x+' '+p.y+'"/>').join('');
  for(const [p,tag,tw,th] of metrics){
    const {x,y,c,r}=p;
    const dirs=[preferred[c.id]||'right','right','left','top','bottom','tr','tl','br','bl'];
    const space=zoom?6:8;
    let best;
    for(const dx of [0,10,26,45,68,95]){
     const a=tw/2+r+space+dx,b=th/2+r+space+dx;
     const offsets={right:[a,0],left:[-a,0],top:[0,-b],bottom:[0,b],tr:[a*.89,-b],tl:[-a*.89,-b],br:[a*.89,b],bl:[-a*.89,b]};
     for(const d of dirs){
       const [u,v]=offsets[d];
       const tx=Math.max(tw/2+2,Math.min(w-tw/2-2,x+u)),ty=Math.max(th/2+2,Math.min(h-th/2-2,y+v));
       const rect=[tx-tw/2,ty-th/2,tx+tw/2,ty+th/2];
       if(overlaps(rect))continue;
       // Avoid drawing a leader through a different marker.
       const vx=tx-x,vy=ty-y;
       const passes=points.some(other=>{
        if(other===p)return false;
        const mx=other.x-x,my=other.y-y;
        const t=Math.max(0,Math.min(1,(mx*vx+my*vy)/(vx*vx+vy*vy)));
        return Math.hypot(vx*t-mx,vy*t-my)<other.size*.6+2;
       });
       if(passes&&dx<45)continue;
       best={tx,ty,rect};break;
     }
     if(best)break;
    }
    if(!best&&(zoom||p===selected)){
      let min=Infinity;
      for(let u=tw/2+2;u<=w-tw/2-2;u+=4)for(let v=th/2+2;v<=h-th/2-2;v+=4){
        const rect=[u-tw/2,v-th/2,u+tw/2,v+th/2];
        if(overlaps(rect))continue;
        const score=Math.hypot(x-u,y-v);
        if(score<min){best={tx:u,ty:v,rect};min=score}
      }
    }
    if(!best){tag.hidden=true;continue}
    const {tx,ty,rect}=best;occupied.push(rect);
    tag.style.left=tx+'px';tag.style.top=ty+'px';
    rule+='<path d="M'+x+' '+y+' L'+tx+' '+ty+'"/>';
  }
  leaders.innerHTML=rule;
 }
 let mapHits=[];
 function redraw(animate=false){
  root.dataset.zoom=String(zoom);
  const w=mapBox.clientWidth,h=mapBox.clientHeight;
  if(!root.isConnected||mode!=='map'||w<1||h<1||!active)return;
  const {x,y,k}=camera(w,h);
  const transform='translate('+x+'px,'+y+'px) scale('+k+')';
  clearMotion();
  if(!reduced()&&animate&&prevTransform&&transform!==prevTransform){
   mapBox.getBoundingClientRect();
   mapBox.classList.add('arriving');
   timer=setTimeout(()=>{
     const pointer=hoverAfterMove&&prevPointer;
     clearMotion();
     if(pointer&&root.isConnected&&mode==='map'){
       const el=document.elementFromPoint(pointer[0],pointer[1]);
       if(el&&mapBox.contains(el))preview(el);
     }
   },365);
  }
  prevTransform=transform;
  // Stable 1400 × 805 viewBox with a single camera matrix. Pins and text
  // stay at their real CSS size and never rotate, stretch or scale with ink.
  globe.style.width='1400px';globe.style.height='805px';globe.style.transform=transform;
  setPressed($('.lens'),zoom);
  put('.lens span',zoom?'Вся карта':'Приблизить');
  $('.lens').setAttribute('aria-label',zoom?'Показать всю карту':'Приблизить города округа');
  const points=[];
  for(const c of cities){
    const pin=markers.get(c.id);
    pin.hidden=zoom&&c.district!==active.district;
    if(pin.hidden)continue;
    const px=k*c.x+x,py=k*c.y+y;
    const size=zoom?Math.min(26,Math.max(13,k*11))+(c.capital?4:0):Math.min(24,Math.max(c.capital?9:5,(c.capital?27:18)*k));
    points.push({x:px,y:py,c,size});
  }
  spacePins(points,k,w,h);
  for(const p of points){
    const {c,x,y,size}=p,pin=markers.get(c.id);
    const nearest=Math.min(...points.filter(n=>n!==p).map(n=>Math.hypot(n.x-x,n.y-y)));
    const tap=Math.max(size,Math.min(zoom?46:44,nearest*.98));
    p.r=Math.ceil(Math.max(size*.6+3,tap*.4));
    pin.style.cssText='left:'+x+'px;top:'+y+'px;--size:'+size+'px;--tap:'+tap+'px;';
    pin.tabIndex=c.id===active.id?0:-1;
  }
  mapHits=points;
  drawLabels(points,w,h,k);
 }
 function queue(animate=false){
  // A font or resize event must not defer an already scheduled selection.
  if(disposed||raf!=null&&!animate)return;
  cancelAnimationFrame(raf);
  raf=requestAnimationFrame(()=>{raf=null;redraw(animate)});
 }
 function preview(target){
  const el=target.closest('[data-city]');
  if(!el||el.hidden||!root.contains(el))return;
  if(el.classList.contains('name-tag')&&!zoom&&!byCity.get(+el.dataset.city).capital&&+el.dataset.city!==active.id)return;
  if(+el.dataset.city!==active?.id)choose(+el.dataset.city);
 }
 root.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||e.buttons||prevPointer?.[0]===e.clientX&&prevPointer?.[1]===e.clientY)return;
  prevPointer=[e.clientX,e.clientY];
  const area=e.target.closest('.territory,[data-okrug]');
  describeDistrict(area?.dataset.district||area?.dataset.okrug);
  hoverAfterMove=mapBox.classList.contains('arriving')&&mapBox.contains(e.target);
  if(!hoverAfterMove)preview(e.target);
 });
 root.addEventListener('pointerleave',()=>{prevPointer=null;hoverAfterMove=false;describeDistrict()});
 root.addEventListener('focusin',e=>{
  if(!e.target.matches(':focus-visible'))return;
  describeDistrict(e.target.dataset.district);
  if(e.target.matches('[data-city]'))preview(e.target);
 });
 root.addEventListener('click',e=>{
  // On a phone a whole district can be narrower than a fingertip. A tap
  // near a pin opens that district, where the three cities get full targets.
  if(mode==='map'&&mapBox.contains(e.target)&&!e.target.closest('.name-tag')&&
     e.detail&&(!zoom||!e.target.closest('button'))&&
     (e.pointerType==='touch'||matchMedia('(pointer:coarse)').matches||mapBox.clientWidth<620)){
   const box=mapBox.getBoundingClientRect();
   const x=e.clientX-box.left,y=e.clientY-box.top;
   let closest,distance=22;
   for(const p of mapHits){
    const d=Math.hypot(p.x-x,p.y-y);
    if(d<distance){closest=p;distance=d}
   }
   if(closest){setZoom(true,closest.c.id);return}
  }
  const target=e.target.closest('button,[data-okrug]');
  if(!target)return;
  if(target.classList.contains('atlas-close')){onBack();return}
  if(target.classList.contains('atlas-portfolio')){onPortfolio?.();return}
  if(target.classList.contains('atlas-deals')){onDeals?.(active?.id);return}
  if(target===cityAction){onCity?.(active.id);return}
  if(target.dataset.page){changePage(+target.dataset.page);return}
  if(target.dataset.view){displayMode(target.dataset.view);return}
  if(target.dataset.district){goDistrict(target.dataset.district);return}
  if(target.classList.contains('lens')){setZoom(!zoom);return}
  if(target.dataset.city){
    if(mode==='ledger')returnCity=+target.dataset.city;
    if(mode==='map'&&!zoom&&target.matches('.town-mark,.name-tag')&&mapBox.clientWidth<620){
     setZoom(true,+target.dataset.city);return
    }
    choose(+target.dataset.city);return
  }
  if(target.dataset.okrug)goDistrict(target.dataset.okrug);
 });
 root.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  const el=e.target.closest('button[data-city],button[data-district],button[data-view]');
  if(!el)return;
  e.preventDefault();
  const pin=el.hasAttribute('data-pin');
  const items=pin?[...markers.values()].filter(p=>!p.hidden)
    :el.dataset.district?foButtons
    :el.dataset.view?$$('[data-view]')
    :el.classList.contains('ledger-item')?$$('.ledger-item:not([hidden])'):cityButtons;
  const start=items.indexOf(el);
  const idx=e.key==='Home'?0:e.key==='End'?items.length-1:(start+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+items.length)%items.length;
  const next=items[idx];
  if(next.dataset.city){
    if(mode==='ledger')returnCity=+next.dataset.city;
    choose(+next.dataset.city);
  }
  else if(next.dataset.view)displayMode(next.dataset.view);
  else if(next.dataset.district)goDistrict(next.dataset.district);
  next.focus({preventScroll:true});
 });

 for(const b of foButtons){
  const d=byDistrict.get(b.dataset.district);
  b.setAttribute('aria-label',d.name+' федеральный округ. Ваши города '+held(d)+' из '+d.cells.length);
 }
 put('#held-total',owned.length);
 for(const box of blocks)box.querySelector('.tier-count').textContent=box.querySelectorAll('button').length;
 $('.atlas-empty').hidden=owned.length!==0;
 $('.atlas-portfolio').hidden=!onPortfolio;
 $('.atlas-deals').hidden=!onDeals||!owned.length;
 cityAction.hidden=!onCity;
 for(const [id,pin] of markers)pin.classList.toggle('ours',own(id));
 for(const b of $$('button:not([tabindex])'))b.tabIndex=0;
 choose(initial);
 displayMode(initialMode==='ledger'?'ledger':'map');
 // Opening the ledger can replace the map selection with our first city.
 // Start the first painting only once both choices have settled.
 paint(active.id);
 const observer=new ResizeObserver(()=>mode==='ledger'?fitLedger():queue());
 observer.observe(mapBox);observer.observe(ledger);
 document.fonts?.ready.then(()=>{if(!disposed)mode==='ledger'?fitLedger():queue()});
 $('#atlas-title').focus({preventScroll:true});
 return ()=>{
  disposed=true;
  observer.disconnect();cancelAnimationFrame(raf);clearMotion();
  lastSelection.set(state,{viewerId,zoom,city:returnCity??active.id,memories});
  root.remove();
 };
}
