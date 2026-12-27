import {newsCopy} from './news-ui.js';
import {icon} from './view.js';
import {roomEscape as esc} from './room-grand.js';

import {pluralRu} from './campaign-ui.js';
import {cityLocative} from './city-cases.js';
import {CITY_BY_ID} from './engine.js';

const records=n=>n+' '+pluralRu(n,'запись','записи','записей');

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

// Keep the original account of an action, including old saves whose records
// only contain prose. Pull out a signed amount only for unambiguous payments.
function turnLine(entry,s){
 let line=entry.text,who='',sum='',mark='flag';
 const actor=s.players.find(p=>line.startsWith(p.name+' ')||line.startsWith(p.name+':'));
 if(line.startsWith('Начало кампании. ')){
  who='Начало кампании';line=line.slice(who.length+2);
 }else if(actor){
  who=actor.name;
  line=line.slice(who.length).replace(/^[: ·]+/,'');
  const payment=line.match(/^(закрепляет .+|строит штаб в .+|проход «Старта»),?:? (\+?[\d\s,]+ (?:млн|млрд) ₽)\.$/);
  if(payment){line=payment[1].replace(/:$/,'');sum=(payment[2][0]==='+'?'':'−')+payment[2];}
  if(line.startsWith('→')&&line.includes(': ')){who+=' '+line.split(': ')[0];line=line.slice(line.indexOf(': ')+2);}
  if(line.startsWith('строит штаб в ')||line.includes('за остановку в ')){
   const city=Object.values(CITY_BY_ID).find(c=>line.endsWith(' в '+c.city)||line.endsWith(' в '+c.city+'.'));
   if(city)line=line.replace(' в '+city.city,' в '+cityLocative[city.position]);
  }
  line=line.charAt(0).toUpperCase()+line.slice(1);
 }
 if(line.includes('₽')||sum)mark='coins';
 else if(/^\d \+|брос|кубик|дубл|выпало/i.test(line))mark='dice';
 else if(/иск|суд|следств/i.test(line))mark='scales';
 return {title:who,detail:line,mark,sum};
}
function journalRow(e,s,news){
 const {title,detail,mark='book',sum}=news?newsCopy(e,s):turnLine(e,s);
 const city=news&&Number.isInteger(e.position);
 return `<article data-round="${Number(news?e.round:e.turn)}">
  <i>${icon(mark)}</i><div>${title?'<b>'+esc(title)+'</b>':''}<span>${esc(detail)}</span></div>
  ${sum?'<strong class="'+(sum.startsWith('+')?'credit':'debit')+'">'+esc(sum)+'</strong>':''}
  ${city?'<button data-action="newsCity" aria-label="Показать город" data-position="'+e.position+'">↗</button>':''}
 </article>`;
}
export function journalContent(s,news=false){
 const entries=news?s.news||[]:s.log;
 const tab=(label,kind,active)=>`<button data-action="journalTab" data-tab="${kind}" aria-pressed="${active}">${label}</button>`;
 const empty=news?'Здесь появятся покупки, постройки и перехваты городов.':'Записей пока нет.';
 return `<div class="salon-chapters">${tab('События','news',news)}${tab(icon('book')+'Все ходы','moves',!news)}
  ${news?'<button class="round-tool" data-action="newsSettings" aria-label="Настроить уведомления">'+icon('sliders')+'</button>':''}</div>
  <div class="salon-paper">
    <div class="salon-round">Раунд ${s.round} · ${records(entries.length)}</div>
    <div class="salon-rows">${entries.length?entries.map(e=>journalRow(e,s,news)).join(''):'<p>'+empty+'</p>'}</div>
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
 const split=()=>{
  const free=Math.floor(available-panel.offsetHeight+list.offsetHeight)-2;
  const css=getComputedStyle(list),gap=parseFloat(css.rowGap)||0;
  const columns=css.gridTemplateColumns.split(' ').length;
  const pages=[];
  let used=0;
  for(let i=0;i<items.length;i+=columns){
   const cards=items.slice(i,i+columns),round=cards[0].dataset.round;
   const height=Math.max(...cards.map(el=>el.offsetHeight));
   let page=pages.at(-1);
   if(!page||page.round!==round||used+gap+height>free){
    page={round,cards:[]};pages.push(page);used=0;
   }
   used+=height+(used?gap:0);
   page.cards.push(...cards);
  }
  return pages;
 };
 nav.hidden=true;
 let pages=split();
 if(pages.length>1){nav.hidden=false;pages=split();}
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
