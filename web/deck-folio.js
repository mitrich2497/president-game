import {folioPages} from './folio-pages.js';
import {referenceCorners} from './reference-art.js';
// Approved artwork is kept apart from the live typography and controls.
export const DECK_NAMES={lawyer:'Юрист',swan:'Чёрный лебедь',travel:'Командировка'};
const deckDefinitions=Object.entries(DECK_NAMES);
const sizes={lawyer:30,swan:30,travel:20};
const path='./assets/collection-decks/';
export const deckAsset=name=>name==='travel-14'?'./assets/finale/freedom.webp':path+name+'.webp';
// The open card, its board preview and the request during movement must
// agree. Keep the smaller catalogue thumbnails out of this path.
export const swanPainting=card=>deckAsset(({blizzard:'swan-night',hotline:'swan-hotline',construction:'swan-bridge'})[card.id]||'swan-'+String(card.number).padStart(2,'0'));
export const railPainting=card=>deckAsset(Number(card.number)===1?'travel-industry':'travel-'+String(card.number).padStart(2,'0'));
export const deckEscape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function deckFolio(kind,card){
 return card?.number?String(card.number).padStart(2,'0')+' / '+sizes[kind]:'';
}
export function cardArt(kind,card,{scene=false,loading='eager',mount=false}={}){
 const art=card?.number?kind+'-'+String(card.number).padStart(2,'0'):'back-'+kind;
 const cropped=scene?({ 'lawyer-14':['verdict','verdict-wide'],'swan-11':['blizzard','blizzard-tall'],'travel-01':['station','station-wide'] })[art]:null;
 const picture=scene&&art==='swan-03'?'swan-bridge':mount&&art==='swan-11'?'blizzard-tall':cropped?.[0]||art;
 const image='<img src="'+deckAsset(picture)+'" alt="" decoding="async" loading="'+loading+'" draggable="false">';
 return cropped?'<picture><source media="(max-width:700px) and (orientation:portrait)" srcset="'+deckAsset(cropped[1])+'">'+image+'</picture>':image;
}
export function deckBack(kind){
 return '<img class="folio-back-picture" src="'+deckAsset('back-'+kind)+'" alt="" draggable="false">';
}
export function chapterDivider(){
 return '<span class="folio-divider" aria-hidden="true"><svg viewBox="0 0 90 34"><path d="M44 14c-6-3-4-10 1-12 5 2 7 9 1 12m-1 3c-7-10-26-17-27-6-1 7 10 5 9 0m18 6c7-10 26-17 27-6 1 7-10 5-9 0M5 18c11 7 27-1 40 1 13-2 29 6 40-1m-67 4c6 8 18-1 27-2 9 1 21 10 27 2M45 20l6 6-6 6-6-6Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
}
// A matched set of small engraved marks. Labels remain text at every size.
const marks={
 lawyer:'M16 3v23M10 28h12m-10-3h8M3 9Q8 9 12 7h8q4 2 9 2M8 9l-5 10h10L8 9m16 0-5 10h10L24 9M3 19q5 7 10 0m6 0q5 7 10 0M14 5l2-3 2 3',
 swan:'M4 13Q3 6 8 5c6-1 8 5 5 11l-2 4c6-7 12-3 18-11-1 8-2 14-9 17-6 2-14 1-14-6 0-4 5-7 4-10C9 7 6 9 6 11l-2 2ZM13 23q8-2 12-7M3 29h21',
 travel:'M16 2v3m14 11h-3M16 30v-3M2 16h3M21 6a11 11 0 0 0-15 15m5 5a11 11 0 0 0 15-15M24 8l-5 11-11 5 5-11Z M13 13l6 6M16 16l8-8'
};
export function deckMark(kind){
 return marks[kind]?`<span class="folio-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${marks[kind]}"/></svg></span>`:'';
}
const searchMark='<svg class="folio-glass" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>';
export function collectionLobby(){
 const shelves=deckDefinitions.map(([kind,name])=>`
  <button class="folio-shelf folio-shelf-${kind}" data-action="deckKind" data-deck="${kind}">
   <span class="folio-stack">${deckBack(kind)}</span>
   <span class="folio-shelf-title"><strong>${name}</strong><small>${sizes[kind]} карт</small></span>
   <i aria-hidden="true">›</i>
  </button>`).join('');
 return `<div class="folio-collection-lobby">
  <header class="folio-library-top">
   <button class="folio-utility folio-back" data-action="close" aria-label="В меню"><span aria-hidden="true">←</span> <span>В меню</span></button>
   <h2>Колоды кампании</h2>
   <button class="folio-utility" data-action="deckSearchOpen">${searchMark} Поиск</button>
  </header>
  ${chapterDivider()}<div class="folio-shelves">${shelves}</div>
  <footer>${chapterDivider()}<button class="folio-all" data-action="deckKind" data-deck="all"><svg viewBox="0 0 30 30" width="25" height="25" fill="none" stroke="currentColor" aria-hidden="true"><rect x="7" y="4" width="16" height="22" rx="2" transform="rotate(-18 15 15)"/><rect x="11" y="4" width="16" height="22" rx="2" transform="rotate(12 19 15)" fill="#09271d"/><path d="m18 10 4 6-4 5-4-6z"/></svg> Все карты · 80</button></footer>
 </div>`;
}
const folded=value=>String(value??'').normalize('NFC').toLocaleLowerCase('ru-RU').replaceAll('ё','е');
export function catalogueSearch(catalogues,kind,filter=''){
 const terms=folded(filter).trim().split(/\s+/).filter(Boolean);
 return deckDefinitions.flatMap(([key,deck])=>{
  if(kind!=='all'&&kind!==key)return [];
  return catalogues[key].flatMap(card=>{
   const haystack=folded([deck,card.name,card.text,card.number].join(' '));
   return terms.every(term=>haystack.includes(term))?[{key,deck,card}]:[];
  });
 });
}
// A short search can show the actual effects side by side. It uses the
// same public card as the reader, without mounting the reverse in results.
function printFace({key,deck,card},reader=false,turning=false){
 const number=reader?deckFolio(key,card):String(card.number).padStart(2,'0');
 const title=reader?'h3':'strong';
 const header=reader?'header':'span';
 const effect=deckEscape(card.text).replace(/(\d+) (млн|млрд) ₽/g,'$1 $2 ₽').replace(/ и /g,' и ');
 const art=cardArt(key,card,{scene:true,mount:true});
 return `${referenceCorners()}
  <${header} class="folio-print-head">
   <span class="folio-number">${deck} · ${number}</span>
   <${title}>${deckEscape(card.name)}</${title}>
  </${header}>
  ${reader?`<span class="folio-leaf${turning?' is-turning':''}" aria-hidden="true">
   <span class="folio-read-image" data-art="${card.id}">${art}</span>
   <span class="folio-read-image is-back">${deckBack(key)}</span>
  </span>`:`<span class="folio-print-art">${art}</span>`}
  <span class="folio-print-effect"><span>${effect}</span>${chapterDivider()}</span>`;
}
export function catalogueResults(catalogues,kind,filter='',start=0){
 const cards=catalogueSearch(catalogues,kind,filter);
 if(!cards.length)return `<div class="folio-no-results">
  ${searchMark}<strong role="status">Карты не найдены</strong>
  <p>Попробуйте название или слово из описания.</p>
  <button class="folio-utility" data-action="deckClear">Сбросить поиск</button>
 </div>`;
 if(cards.length<=2)return `<div class="folio-matches" data-count="${cards.length}">
  <span class="folio-sr" role="status">${cards.length===1?'1 карта':'2 карты'}</span>
  ${cards.map(item=>`<button class="folio-print" data-action="deckCard" data-deck="${item.key}" data-card="${item.card.id}">${printFace(item)}</button>`).join('')}
 </div>`;
 return folioPages('<div class="folio-card-grid">'+cards.map(({key,deck,card})=>
  '<button class="folio-index-card" data-action="deckCard" data-deck="'+key+'" data-card="'+card.id+'">'+
  '<span class="folio-index-image">'+cardArt(key,card,{loading:'lazy'})+'<span class="folio-register" aria-hidden="true">'+String(card.number).padStart(2,'0')+'</span></span>'+
  '<small>'+deck+'<span class="folio-sr"> · '+String(card.number).padStart(2,'0')+'</span></small><strong>'+deckEscape(card.name)+'</strong></button>').join('')+'</div>','Страницы каталога','library',start);
}
export function catalogueContent(catalogues,{kind='all',selected=null,filter='',side='face'}={}){
 const tabs='<nav class="folio-library-tabs" aria-label="Колоды карт">'+[['all','Все карты'],...deckDefinitions].map(([id,name])=>
  '<button class="folio-utility" data-action="deckKind" data-deck="'+id+'" aria-pressed="'+(kind===id)+'">'+name+'</button>').join('')+'</nav>';
 const header='<header class="folio-library-top"><button class="folio-utility" aria-label="Назад" data-action="'+(selected?'deckBackToList':'deckHome')+'">← <span>Назад</span></button><h2>'+(kind==='all'?'Все карты':DECK_NAMES[kind])+'</h2><button class="folio-utility folio-x" data-action="close" aria-label="Закрыть">×</button></header>';
 if(!selected){
  // Returning from a card reopens the spread that contains it.
  const start=Number(globalThis.document?.querySelector('#dialog[open] .folio-reading')?.dataset.index)||0;
  return '<div class="folio-index" data-deck="'+kind+'">'+header+tabs+'<label class="folio-search">'+searchMark+'<input type="search" enterkeyhint="search" data-deck-search aria-label="Поиск карт" placeholder="Найти карту" value="'+deckEscape(filter)+'"></label><div class="folio-index-results">'+catalogueResults(catalogues,kind,filter,start)+'</div></div>';
 }
 const {key,card}=selected;
 const options=catalogueSearch(catalogues,kind,filter),i=options.findIndex(item=>item.key===key&&item.card.id===card.id);
 const step=(direction,label)=>'<button class="folio-utility" aria-label="'+(direction<0?'Предыдущая карта':'Следующая карта')+'" data-action="deckStep" data-direction="'+direction+'" '+(i<0||!options[i+direction]?'disabled':'')+'>'+label+'</button>';
 // The library is public. A private hand never mounts both sides of a card.
 const previous=globalThis.document?.querySelector('#dialog[open] .folio-reading');
 const turning=previous?.dataset.index===String(i)&&previous.dataset.side!==side;
 const back=side==='back';
 return `<div class="folio-reading" data-index="${i}" data-side="${side}" data-deck="${key}">
  ${header}
  <article class="folio-read-body folio-read-${key}" aria-live="polite">
   <div class="folio-print">${printFace(selected,true,turning)}</div>
  </article>
  <nav class="folio-reading-controls" aria-label="Просмотр карты">
   ${step(-1,'←')}<button class="folio-utility" data-action="deckFlip" aria-pressed="${back}">${back?'Лицевая сторона':'Рубашка'}</button>${step(1,'→')}
  </nav>
 </div>`;
}
