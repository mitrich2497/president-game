import {newsCopy} from './news-ui.js';
import {icon} from './view.js';
import {roomEscape as esc} from './room-grand.js';

import {pluralRu} from './campaign-ui.js';
import {cityAt} from './city-cases.js';
import {CITY_BY_ID,cityFee,cityVotes,getVotes,money} from './engine.js';
import {AVATAR_ASSETS,CITY_THUMBNAILS} from './design-assets.js';
import {ownerReceipts} from './infrastructure-ui.js';

const records=n=>n+' '+pluralRu(n,'запись','записи','записей');
const keepCitiesTogether=text=>esc(text).replace(/Санкт-Петербург|Ростов[е]?-на-Дону|Улан-Удэ/g,city=>city.replaceAll('-','‑'));

export function sheet(title,content,kind){
 return `<section class="salon-sheet ${kind}">
  <header class="folio-title"><h2>${esc(title)}</h2>
   <button class="round-tool" data-action="toggleFull" aria-label="На весь экран">${icon('fit')}</button>
   <button class="round-tool" data-action="close" aria-label="Закрыть">×</button>
  </header>
  ${content}
 </section>`;
}
export function pageNav(){
 return '<nav class="salon-pages" aria-label="Страницы" hidden><button class="round-tool" data-action="salonPage" data-step="-1" aria-label="Предыдущая страница">‹</button><output aria-live="polite"></output><button class="round-tool" data-action="salonPage" data-step="1" aria-label="Следующая страница">›</button></nav>';
}

// Preview the snapshot without linking into the currently loaded campaign.
export function archiveContent(s){
 const id=s.current,p=s.players[id],count=s.players.length;
 const cities=Object.keys(s.regions).map(Number).filter(n=>s.regions[n].owner===id);
 const row=n=>{
  const city=CITY_BY_ID[n],region=s.regions[n];
  const level={base:'Влияние',headquarters:'Штаб',regional_office:'Отделение'}[region.level];
  const {amount,label}=ownerReceipts(region);
  return `<div class="archive-city">
   <img alt="" src="${CITY_THUMBNAILS[n]}">
   <div><strong>${keepCitiesTogether(city.city)}</strong><small>${city.district_on_board} · ${level} · ${cityVotes(s,n)}%</small></div>
   <span>За визит<b>${money(cityFee(s,n))}</b></span>
   <span>${region.rentPartial?label:'Получено'}<b>${region.rentCollected==null?'Нет данных':amount}</b></span>
  </div>`;
 };
 return `<div class="archive-banner">
  <img src="${AVATAR_ASSETS[p.persona]}" alt="">
  <div><small>Раунд ${s.round} · ${count} ${pluralRu(count,'участник','участника','участников')}</small>
   <strong>${esc(p.name)}</strong>
   <div class="archive-score"><span>Бюджет<b>${money(p.cash)}</b></span><span>Поддержка<b>${getVotes(s,id)}%</b></span></div>
  </div>
 </div>
 <div class="archive-head"><span>Города</span><strong>${cities.length}</strong></div>
 <div class="salon-rows">${cities.length?cities.map(row).join(''):'<div class="archive-empty">'+icon('flag')+'У кандидата пока нет городов</div>'}</div>
 ${pageNav()}
 <button class="salon-gold" data-action="restorePrevious">${icon('reset')} Восстановить эту партию</button>`;
}

// Old games store prose. Only split out a figure for a complete, known entry.
// Old saves used a nominative city in every sentence. Fix only recognised
// templates when displaying them, without rewriting the saved or shared log.
const legacyPlace=new Map(Object.values(CITY_BY_ID).map(c=>[c.city,cityAt(c.position)]));
function journalWording(line){
 return line
  .replace(/^((?:обычный ход|удвоение), [234]) шагов\.$/,'$1 шага.')
  .replace(/^закрепляет (.+)$/, (text,city)=>legacyPlace.has(city)?'открывает кампанию '+legacyPlace.get(city):text)
  .replace(/^(строит штаб|открывает региональное отделение|Плата за остановку|(?:бесплатно )?размещает инфраструктуру) в (?:городе )?([^.:]+)([.:].*)?$/,
   (text,action,city,tail='')=>legacyPlace.has(city)?action+' '+legacyPlace.get(city)+tail:text)
  .replace(/^перехватывает (.+?) у ([^.]+)\./, (text,city,owner)=>legacyPlace.has(city)?'перехватывает лидерство '+legacyPlace.get(city)+'. Прежний лидер — '+owner+'.':text)
  .replace(/^бесплатно убирает один объект (.+) из (.+)\.$/, (text,owner,city)=>legacyPlace.has(city)?'бесплатно убирает объект '+legacyPlace.get(city)+'. Владелец объекта — '+owner+'.':text);
}
// A transfer has no sign: the payer and recipient are both named.
function turnLine(entry,s){
 let line=entry.text,who='',sum='',mark='flag';
 const actor=s.players.find(p=>line.startsWith(p.name)&&/^[ :,.]/.test(line.slice(p.name.length)));
 if(line.startsWith('Начало кампании. ')){
  who='Начало кампании';line=line.slice(who.length+2);
 }else if(actor){
  who=actor.name;
  line=line.slice(who.length).replace(/^[: ·,.]+/,'');
  const payment=line.match(/^((?:закрепляет|открывает кампанию|строит штаб|открывает региональное отделение) .+): ([\d\s,]+ (?:млн|млрд) ₽)\.$/);
  const income=line.match(/^проход «Старта», (\+[\d\s,]+ (?:млн|млрд) ₽)\.$/);
  const rent=line.match(/^(→ .+?): ([\d\s,]+ (?:млн|млрд) ₽) (за остановку во? [^.]+)\.$/);
  const roll=line.match(/^([1-6] \+ [1-6] = \d{1,2})\.$/);
  if(payment){line=payment[1];sum='−'+payment[2];}
  else if(income){line='Проход «Старта»';sum=income[1];}
  else if(rent){who+=' '+rent[1];sum=rent[2];line='Плата '+rent[3];}
  else if(roll){line='Бросок кубиков';sum=roll[1];}
  line=journalWording(line);
  line=line.charAt(0).toUpperCase()+line.slice(1);
 }
 if(line.includes('₽')||sum.includes('₽'))mark='coins';
 else if(/^\d \+|брос|кубик|дубл|выпало/i.test(line))mark='dice';
 else if(/иск|суд|следств/i.test(line))mark='scales';
 return {title:who,detail:line,mark,sum,persona:actor?.persona};
}
function journalRow(e,s,news){
 const {title,detail,mark='book',sum,persona}=news?{...newsCopy(e,s),persona:e.persona}:turnLine(e,s);
 const city=news&&Number.isInteger(e.position)&&CITY_BY_ID[e.position];
 const portrait=Object.hasOwn(AVATAR_ASSETS,persona)?AVATAR_ASSETS[persona]:null;
 const tone=sum?.startsWith('+')?'credit':sum?.startsWith('−')?'debit':'neutral';
 return `<article data-round="${Number(news?e.round:e.turn)}">
  <i aria-hidden="true">${portrait?'<img alt="" draggable="false" src="'+portrait+'">':icon(mark)}</i>
  ${title?'<b>'+keepCitiesTogether(title)+'</b>':''}<span>${keepCitiesTogether(detail)}</span>
  ${sum?'<strong class="'+tone+'">'+esc(sum)+'</strong>':''}
  ${city?'<button data-action="newsCity" aria-label="Показать город '+esc(city.city)+'" data-position="'+e.position+'">↗</button>':''}
 </article>`;
}
export function journalContent(s,news=false){
 const entries=news?s.news||[]:s.log;
 const tab=(label,kind,active)=>`<button data-action="journalTab" data-tab="${kind}" aria-pressed="${active}">${label}</button>`;
 const empty=news?'Здесь появятся покупки, постройки и перехваты городов. Броски и выплаты ищите во вкладке «Все ходы».':'Первый ход появится здесь, когда начнётся партия.';
 return `<div class="salon-chapters">${tab('События','news',news)}${tab(icon('book')+'Все ходы','moves',!news)}
  ${news?'<button class="round-tool" data-action="newsSettings" aria-label="Настроить уведомления">'+icon('sliders')+'</button>':''}</div>
  <div class="salon-paper">
    <div class="salon-round">Раунд ${s.round} · ${records(entries.length)}</div>
    <div class="salon-rows">${entries.length?entries.map(e=>journalRow(e,s,news)).join(''):'<p class="journal-empty">'+icon('book')+'<b>'+(news?'Событий пока нет':'Записей пока нет')+'</b><span>'+empty+'</span></p>'}</div>
  </div>${pageNav()}`;
}

// Pages contain whole rows from one round. The row heights depend on the
// actual typeface, screen orientation and length of a localised event.
const layouts=new WeakMap();
function measurePages(panel,list,nav,items){
 const available=parseFloat(getComputedStyle(panel).maxHeight);
 const anchor=items.find(item=>!item.hidden);
 items.forEach(item=>item.hidden=false);
 panel.classList.add('measuring');
 const journal=panel.classList.contains('salon-journal');
 list.style.removeProperty('min-height');
 const split=()=>{
  const free=Math.floor(available-panel.offsetHeight+list.offsetHeight)-2;
  const css=getComputedStyle(list),gap=parseFloat(css.rowGap)||0;
  const columns=css.gridTemplateColumns.split(' ').length;
  const pages=[];
  let used=0;
  for(let i=0;i<items.length;i+=columns){
   const cards=items.slice(i,i+columns),round=cards[0].dataset.round;
   const height=Math.max(...cards.map(el=>journal?parseFloat(getComputedStyle(el).height):el.offsetHeight));
   let page=pages.at(-1);
   if(!page||page.round!==round||used+gap+height>free){
    page={round,cards:[]};pages.push(page);used=0;
   }
   used+=height+(used?gap:0);
   page.height=used;
   page.cards.push(...cards);
  }
  return pages;
 };
 nav.hidden=true;
 let pages=split();
 if(pages.length>1){nav.hidden=false;pages=split();}
 // Keep both arrows under the finger when a short page follows a taller one.
 if(pages.length>1)list.style.minHeight=Math.max(...pages.map(page=>page.height))+'px';
 panel.classList.remove('measuring');
 const layout={pages,index:pages.findIndex(x=>x.cards.includes(anchor))};
 layouts.set(panel,layout);
 return layout;
}

export function layoutPages(panel,step=0){
 const nav=panel.querySelector('.salon-pages');
 if(!nav)return;
 const list=panel.querySelector('.salon-rows'),items=Array.from(list.children);
 const layout=(step&&layouts.get(panel))||measurePages(panel,list,nav,items);
 const {pages}=layout;
 const index=layout.index=Math.max(0,Math.min(pages.length-1,layout.index+step));
 const current=pages[index];
 items.forEach(item=>item.hidden=!current.cards.includes(item));
 const round=panel.querySelector('.salon-round');
 if(round&&current.round){
  round.textContent='Раунд '+current.round+'  ·  '+records(items.filter(el=>el.dataset.round===current.round).length);
 }
 nav.querySelector('output').textContent=(index+1)+' из '+pages.length;
 nav.firstElementChild.disabled=index===0;
 nav.lastElementChild.disabled=index===pages.length-1;
 if(step&&list.animate&&!document.body.classList.contains('reduce-motion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  list.animate([{opacity:.55,transform:'translateX('+(step*7)+'px)'},{opacity:1,transform:'none'}],{duration:165,easing:'ease-out'});
}
